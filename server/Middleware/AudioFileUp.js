import multer from "multer";
import path from "path";
import fs from "fs";

import { fileURLToPath } from "url";
import { dirname } from "path";

// __dirname replacement for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const AUDIO_FOLDER = path.join(__dirname, "../AllFile/AudioFiles");

try {
  fs.accessSync(AUDIO_FOLDER, fs.constants.R_OK | fs.constants.W_OK);
} catch (err) {
  console.error(`Error accessing ${AUDIO_FOLDER}: ${err}`);
  process.exit(1);
}

let fileCounter = 0;

const destination = (req, file, cb) => {
  cb(null, AUDIO_FOLDER);
};

const filename = (req, file, cb) => {
  fileCounter++;
  const fileExt = path.extname(file.originalname);
  const fileName = `${fileCounter}${fileExt}`;
  cb(null, fileName);
};

const storage = multer.diskStorage({
  destination,
  filename,
});

const uploadAudio = multer({
 
  storage,
  limits: {
    fileSize: 20 * 1024 * 1024, 
  },
  fileFilter: (req, file, cb) => {

    const allowedTypes = [
      "audio/mpeg",
      "audio/mpga",
      "audio/m4a",
      "audio/webm",
      "audio/mp4",
      "audio/mp3",
      "audio/wav",
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only supported audio files are allowed."));
    }
  },
});

export default uploadAudio;
