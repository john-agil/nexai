import assistantModel from "../DataModel/AssistantModel.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import AiAssistAdvanceSettingModel from "../DataModel/AssistantAdvanceModel.js";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";
import axios from "axios";

async function getOpenAIKey() {
  try {
    const settings = await openAiApiModel.findOne();
    if (
      settings &&
      typeof settings.openai === "object" &&
      settings.openai.key
    ) {
      return settings.openai.key;
    }
    if (typeof settings.openai === "string") {
      return settings.openai;
    }
    return null;
  } catch (error) {
    console.error("Error fetching OpenAI API key:", error);
    return null;
  }
}

export const chatWithOpenAI = async (req, res) => {
  try {
    const apiKey = await getOpenAIKey();
    if (!apiKey)
      return res.status(500).json({ error: "OpenAI API key missing" });

    const { id, chatData } = req.body;
    const email = req.headers.email;

    // Validate assistant
    const assistant = await assistantModel.findById(id);
    if (!assistant)
      return res.status(404).json({ error: "Assistant not found" });

    // Load advanced settings if exists
    let advanceSettings = await AiAssistAdvanceSettingModel.findOne({
      selectedId: id,
      userEmail: email,
    });
    if (!advanceSettings) {
      advanceSettings = {
        selectedModel: assistant.selectedModel,
        promptText: assistant.promptDescription,
        token: assistant.token,
        randomness: assistant.randomness,
        frequencyPenalty: assistant.frequencyPenalty,
        presencePenalty: assistant.presencePenalty,
      };
    }

    // Validate user
    const user = await userModel.findOne({ email });
    if (!user) return res.status(404).json({ error: "User not found" });

    // Validate package
    const userPackage = await packageModel.findOne({
      packageType: user.plan,
      packageDuration: user.packageTime,
    });
    if (!userPackage)
      return res.status(500).json({ error: "Package info not found" });

    if (user.apiUseAiChatAssistantLimit >= userPackage.aiChatAssistantLimit) {
      return res.status(402).json({ error: "Chat assistant limit exceeded" });
    }

    // Prepare messages
    const messages = [
      {
        role: "system",
        content: `Must follow format: Title in <h2>, subtitle in <h4>, text in <p>. ${advanceSettings.promptText}`,
      },
      { role: "user", content: chatData },
    ];

    // Request to OpenAI
    const apiRequestBody = {
      model: advanceSettings.selectedModel,
      messages,
      max_tokens: advanceSettings.token,
      temperature: advanceSettings.randomness,
      frequency_penalty: advanceSettings.frequencyPenalty,
      presence_penalty: advanceSettings.presencePenalty,
    };

    const openAIResponse = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      apiRequestBody,
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      }
    );

    const replyContent = openAIResponse.data.choices[0].message.content;
    const wordCount = replyContent.split(/\s+/).length;

    // Save chat to assistant
    assistant.last_chat.push(
      { role: "user", content: chatData, sendTime: new Date(), email },
      { role: "assistant", content: replyContent, sendTime: new Date(), email }
    );
    await assistant.save();

    // Update usage
    await userModel.updateOne(
      { email },
      { $inc: { apiUseAiChatAssistantLimit: wordCount } }
    );

    return res.status(200).json({ data: replyContent });
  } catch (error) {
    console.error("chatWithOpenAI error:", error.message);
    res
      .status(500)
      .json({ error: "OpenAI chat failed", details: error.message });
  }
};

export const createAssistant = async (req, res) => {
  try {
    const {
      assistantIcon,
      assistantName,
      assistantTitle,
      model,
      randomness,
      frequencyPenalty,
      presencePenalty,
      maximumLength,
      assistantGroup,
      package: packageType,
      brandIcon,
      promptDescription,
    } = req.body;

    const assistantAvatarPath = req.file
      ? req.file.path.replace(/\\/g, "/")
      : ""; // fix windows backslash issue

    const newAssistant = await assistantModel.create({
      assistantName,
      assistantTitle,
      model,
      randomness,
      frequencyPenalty,
      presencePenalty,
      maximumLength,
      assistantGroup,
      packageType,
      brandIcon,
      promptDescription,
      assistantIcon: assistantAvatarPath, // Save image path here
    });

    res.status(200).json({ status: "success", data: newAssistant });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ status: "failed", message: "An error occurred", error });
  }
};

