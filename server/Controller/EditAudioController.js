import OpenAI from "openai";
import fs from "fs";
import path from "path";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import editAudioModel from "../DataModel/EditAudioModel.js";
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

const INPUT_AUDIO_FOLDER = "./AllFile/EditAudioFile";
const OUTPUT_AUDIO_FOLDER = "./AllFile/GeneratedAudioFile";

// Helper to get last uploaded file
function getLastFileNumber(files) {
  const validFiles = files
    .map((file) => {
      const parts = file.split(".");
      if (parts.length < 2) return null;
      return { number: parseInt(parts[0]), extension: parts[1] };
    })
    .filter(Boolean)
    .sort((a, b) => b.number - a.number);
  return validFiles[0];
}

export const editAudioFile = async (req, res) => {
  const apiKey = await getOpenAIKey();
  const openai = new OpenAI({ apiKey });

  const { description, selectedLanguage, selectedVoice, selectedModel } =
    req.body;
  const email = req.headers.email;

  try {
    const user = await userModel.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const userPackage = await packageModel.findOne({
      packageType: user.plan,
      packageDuration: user.packageTime,
    });

    if (!userPackage)
      return res
        .status(500)
        .json({ error: "User package information not found" });

    if (user.apiUseEditAudioLimit >= userPackage.editAudioLimit) {
      fs.readdir(INPUT_AUDIO_FOLDER, (err, files) => {
        if (!err) {
          files.forEach((file) =>
            fs.unlinkSync(path.join(INPUT_AUDIO_FOLDER, file))
          );
        }
      });
      return res
        .status(402)
        .json({ error: "Access limit exceeded for audio generation" });
    }

    fs.readdir(INPUT_AUDIO_FOLDER, async (err, files) => {
      if (err)
        return res
          .status(500)
          .json({ success: false, error: "Error reading input files" });

      const lastFile = getLastFileNumber(files);
      if (!lastFile)
        return res
          .status(500)
          .json({ success: false, error: "No audio files found" });

      const lastFileName = `${lastFile.number}.${lastFile.extension}`;
      const lastFilePath = path
        .join(INPUT_AUDIO_FOLDER, lastFileName)
        .replace(/\\/g, "/");

      try {
        const transcription = await openai.audio.transcriptions.create({
          file: fs.createReadStream(lastFilePath),
          model: "whisper-1",
        });

        const transcribedText = transcription.text;
        const estimatedTranscriptionTokens = Math.ceil(
          transcribedText.length / 4
        );

        // 2. Combine
        const combinedText = `${description} ${transcribedText}`;

        // 3. Translate
        const translationResponse = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are a translation engine. Only return the translated version of the input. Do not add any extra words, greetings, or commentary.",
            },
            {
              role: "user",
              content: `Translate this into ${selectedLanguage}: ${combinedText}`,
            },
          ],
        });

        const translatedText =
          translationResponse.choices[0].message.content.trim();
        const translationTokens = translationResponse.usage?.total_tokens || 0;

        // 5. Generate audio
        const mp3 = await openai.audio.speech.create({
          model: selectedModel,
          voice: selectedVoice,
          input: translatedText,
        });

        if (!fs.existsSync(OUTPUT_AUDIO_FOLDER)) {
          fs.mkdirSync(OUTPUT_AUDIO_FOLDER, { recursive: true });
        }

        const fileName = `${Date.now()}.mp3`;
        const outputFilePath = path.join(OUTPUT_AUDIO_FOLDER, fileName);
        const buffer = Buffer.from(await mp3.arrayBuffer());

        await fs.promises.writeFile(outputFilePath, buffer);
        await fs.promises.access(outputFilePath);

        const timestamp = new Date().toISOString();

        // 6. Estimate speech token usage
        const estimatedSpeechTokens = Math.ceil(translatedText.length / 4);

        const totalTokenUsed =
          translationTokens +
          estimatedSpeechTokens +
          estimatedTranscriptionTokens;

        // 7. Update user usage
        await userModel.findOneAndUpdate(
          { email },
          {
            $inc: {
              apiUseEditAudioLimit: totalTokenUsed,
            },
          }
        );

        // 8. Save result
        const result = await editAudioModel.create({
          originalAudio: lastFilePath,
          audio: outputFilePath,
          text: translatedText,
          createDate: timestamp,
          email,
          language: selectedLanguage,
          model: selectedModel,
          voice: selectedVoice,
        });

        res.status(200).json({ success: true, text: result });
      } catch (error) {
        console.error("Processing error:", error);
        res
          .status(500)
          .json({ success: false, error: "Could not process audio" });
      }
    });
  } catch (error) {
    console.error("Edit Audio Error:", error);
    res.status(500).json({ success: false, error: "Internal server error" });
  }
};

export const allEditAudio = async (req, res) => {
  try {
    const email = req.headers["email"];

    const aggregationResult = await editAudioModel.aggregate([
      { $match: { email } },
      { $sort: { createDate: -1 } },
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
    console.error("allEditAudio error:", error);
    res.status(500).json({
      status: "failed",
      error: error.message,
      data: null,
    });
  }
};

export const deleteEditAudio = async (req, res) => {
  const id = req.params.id;
  try {
    const record = await editAudioModel.findById(id);
    if (!record) {
      return res
        .status(404)
        .json({ status: "error", message: "Record not found" });
    }

    // Delete files from filesystem
    const filesToDelete = [record.originalAudio, record.audio];
    filesToDelete.forEach((filePath) => {
      if (filePath) {
        fs.unlink(filePath, (err) => {
          if (err) console.warn(`Failed to delete file: ${filePath}`, err);
        });
      }
    });

    // Delete record from DB
    await editAudioModel.deleteOne({ _id: id });

    res
      .status(200)
      .json({ status: "success", message: "Deleted successfully" });
  } catch (error) {
    console.error("Delete error:", error);
    res
      .status(500)
      .json({ status: "error", message: "Failed to delete", error });
  }
};

export default { editAudioFile, allEditAudio, deleteEditAudio };
