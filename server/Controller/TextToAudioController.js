import fs from "fs/promises";
import path from "path";
import OpenAI from "openai";

import textToAudioModel from "../DataModel/textToAudio.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import openAiApiModel from"../DataModel/OpenAISettingModel.js";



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

export const textToAudio = async (req, res) => {
  try {
    const apiKey = await getOpenAIKey();
    const openai = new OpenAI({ apiKey });

    const {
      selectedModel,
      selectedVoice,
      selectedLanguage,
      prompt
    } = req.body;

    const email = req.headers.email;
    if (!prompt) {
      return res.status(400).json({ error: "Text (prompt) is required" });
    }

    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    const userPackage = await packageModel.aggregate([
      {
        $match: {
          packageType: user.plan,
          packageDuration: user.packageTime
        }
      }
    ]);

    if (!userPackage?.length) {
      return res
        .status(500)
        .json({ error: "User package information not found" });
    }

    const selectedPackage = userPackage[0];

    if (
      user.apiUseAiVoiceoverLimit <= selectedPackage.aiVoiceoverLimit
    ) {
      return res
        .status(402)
        .json({ error: "Access limit exceeded for audio generation" });
    }

    let finalPrompt = prompt;

    if (selectedLanguage && selectedLanguage.toLowerCase() !== "english") {
      const translationPrompt = `Translate the following text to ${selectedLanguage}:\n${prompt}`;

      const translationResponse = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: "You are a helpful translator." },
          { role: "user", content: translationPrompt }
        ]
      });

      finalPrompt =
        translationResponse.choices[0]?.message?.content?.trim() || prompt;
    }

    const estimatedTokens = Math.ceil(finalPrompt.trim().split(/\s+/).length * 1.3);
    const mp3 = await openai.audio.speech.create({
      model: selectedModel,
      voice: selectedVoice,
      input: finalPrompt
    });

    const fileName = `${Date.now()}.mp3`;
    const filePath = path.join("./AllFile/TextToAudioFile", fileName);
    const buffer = Buffer.from(await mp3.arrayBuffer());
    await fs.writeFile(filePath, buffer);
    await userModel.findOneAndUpdate(
      { email },
      { $inc: { apiUseAiVoiceoverLimit: estimatedTokens } }
    );

    const result = await textToAudioModel.create({
      audio: filePath,
      text: finalPrompt,
      createDate: new Date(),
      email,
      language: selectedLanguage || "",
      model: selectedModel,
      voice: selectedVoice,
      estimatedToken: estimatedTokens
    });

    res.status(200).json({
      success: true,
      message: "Audio generated and saved to MongoDB.",
      audioId: result._id,
      estimatedTokens
    });

  } catch (err) {
    console.error(err);
    const message =
      err?.response?.data?.error?.message || "Error generating and saving audio";
    res.status(500).json({ error: message });
  }
};


export const AudioTableData = async (req, res) => {
  try {
    const email = req.headers["email"];

    if (!email) {
      return res.status(400).json({
        status: "failed",
        error: "Email header is required",
        data: null,
      });
    }

    const AudioData = await textToAudioModel.find({ email }).sort({ createDate: -1 });

    res.status(200).json({
      status: "success",
      data: {
        AudioData,
        totalCount: AudioData.length,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: "failed",
      error: error.message,
      data: null,
    });
  }
};


export const deleteAudio = async (req, res) => {
  const id = req.params.id;
  const Query = { _id: id };
  try {
    const data = await textToAudioModel.deleteOne(Query);
    res
      .status(200)
      .json({ status: "success", message: "Delete successfully", data: data });
  } catch (error) {
    res
      .status(400)
      .json({ status: "error", message: "Not delete data", error: error });
  }
};

export default {
  textToAudio,
  AudioTableData,
  deleteAudio,

};