export const updateAssistantData = async (req, res) => {
  try {
    const {
      id,
      assistantIcon,
      assistantName,
      title,
      category,
      packageType,
      promptDescription,
      brandIcon,
      selectedModel,
      token,
      randomness,
      frequencyPenalty,
      presencePenalty,
    } = req.body;

    const updateAssistantData = {
      id: id,
      assistantIcon: assistantIcon,
      assistantName: assistantName,
      title: title,
      category: category,
      packageType: packageType,
      promptDescription: promptDescription,
      brandIcon: brandIcon,
      selectedModel,
      token,
      randomness,
      frequencyPenalty,
      presencePenalty,
    };
    const data = await assistantModel.findByIdAndUpdate(
      id,
      updateAssistantData,
      {
        new: true,
      }
    );
    res.status(200).json({ message: "success", data: data });
  } catch (error) {
    console.error("Error updating blog post:", error);
    res.status(400).json({
      status: "error",
      message: "Failed to update data",
      error: error,
    });
  }
};

export const assistantListAdmin = async (req, res) => {
  try {
    const chatAssistant = await assistantModel.find();

    res.status(200).json({
      status: "success",
      data: { chatAssistant },
    });
  } catch (error) {
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const showHideAssistant = async (req, res) => {
  const { id, bullionData } = req.body;
  try {
    const matchId = { _id: id };

    const updateData = await assistantModel.updateOne(matchId, {
      $set: { active: bullionData },
    });
    if (updateData.nModified === 0) {
      return res.status(404).json({
        status: "failed",
        message: "User not found or no changes applied",
      });
    }
    res.status(200).json({ message: "Update successful" });
  } catch (error) {
    console.error("Error updating data:", error);
    res.status(500).json({
      status: "error",
      message: "An error occurred during data update",
    });
  }
};

export const getEditAssistantAdvanceModel = async (req, res) => {
  const { id } = req.body;

  try {
    const data = await AiAssistAdvanceSettingModel.findOne({ selectedId: id });

    if (!data) {
      return res
        .status(404)
        .json({ status: "error", message: "Data not found" });
    }
    res.status(200).json({
      status: "success",
      message: "Data found successfully",
      data: data,
    });
  } catch (error) {
    res
      .status(400)
      .json({ status: "error", message: "Failed to fetch data", error: error });
  }
};
export const deleteAssistant = async (req, res) => {
  const id = req.params.id;
  const Query = { _id: id };
  try {
    const data = await assistantModel.deleteOne(Query);
    res
      .status(200)
      .json({ status: "success", message: "Delete successfully", data: data });
  } catch (error) {
    res
      .status(400)
      .json({ status: "error", message: "Not delete data", error: error });
  }
};
export const getAllAssistantUser = async (req, res) => {
  try {
    const data = await assistantModel.find({ active: "true" });
    const SpecialistAssistant = data.filter(
      (item) => item.category === "Specialist"
    );
    const EducationAssistant = data.filter(
      (item) => item.category === "Education"
    );
    const HealthAssistant = data.filter((item) => item.category === "Health");
    const BusinessAssistant = data.filter(
      (item) => item.category === "Business"
    );
    const InstructorAssistant = data.filter(
      (item) => item.category === "Instructor"
    );
    const otherAssistant = data.filter((item) => item.category === "other");

    res.status(200).json({
      success: true,
      SpecialistAssistant,
      EducationAssistant,
      HealthAssistant,
      BusinessAssistant,
      InstructorAssistant,
      otherAssistant,
      data,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateAssistantPositionInDB = async (req, res) => {
  const { id, newPosition } = req.body;
  try {
    const assistant = await assistantModel.findById(id);
    assistant.position = newPosition;
    await assistant.save();
    res
      .status(200)
      .json({ message: "Assistant position updated successfully" });
  } catch (error) {
    console.error("Error updating assistant position:", error);
    res.status(500).json({ error: "Failed to update assistant position" });
  }
};

export const vipAssistantListAdmin = async (req, res) => {
  try {
    const data = await assistantModel.find({ packageType: "VIP" });
    res.status(200).json({ success: true, data: data });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const premiumAssistantListAdmin = async (req, res) => {
  try {
    const data = await assistantModel.find({ packageType: "Premium" });
    res.status(200).json({ success: true, data: data });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export default {
  createAssistant,
  assistantListAdmin,
  showHideAssistant,
  getEditAssistantAdvanceModel,
  updateAssistantData,
  deleteAssistant,
  getAllAssistantUser,

  chatWithOpenAI,

  updateAssistantPositionInDB,
  vipAssistantListAdmin,
  premiumAssistantListAdmin,
};
