import OpenAI from "openai";
import fs from "fs";
import path from "path";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";
import VideoToText from "../DataModel/VideoToTextModel.js";

const AUDIO_FOLDER = "./AllFile/VideoToText";


const estimateTokens = (text) => {
    const words = text.trim().split(/\s+/);
    return Math.ceil((text.length / 4) + words.length * 0.2);
};

// Get API key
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


export const videoToTextController = async (req, res) => {
    const apiKey = await getOpenAIKey();
    if (!apiKey) {
        return res.status(500).json({ error: "OpenAI API key not found" });
    }

    const openai = new OpenAI({ apiKey });
    const email = req.headers.email;

    try {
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
            return res.status(500).json({ error: "User package info not found" });
        }

        const selectedPackage = userPackage[0];
        if (user.apiUseVideoToTextLimit >= selectedPackage.videoToTextLimit) {
            // Cleanup
            fs.readdirSync(AUDIO_FOLDER).forEach((file) =>
                fs.unlinkSync(path.join(AUDIO_FOLDER, file))
            );
            return res.status(402).json({ error: "API usage limit exceeded" });
        }

        const audioFiles = fs
            .readdirSync(AUDIO_FOLDER)
            .filter(file => file.endsWith(".mp3"))
            .map(file => ({
                file,
                time: fs.statSync(path.join(AUDIO_FOLDER, file)).mtime.getTime(),
            }))
            .sort((a, b) => b.time - a.time); // latest first

        if (audioFiles.length === 0) {
            return res.status(404).json({ success: false, error: "No audio files found" });
        }

        const latestAudioPath = path.join(AUDIO_FOLDER, audioFiles[0].file);

        // Transcribe
        const transcription = await openai.audio.transcriptions.create({
            file: fs.createReadStream(latestAudioPath),
            model: "whisper-1",
        });

        const text = transcription.text;
        const tokenUsed = estimateTokens(text);

        // Save transcription to DB
        await VideoToText.create({
            email,
            text,
            createDate: new Date().toISOString(),
        });

        // Update user token usage
        await userModel.findOneAndUpdate(
            { email },
            {
                $inc: {
                    apiUseVideoToTextLimit: tokenUsed,
                },
            }
        );

        // Clean up audio
        fs.unlinkSync(latestAudioPath);

        res.status(200).json({ success: true, text, tokens: tokenUsed });
    } catch (error) {
        console.error("Error in transcription controller:", error);
        res.status(500).json({ success: false, error: "Text conversion failed" });
    }
};

export const getVideoToText = async (req, res) => {
  try {
    const email = req.headers["email"];

    if (!email) {
      return res.status(400).json({
        status: "failed",
        error: "Email header is required",
        data: null,
      });
    }

    const data = await VideoToText.find({ email }).sort({ createDate: -1 });

    res.status(200).json({
      status: "success",
      data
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



export default { videoToTextController, getVideoToText };
