import multer from "multer";
import path from "path";
import fs from "fs";
import { exec } from "child_process";
import ffmpegPath from "ffmpeg-static";


const UPLOAD_FOLDER = "./AllFile/VideoToText";
if (!fs.existsSync(UPLOAD_FOLDER)) {
  fs.mkdirSync(UPLOAD_FOLDER, { recursive: true });
}

const TEMP_FOLDER = "./temp_video_uploads";
if (!fs.existsSync(TEMP_FOLDER)) {
  fs.mkdirSync(TEMP_FOLDER, { recursive: true });
}

const convertVideoToMP3 = (videoPath, audioPath) => {
  return new Promise((resolve, reject) => {
    const command = `"${ffmpegPath}" -i "${videoPath}" -vn -acodec libmp3lame "${audioPath}"`;
    exec(command, (error, stdout, stderr) => {
      if (error) {
        console.error("❌ Conversion error:", stderr);
        reject(error);
      } else {
        console.log("✅ MP3 conversion complete");
        resolve();
      }
    });
  });
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, TEMP_FOLDER),
  filename: (req, file, cb) => {
    const fileName = `${Date.now()}.mp4`;
    cb(null, fileName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("video/")) cb(null, true);
    else cb(new Error("Only video files allowed."));
  },
});

const videoToText = [
  upload.single("video"),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: "No video uploaded." });
      }

      const videoPath = req.file.path;
      const audioFileName = `${Date.now()}.mp3`;
      const audioPath = path.join(UPLOAD_FOLDER, audioFileName);

      await convertVideoToMP3(videoPath, audioPath);

      fs.unlinkSync(videoPath);

      req.audioFilePath = audioPath; 
      next();
    } catch (err) {
      console.error("Middleware Error:", err);
      res.status(500).json({
        success: false,
        error: "Failed to process video",
      });
    }
  },
];

export default videoToText;
