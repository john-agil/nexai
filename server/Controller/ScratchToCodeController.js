
import fs from "fs/promises";
import path from "path";
import base64 from "base64-js";
import axios from "axios";
import OpenAI from "openai";
import scratchToCodeSchemaModel from "../DataModel/ScratchToCode.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";



const INPUT_IMAGE_FOLDER = "./AllFile/ScratchFile";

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

function getLastFileNumber(files) {
  const validFiles = files
    .map((file) => {
      const parts = file.split(".");
      if (parts.length < 2) return null;
      return { name: file, number: parseInt(parts[0]) || 0 };
    })
    .filter(Boolean)
    .sort((a, b) => b.number - a.number);

  return validFiles[0]?.name || null;
}

export const AIScratchCodeGenerate = async (req, res) => {
  try {
    const { inputMessage } = req.body;
    const { email } = req.headers;

    const apiKey = await getOpenAIKey();
    if (!apiKey) return res.status(500).json({ error: "OpenAI key not found" });

    const user = await userModel.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const userPackage = await packageModel.findOne({
      packageType: user.plan,
      packageDuration: user.packageTime,
    });

    if (!userPackage) return res.status(500).json({ error: "Package not found" });
    if (user.apiUseScratchToCodeLimit >= userPackage.scratchToCodeLimit) {
      return res.status(402).json({ error: "API limit exceeded" });
    }

    // ✅ Step 1: Get the latest image from the folder
    const files = await fs.readdir(INPUT_IMAGE_FOLDER);
    const latestFile = getLastFileNumber(files);

    if (!latestFile) return res.status(400).json({ error: "No image found in folder" });

    const imagePath = path.join(INPUT_IMAGE_FOLDER, latestFile);
    const rawImageData = await fs.readFile(imagePath);
    const base64Image = base64.fromByteArray(rawImageData);

    const ext = path.extname(imagePath).toLowerCase().replace(".", "");
    const mimeType = `image/${ext === "jpg" ? "jpeg" : ext}`;

    // ✅ Step 2: GPT-4 Vision request
    const payload = {
      model: "gpt-4o",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `You are a senior front-end engineer. Generate complete, clean, responsive code based on the uploaded UI and the following instruction: "${inputMessage}".`,
            },
            {
              type: "image_url",
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`,
                detail: "high",
              },
            },
          ],
        },
      ],
      max_tokens: 2500,
    };

    const visionRes = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      payload,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
      }
    );

    const generatedCode = visionRes.data.choices?.[0]?.message?.content?.trim() || "";
    const totalTokensUsed = visionRes.data.usage?.total_tokens || 0;

    // ✅ Step 3: Save chat
    await scratchToCodeSchemaModel.findOneAndUpdate(
      { email },
      {
        $push: {
          messages: [
            {
              sender: "user",
              message: inputMessage,
              originalImage: imagePath,
              timestamp: new Date(),
            },
            {
              sender: "bot",
              message: generatedCode,
              timestamp: new Date(),
            },
          ],
        },
      },
      { upsert: true, new: true }
    );

    // ✅ Step 4: Update token usage
    await userModel.findOneAndUpdate(
      { email },
      { $inc: { apiUseScratchToCodeLimit: totalTokensUsed } }
    );

    res.status(200).json({ success: true, messages: generatedCode });
  } catch (error) {
    console.error("AIScratchCodeGenerate error:", error);
    res.status(500).json({ success: false, error: "Internal server error" });
  }
};



export const aiScratchCodeList = async (req, res) => {
  try {
    const email = req.headers["email"];
    const aggregationResult = await scratchToCodeSchemaModel.aggregate([
      { $match: { email: email } },
      {
        $addFields: {
          timestamp: { $toDate: "$timestamp" }
        }
      },
      { $sort: { timestamp: -1 } },
      {
        $facet: {
          data: [],
          total: [{ $count: "total" }]
        }
      }
    ]);

    const data = aggregationResult[0]?.data || [];
    const totalCount = aggregationResult[0]?.total?.[0]?.total || 0;

    res.status(200).json({
      status: "success",
      data: { data, totalCount }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: "failed", error: error.message, data: null });
  }
};
export default { AIScratchCodeGenerate, aiScratchCodeList };
