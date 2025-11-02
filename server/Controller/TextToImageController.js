import fs from "fs";
import path from "path";
import axios from "axios";
import OpenAI from "openai";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";
import TextToImageModel from "../DataModel/TextToImageSchema.js";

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


export const TextToImageController = async (req, res) => {
  try {
    const apiKey = await getOpenAIKey();
    if (!apiKey)
      return res.status(500).json({ error: "OpenAI API key not found." });

    const openai = new OpenAI({ apiKey });

    const {
      imagePrompt,
      imgsQuality,
      imageSize,
      imageStyle,
      imageMode,
      numberOfImages,
      lightningStyle,
    } = req.body;

    const email = req.headers.email;
    const user = await userModel.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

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
    if (user.apiUseTextToImage <= selectedPackage.textToImage) {
      return res
        .status(402)
        .json({ error: "Text-to-image generation limit exceeded" });
    }

    const totalImages = parseInt(numberOfImages, 10);
    const UPLOAD_FOLDER = "./AllFile/Upload-image";

    if (!fs.existsSync(UPLOAD_FOLDER)) {
      fs.mkdirSync(UPLOAD_FOLDER, { recursive: true });
    }

    let totalTokenUsed = 0;

    for (let i = 0; i < totalImages; i++) {
      const fullPrompt = `Create a high-quality image of ${imagePrompt}, in ${imageStyle} style,lighting ${lightningStyle}, with ${imageMode} mood.  Use balanced composition, sharp detail, and realistic visual aesthetics.`;

      const tokenEstimate = Math.ceil(fullPrompt.split(" ").length * 1.3);
      totalTokenUsed += tokenEstimate;

      const response = await openai.images.generate({
        model: "dall-e-3",
        prompt: fullPrompt,
        size: imageSize,
        quality: imgsQuality,
      });

      const imageUrl = response.data[0].url;
      const fileName = `${Date.now()}_${i}.jpg`;
      const filePath = path.join(UPLOAD_FOLDER, fileName);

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

      // Save metadata in MongoDB
      await TextToImageModel.create({
        email,
        imagePrompt,
        imgsQuality,
        imageSize,
        imageStyle,
        imageMode,
        url: filePath,
        tokenUsed: tokenEstimate,
        timestamp: new Date(),
      });

      // Update user image usage count
      await userModel.findOneAndUpdate(
        { email },
        { $inc: { apiUseTextToImage: totalTokenUsed } }
      );
    }

    res.status(200).json({
      success: true,
      message: `${totalImages} image(s) generated and saved.`,
    });
  } catch (error) {
    console.error("Image generation error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to generate and save image(s)",
    });
  }
};

export const GetTextToImageList = async (req, res) => {
  const email = req.headers["email"];

  try {
    if (!email) {
      return res
        .status(400)
        .json({ status: "failed", error: "Email is required in headers." });
    }

    // Get all images for the user
    const imageList = await TextToImageModel.find({ email }).sort({
      timestamp: -1,
    });

    res.status(200).json({
      status: "success",
      data: imageList,
    });
  } catch (error) {
    console.error("Error in AiImageList:", error);
    res.status(500).json({ status: "failed", error: error.message });
  }
};

export const AllImageTableData = async (req, res) => {
  try {
    const email = req.headers["email"];
    const aggregationResult = await TextToImageModel.aggregate([
      { $match: { email: email } },
    ]).toArray();
    if (!aggregationResult || aggregationResult.length === 0) {
      return res.status(404).json({
        status: "failed",
        error: "No data found for the provided email",
      });
    }

    const data = aggregationResult;
    res.status(200).json({
      status: "success",
      data: data,
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ status: "failed", error: error.message, data: null });
  }
};

export default {
  TextToImageController,
  GetTextToImageList,

  AllImageTableData,
};
