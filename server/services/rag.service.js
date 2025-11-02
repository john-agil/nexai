import VectorDataModel from "../DataModel/TrainingData.model.js";
import { VectorService } from "./vector.service.js";
import { ChatOpenAI } from "@langchain/openai";
import { cacheService } from "./cache.service.js";
import { getOpenAIKey } from "../config/langchain.config.js";

let llmInstance = null;
let currentApiKey = null;

const getLLM = async () => {
  const apiKey = await getOpenAIKey();

  if (!llmInstance || currentApiKey !== apiKey) {
    currentApiKey = apiKey;
    llmInstance = new ChatOpenAI({
      apiKey: apiKey,
      modelName: "gpt-4o-mini",
      temperature: 0.7,
      maxTokens: 800,
      streaming: true,
    });
  }

  return llmInstance;
};

export class RAGService {
  static async query(userQuery, topK = 3) {
    const startTime = Date.now();

    try {
      const cachedResult = cacheService.getQueryResult(userQuery);
      if (cachedResult) {
        return cachedResult;
      }

      let trainingData = cacheService.getTrainingData();

      if (!trainingData) {
        trainingData = await VectorDataModel.find(
          { TrainingDataStatus: true },
          { vectorData: 1, DataSetTitle: 1, _id: 1 }
        ).lean();

        if (trainingData?.length > 0) {
          cacheService.setTrainingData(trainingData);
        }
      }

      if (!trainingData || trainingData.length === 0) {
        return {
          answer:
            "I apologize, but I couldn't find any information on this topic at the moment. Please feel free to ask about something else, or try rephrasing your question.",
          sources: [],
          relevanceScore: 0,
        };
      }

      const results = await VectorService.searchSimilarVectors(
        userQuery,
        trainingData,
        topK
      );

      if (results.length === 0) {
        return {
          answer:
            "I'm sorry, but I couldn't find any relevant information matching your query. Could you please try asking in a different way or provide more details?",
          sources: [],
          relevanceScore: 0,
        };
      }

      const context = results
        .map((r, i) => `[${i + 1}] ${r.content}`)
        .join("\n\n");

      const avgScore =
        results.reduce((sum, r) => sum + r.similarity, 0) / results.length;

      const llm = await getLLM();
      const response = await llm.invoke([
        {
          role: "system",
          content: `You are a helpful and polite AI assistant. Answer based ONLY on the provided context. Be concise, accurate, and courteous in your responses. If the context doesn't contain enough information to answer fully, politely acknowledge this.

Context:
${context}`,
        },
        { role: "user", content: userQuery },
      ]);

      const result = {
        answer: response.content,
        sources: [...new Set(results.map((r) => r.metadata.source))],
        relevanceScore: avgScore,
      };

      // Cache the result
      cacheService.setQueryResult(userQuery, result);

      const duration = Date.now() - startTime;

      return result;
    } catch (error) {
      console.error("RAG query error:", error);
      throw new Error(`RAG query failed: ${error.message}`);
    }
  }

  // ✅ NEW METHOD - For Socket.IO Streaming
  static async streamQuery(userQuery, onChunk, onComplete, onError, topK = 3) {
    const startTime = Date.now();

    try {
      // 1. Check cache (streaming doesn't use cache for response, but uses for data)
      const cachedResult = cacheService.getQueryResult(userQuery);
      if (cachedResult) {
        // Stream cached result character by character
        const text = cachedResult.answer;
        for (let i = 0; i < text.length; i++) {
          onChunk(text[i]);
          await new Promise((resolve) => setTimeout(resolve, 15));
        }

        onComplete(
          cachedResult.sources.map((source) => ({
            pageContent: source,
            metadata: { source },
          }))
        );

        return;
      }

      // 2. Fetch training data with cache
      let trainingData = cacheService.getTrainingData();

      if (!trainingData) {
        trainingData = await VectorDataModel.find(
          { TrainingDataStatus: true },
          { vectorData: 1, DataSetTitle: 1, _id: 1 }
        ).lean();

        if (trainingData?.length > 0) {
          cacheService.setTrainingData(trainingData);
        }
      }

      if (!trainingData || trainingData.length === 0) {
        const fallback =
          "I apologize, but I couldn't find any information on this topic at the moment. Please feel free to ask about something else, or try rephrasing your question.";

        for (let i = 0; i < fallback.length; i++) {
          onChunk(fallback[i]);
          await new Promise((resolve) => setTimeout(resolve, 15));
        }

        onComplete([]);
        return;
      }

      // 3. Vector similarity search
      const results = await VectorService.searchSimilarVectors(
        userQuery,
        trainingData,
        topK
      );

      if (results.length === 0) {
        const fallback =
          "I'm sorry, but I couldn't find any relevant information matching your query. Could you please try asking in a different way or provide more details?";

        for (let i = 0; i < fallback.length; i++) {
          onChunk(fallback[i]);
          await new Promise((resolve) => setTimeout(resolve, 15));
        }

        onComplete([]);
        return;
      }

      // 4. Build context
      const context = results
        .map((r, i) => `[${i + 1}] ${r.content}`)
        .join("\n\n");

      const avgScore =
        results.reduce((sum, r) => sum + r.similarity, 0) / results.length;

      const llm = await getLLM();
      const stream = await llm.stream([
        {
          role: "system",
          content: `You are a helpful and polite AI assistant. Answer based ONLY on the provided context. Be concise, accurate, and courteous in your responses. If the context doesn't contain enough information to answer fully, politely acknowledge this.
Context:
${context}`,
        },
        { role: "user", content: userQuery },
      ]);

      let fullResponse = "";

      for await (const chunk of stream) {
        if (chunk.content) {
          fullResponse += chunk.content;
          onChunk(chunk.content);
        }
      }

      const sourceDocs = results.map((r) => ({
        pageContent: r.content,
        metadata: {
          source: r.metadata.source,
          similarity: r.similarity,
          title: r.metadata.title,
        },
      }));

      const result = {
        answer: fullResponse,
        sources: [...new Set(results.map((r) => r.metadata.source))],
        relevanceScore: avgScore,
      };
      cacheService.setQueryResult(userQuery, result);

      const duration = Date.now() - startTime;

      onComplete(sourceDocs);
    } catch (error) {
      console.error("RAG streaming error:", error);
      onError(error);
    }
  }
}
