import fs from "fs";
import path from "path";

import axios from "axios";

import CaptionImageModel from "../DataModel/CaptionImageModel.js";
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

export const imageCaptionGenerate = async (req, res) => {
  const apiKey = await getOpenAIKey();
  if (!apiKey) {
    return res.status(500).json({ success: false, error: "API Key not found" });
  }

  const { inputMessage } = req.body;
  const { email } = req.headers;

  try {
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }
    const userPackage = await packageModel.aggregate([
      {
        $match: {
          packageType: user.plan,
          packageDuration: user.packageTime,
        },
      },
    ]);

    if (!userPackage || userPackage.length === 0) {
      return res.status(500).json({ error: "User package not found" });
    }

    const selectedPackage = userPackage[0];
    if (user.apiUseImageCaption <= selectedPackage.imageCaption) {
      return res.status(402).json({ error: "Caption limit exceeded" });
    }

    const imageFolder = "./AllFile/CaptionImages";
    const files = await fs.promises.readdir(imageFolder);

    if (files.length === 0) {
      return res.status(404).json({ success: false, error: "No image found" });
    }

    const lastFile = files[files.length - 1];
    const imagePath = path.join(imageFolder, lastFile);

    // ✅ Encode image to base64
    const data = await fs.promises.readFile(imagePath);
    const base64Image = Buffer.from(data).toString("base64");

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    };

    const payload = {
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are a professional content writer. Create a clean, appealing image caption and description based strictly on the user's request. Instruction: ${inputMessage}`,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`,
              },
            },
          ],
        },
      ],
      max_tokens: 1200,
    };

    // ✅ Call OpenAI
    const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      payload,
      { headers }
    );

    const responseData = response.data;
    const totalTokensUsed = responseData.usage?.total_tokens || 0;

    if (responseData.choices && responseData.choices.length > 0) {
      const finalResult = responseData.choices[0].message.content;

      // ✅ Save to DB
      await CaptionImageModel.findOneAndUpdate(
        { email },
        {
          $push: {
            messages: [
              {
                sender: "user",
                message: inputMessage,
                timestamp: new Date(),
                originalImage: imagePath,
              },
              {
                sender: "bot",
                message: finalResult,
                timestamp: new Date(),
              },
            ],
          },
        },
        { upsert: true, new: true }
      );

      await userModel.findOneAndUpdate(
        { email },
        {
          $inc: { apiUseImageCaption: totalTokensUsed },
        }
      );

      res.status(200).json({ success: true, messages: finalResult });
    } else {
      res.status(200).json({ success: false, error: "No result found" });
    }
  } catch (error) {
    console.error("Caption Generation Error:", error.message);
    res
      .status(400)
      .json({ success: false, error: "Caption generation failed" });
  }
};

export const captionImageDataList = async (req, res) => {
  try {
    const email = req.headers["email"];
    const aggregationResult = await CaptionImageModel.aggregate([
      { $match: { email: email } },
      {
        $addFields: {
          timestamp: { $toDate: "$timestamp" },
        },
      },
      { $sort: { timestamp: -1 } },
      {
        $facet: {
          data: [],
          total: [{ $count: "total" }],
        },
      },
    ]);

    const data = aggregationResult[0]?.data || [];
    const totalCount = aggregationResult[0]?.total?.[0]?.total || 0;

    res.status(200).json({
      status: "success",
      data: { data, totalCount },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ status: "failed", error: error.message, data: null });
  }
};

export default {
  imageCaptionGenerate,
  captionImageDataList,
};
