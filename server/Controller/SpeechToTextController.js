
import OpenAI from "openai";
import fs from "fs";
import path from "path";

import audioDataModel from "../DataModel/AudioModel.js";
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


const AUDIO_FOLDER = "./AllFile/AudioFiles";

export const getLastFileNumber = (files) => {
  return files
    .filter((fileName) => /^\d+\..+$/.test(fileName))
    .map((fileName) => {
      const parts = fileName.split(".");
      return {
        number: parseInt(parts[0], 10),
        extension: parts[1],
      };
    })
    .sort((a, b) => a.number - b.number)
    .pop();
};

export const SpeechToText = async (req, res) => {
  const apiKey = await getOpenAIKey();
  const openai = new OpenAI({
    apiKey: apiKey,
  });

  const email = req.headers.email;
  console.log(email)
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
    if (user.apiUseSpeechToTextLimit >= selectedPackage.speechToTextLimit) {
      fs.readdir(AUDIO_FOLDER, (err, files) => {
        if (err) {
          console.error(err);
          return res
            .status(500)
            .json({ success: false, error: "Error reading audio files" });
        }
        files.forEach((file) => {
          const filePath = path.join(AUDIO_FOLDER, file);
          fs.unlinkSync(filePath);
        });
      });

      return res
        .status(402)
        .json({ error: "Access limit exceeded for audio generation" });
    }

    fs.readdir(AUDIO_FOLDER, async (err, files) => {
      if (err) {
        console.error(err);
        return res
          .status(500)
          .json({ success: false, error: "Error reading audio files" });
      }

      const lastFile = getLastFileNumber(files);
      if (lastFile !== undefined) {
        const lastFileName = `${lastFile.number}.${lastFile.extension}`;
        const lastFilePath = path
          .join(AUDIO_FOLDER, lastFileName)
          .replace(/\\/g, "/");

        try {
          const transcription = await openai.audio.transcriptions.create({
            file: fs.createReadStream(lastFilePath),
            model: "whisper-1",
          });

          const Text = transcription.text;
          const timestamp = new Date().toISOString();

          // 🔢 Approximate token count: text length / 4
          const tokenEstimate = Math.ceil(Text.length / 4);

          // Save transcription and token count
          await audioDataModel.create({
            Text: Text,
            email: email,
            createDate: timestamp,
          });

          // Update user usage
          await userModel.findOneAndUpdate(
            { email },
            {
              $inc: {
                apiUseSpeechToTextLimit:tokenEstimate,
              
              },
            }
          );

          // Delete audio files
          files.forEach((file) => {
            const filePath = path.join(AUDIO_FOLDER, file);
            fs.unlinkSync(filePath);
          });

          res.status(200).json({
            success: true,
            text: Text,
            tokensUsed: tokenEstimate,
          });
        } catch (error) {
          console.error("OpenAI API Error:", error);
          res
            .status(500)
            .json({ success: false, error: "Text could not be generated" });
        }
      } else {
        res.status(500).json({ success: false, error: "No audio files found" });
      }
    });
  } catch (error) {
    console.error("Error in SpeechToText:", error);
    res
      .status(500)
      .json({ success: false, error: "Text could not be generated" });
  }
};


export const AllFileAudioText = async (req, res) => {
  const email = req.headers["email"];

  try {
    const resultCursor = audioDataModel.aggregate([
      {
        $match: {
          email: email,
        },
      },
      {
        $addFields: {
          timestamp: "$createDate",
        },
      },
      {
        $sort: { timestamp: -1 },
      },
      {
        $facet: {
          data: [],
          total: [{ $count: "total" }],
          dailyCounts: [
            {
              $group: {
                _id: {
                  $dateToString: {
                    format: "%m %d",
                    date: { $toDate: "$createDate" },
                  },
                },
                Text: { $sum: 1 },
              },
            },
            { $sort: { _id: -1 } },
          ],
        },
      },
    ]);

    const result = await resultCursor.exec();
    const { data, total} = result[0];
 

    res.status(200).json({
      status: "success",
      data,
      total: total[0]?.total || 0,
  
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: "failed", error: error.message });
  }
};


export default  { SpeechToText, AllFileAudioText };
