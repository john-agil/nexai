import imageChatModel from "../DataModel/ImageChatModel.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import fs from "fs";
import path from "path";
import axios from "axios";
import OpenAI from "openai";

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


export const userChatImage = async (req, res) => {
  const apiKey = await getOpenAIKey();
  const openai = new OpenAI({
    apiKey: apiKey,
  });
  const { inputMessage } = req.body;
  const email = req.headers.email;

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
      return res
        .status(500)
        .json({ error: "User package information not found" });
    }

    const selectedPackage = userPackage[0];
    if (user.apiUseChatImageLimit >= selectedPackage.chatImageLimit) {
      return res
        .status(402)
        .json({ error: "Access limit exceeded for image generation" });
    }

    const numberOfImages = 1;
    const UPLOAD_FOLDER = "./AllFile/ChatImage";
    const fullPrompt = `${inputMessage}. Generate exactly this as described, in the style of a senior product photographer, clean lighting, sharp focus, high resolution.`;

    const tokenEstimate = Math.ceil(fullPrompt.split(" ").length * 1.3);

    for (let i = 0; i < numberOfImages; i++) {
      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: fullPrompt,
        size: "1024x1024",
      });
      const imageUrl = response.data[0].url;
      const imagePath = `${Date.now()}_${i}.jpg`;
      const filePath = path.join(UPLOAD_FOLDER, imagePath);

      const imageResponse = await axios({
        url: imageUrl,
        method: "GET",
        responseType: "stream",
      });

      const writer = fs.createWriteStream(filePath);

      imageResponse.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on("finish", resolve);
        writer.on("error", reject);
      });

      await imageChatModel.findOneAndUpdate(
        { email },
        {
          $push: {
            messages: [
              {
                sender: "user",
                message: inputMessage,
                timestamp: new Date(),
              },
              {
                sender: "bot",
                message: filePath,
                timestamp: new Date(),
              },
            ],
          },
        },
        { upsert: true, new: true }
      );

      await userModel.findOneAndUpdate(
        { email },
        { $inc: { apiUseChatImageLimit: tokenEstimate } }
      );
    }

    res.status(200).json({
      success: true,
      message: `Generated and saved ${numberOfImages} images successfully.`,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: "Failed to generate and save images",
    });
  }
};

export const getAllMatchDataUser = async (req, res) => {
  try {
    const email = req.headers["email"];
    const aggregationResult = await imageChatModel.aggregate([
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
  userChatImage,

  getAllMatchDataUser,
};
