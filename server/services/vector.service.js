import {
  embeddingsConfig,
  textSplitterConfig,
} from "../config/langchain.config.js";
import { cacheService } from "./cache.service.js";

export class VectorService {
  static async createVectorEmbeddings(text, metadata = {}) {
    try {
      const embedder = await embeddingsConfig();
      const docs = await textSplitterConfig.createDocuments([text]);

      const vectorData = await Promise.all(
        docs.map(async (doc, index) => {
          let embedding = cacheService.getEmbedding(doc.pageContent);

          if (!embedding) {
            embedding = await embedder.embedQuery(doc.pageContent);
            cacheService.setEmbedding(doc.pageContent, embedding);
          }

          return {
            content: doc.pageContent,
            embedding,
            metadata: {
              ...metadata,
              chunkIndex: index,
              chunkSize: doc.pageContent.length,
            },
          };
        })
      );

      return vectorData;
    } catch (error) {
      throw new Error(`Vector embedding failed: ${error.message}`);
    }
  }

  static async searchSimilarVectors(queryText, announcements, topK = 5) {
    try {
      const embedder = await embeddingsConfig();

      // Check cache for query embedding
      let queryEmbedding = cacheService.getEmbedding(queryText);

      if (!queryEmbedding) {
        queryEmbedding = await embedder.embedQuery(queryText);
        cacheService.setEmbedding(queryText, queryEmbedding);
      }

      const similarities = [];

      for (const announcement of announcements) {
        for (const vector of announcement.vectorData) {
          const similarity = this.cosineSimilarity(
            queryEmbedding,
            vector.embedding
          );

          similarities.push({
            announcementId: announcement._id,
            content: vector.content,
            similarity,
            metadata: vector.metadata,
          });
        }
      }

      return similarities
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, topK);
    } catch (error) {
      throw new Error(`Vector search failed: ${error.message}`);
    }
  }

  static cosineSimilarity(vecA, vecB) {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }
}
