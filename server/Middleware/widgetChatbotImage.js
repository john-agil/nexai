import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const UPLOAD_FOLDER = path.join(__dirname, "../AllFile/widgetChatBot");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_FOLDER);
  },
  filename: (req, file, cb) => {
    const fileExt = path.extname(file.originalname);
    const fileName = Date.now();
    cb(null, fileName + fileExt);
  },
});

const widgetChatbotImage = multer({
  storage: storage,
  limits: {
    fileSize: 1000000000,
  },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === "image/jpeg" ||
      file.mimetype === "image/jpg" ||
      file.mimetype === "image/png"
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only upload JPEG, JPG, PNG files."));
    }
  },
});

export default widgetChatbotImage;

