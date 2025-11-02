import { extractTextFromFile, cleanupFile } from "../Utility/fileExtractor.util.js";
import { VectorService } from "./vector.service.js";

export class FileService {
  static async processFile(file) {
    try {
      const extractedText = await extractTextFromFile(file.path);

      if (!extractedText || extractedText.length === 0) {
        throw new Error("No text content found in file");
      }

      const metadata = {
        source: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      };

      const vectorData = await VectorService.createVectorEmbeddings(
        extractedText,
        metadata
      );

      return {
        vectorData,
        fileMetadata: {
          originalName: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          path: file.path,
        },
      };
    } catch (error) {
      await cleanupFile(file.path);
      throw error;
    }
  }
}