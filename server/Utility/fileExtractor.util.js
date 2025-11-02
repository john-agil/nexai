import { TextLoader } from "langchain/document_loaders/fs/text";

import path from "path";
import fs from "fs/promises";

const LOADER_MAP = {
  ".txt": TextLoader,
};

export const extractTextFromFile = async (filePath) => {
  try {
    const ext = path.extname(filePath).toLowerCase();
    const LoaderClass = LOADER_MAP[ext];

    if (!LoaderClass) {
      throw new Error(`Unsupported file type: ${ext}`);
    }

    const loader = new LoaderClass(filePath);
    const docs = await loader.load();

    const extractedText = docs
      .map((doc) => doc.pageContent)
      .join("\n\n")
      .trim();

    if (!extractedText || extractedText.length === 0) {
      throw new Error("No text content found in file");
    }

    return extractedText;
  } catch (error) {
    throw new Error(`Text extraction failed: ${error.message}`);
  }
};

export const cleanupFile = async (filePath) => {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    console.error(`File cleanup failed: ${error.message}`);
  }
};

export const getSupportedExtensions = () => {
  return Object.keys(LOADER_MAP);
};
