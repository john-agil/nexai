import fs from "fs";
import path from "path";
import base64 from "base64-js";
import OpenAI from "openai";
import axios from "axios";

// Import local models
import visionModel from "../DataModel/VisionModel.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";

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


export const ImageToText = async (req, res) => {
  const apiKey = await getOpenAIKey();
  if (!apiKey) return res.status(500).json({ error: "Missing OpenAI API key" });

  const { descriptionValue, selectedLanguage } = req.body;
  const email = req.headers.email;

  try {
    const user = await userModel.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const [userPackage] = await packageModel.aggregate([
      { $match: { packageType: user.plan, packageDuration: user.packageTime } },
    ]);

    if (!userPackage)
      return res.status(500).json({ error: "Package info missing" });

    if (user.apiUseAiVisionLimit >= userPackage.aiVisionLimit) {
      return res.status(402).json({ error: "Access limit exceeded" });
    }

    const Vision_FOLDER = "./AllFile/Vision_image";
    const files = fs.readdirSync(Vision_FOLDER);
    if (!files.length)
      return res.status(400).json({ error: "No image file found" });

    const imagePath = path.join(Vision_FOLDER, files[0]);
    if (!fs.existsSync(imagePath)) {
      return res.status(400).json({ error: "Image not found" });
    }

    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = base64.fromByteArray(imageBuffer);

    const formattedPrompt = `
You are a multilingual assistant. Based on the image and the following instruction, extract useful content and present it in a well-structured, professional format.

Instruction: ${descriptionValue}
Language: ${selectedLanguage}

Please:
- Write the content in bullet points or numbered steps if applicable.
- Use formal tone suitable for ${selectedLanguage} readers.
- Do NOT include any unnecessary explanation.

If the image contains handwriting or scanned text, extract it accurately.
`;

    const payload = {
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: formattedPrompt },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      max_tokens: 1600,
    };

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };

    let response;
    try {
      response = await axios.post(
        "https://api.openai.com/v1/chat/completions",
        payload,
        { headers }
      );
    } catch (err) {
      console.error("OpenAI API error:", err.response?.data || err.message);
      return res.status(400).json({
        success: false,
        error: err.response?.data?.error?.message || "OpenAI request failed",
      });
    }

    const finalText = response.data?.choices?.[0]?.message?.content;
    const totalTokens = response.data?.usage?.total_tokens || 0;

    if (!finalText) {
      return res
        .status(500)
        .json({ success: false, error: "No content received" });
    }

    const timestamp = new Date().toISOString();
    await visionModel.create({ text: finalText, timestamp, email });

    await userModel.findOneAndUpdate(
      { email },
      { $inc: { apiUseAiVisionLimit: totalTokens } }
    );

    // Clean up uploaded image
    for (const file of files) {
      fs.unlinkSync(path.join(Vision_FOLDER, file));
    }

    return res.status(200).json({ success: true, messages: finalText });
  } catch (error) {
    console.error("Controller error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to generate text from image",
    });
  }
};

export const getAllImagToTextUserData = async (req, res) => {
  try {
    const email = req.headers["email"];
    const searchValue = req.params.searchKeyword || "";
    const searchRgx = new RegExp(searchValue, "i");

    const matchStage = {
      $match: {
        email: email,
        $or: [
          { url: searchRgx },
          { size: searchRgx },
          { email: searchRgx },
          { timestamp: searchRgx },
        ],
      },
    };

    const addTimestampStage = {
      $addFields: {
        timestamp: {
          $toDate: "$timestamp",
        },
      },
    };

    const sortStage = {
      $sort: { timestamp: -1 },
    };

    const result = await visionModel
      .aggregate([matchStage, addTimestampStage, sortStage])
      .exec();

    res.status(200).json({
      status: "success",
      data: result,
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

export default {
  ImageToText,
  getAllImagToTextUserData,
};
