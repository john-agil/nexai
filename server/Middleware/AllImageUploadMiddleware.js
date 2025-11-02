import multer from "multer";
import path from "path";
import fs from "fs";

const UPLOAD_FOLDERS = {
  scratch: "./AllFile/ScratchFile",
  blog: "./AllFile/blogFile",
  imageConvert: "./AllFile/imageData",
  profile: "./AllFile/profileImages",
  documents: "./AllFile/documents",
  thumbnails: "./AllFile/thumbnails",
  imagination: "./AllFile/imaginationFile",
  descriptionImg: "./AllFile/CaptionImages",

};


const ensureDirectoryExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

Object.values(UPLOAD_FOLDERS).forEach(ensureDirectoryExists);

const createUploadMiddleware = (folderKey, options = {}) => {
  const {
    maxFileSize = 5000000, // 5MB default
    allowedTypes = ["image/jpeg", "image/jpg", "image/png"],
    fileNamePrefix = "",
    preserveOriginalName = false,
  } = options;

  // Validate folder key
  if (!UPLOAD_FOLDERS[folderKey]) {
    throw new Error(
      `Invalid folder key: ${folderKey}. Available keys: ${Object.keys(
        UPLOAD_FOLDERS
      ).join(", ")}`
    );
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = UPLOAD_FOLDERS[folderKey];
      ensureDirectoryExists(uploadPath);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const fileExt = path.extname(file.originalname);
      let fileName;

      if (preserveOriginalName) {
        const baseName = path.basename(file.originalname, fileExt);
        fileName = `${fileNamePrefix}${baseName}_${Date.now()}${fileExt}`;
      } else {
        fileName = `${fileNamePrefix}${Date.now()}${fileExt}`;
      }

      cb(null, fileName);
    },
  });

  return multer({
    storage,
    limits: { fileSize: maxFileSize },
    fileFilter: (req, file, cb) => {
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        const allowedExts = allowedTypes
          .map((type) => type.split("/")[1])
          .join(", ");
        cb(new Error(`Only upload ${allowedExts.toUpperCase()} files.`));
      }
    },
  });
};

// Pre-configured middleware instances
const uploadMiddlewares = {
  scratchImage: createUploadMiddleware("scratch"),
  imaginationFile: createUploadMiddleware("imagination"),
  descriptionImage: createUploadMiddleware("descriptionImg"),

  blogImage: createUploadMiddleware("blog", {
    fileNamePrefix: "blog_",
    maxFileSize: 3000000,
  }),

  imageConvert: createUploadMiddleware("imageConvert", {
    fileNamePrefix: "convert_",
    maxFileSize: 10000000,
  }),

  profileImage: createUploadMiddleware("profile", {
    fileNamePrefix: "profile_",
    maxFileSize: 2000000,
  }),

  documents: createUploadMiddleware("documents", {
    maxFileSize: 20000000,
    allowedTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ],
    fileNamePrefix: "doc_",
    preserveOriginalName: true,
  }),

  thumbnails: createUploadMiddleware("thumbnails", {
    fileNamePrefix: "thumb_",
    maxFileSize: 1000000,
  }),
};

// Dynamic middleware that chooses folder from request
const dynamicUploadMiddleware = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const folderType =
        req.body.folderType ||
        req.query.folderType ||
        req.params.folderType ||
        "scratch";
      const uploadPath = UPLOAD_FOLDERS[folderType] || UPLOAD_FOLDERS.scratch;
      ensureDirectoryExists(uploadPath);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const folderType =
        req.body.folderType ||
        req.query.folderType ||
        req.params.folderType ||
        "scratch";
      const fileExt = path.extname(file.originalname);
      const fileName = `${folderType}_${Date.now()}${fileExt}`;
      cb(null, fileName);
    },
  }),
  limits: { fileSize: 5000000 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only upload JPEG, JPG, PNG files."));
    }
  },
});

// Export everything (ESM way)
export {
  createUploadMiddleware,
  uploadMiddlewares,
  UPLOAD_FOLDERS,
  dynamicUploadMiddleware,
};
