import NodeCache from "node-cache";
import crypto from "crypto";

class CacheService {
  constructor() {

    this.apiKeyCache = new NodeCache({
      stdTTL: 3600,
      checkperiod: 600,
    });
    this.trainingDataCache = new NodeCache({
      stdTTL: 48 * 60 * 60, 
      checkperiod: 60 * 60, 
    });

    this.embeddingCache = new NodeCache({
      stdTTL: 3600,
      checkperiod: 600,
      maxKeys: 2000,
    });

    this.queryCache = new NodeCache({
      stdTTL: 1800,
      checkperiod: 300,
      maxKeys: 1000,
    });

    this.stats = {
      hits: 0,
      misses: 0,
      apiKeyHits: 0,
      trainingDataHits: 0,
      embeddingHits: 0,
      queryHits: 0,
    };
  }

  // ===== Helper Methods =====
  hashText(text) {
    return crypto
      .createHash("md5")
      .update(text.toLowerCase().trim())
      .digest("hex");
  }

  // ===== API Key Cache =====
  getApiKey() {
    const key = this.apiKeyCache.get("openai_api_key");
    if (key) {
      this.stats.hits++;
      this.stats.apiKeyHits++;
    } else {
      this.stats.misses++;
    }
    return key;
  }

  setApiKey(apiKey) {

    return this.apiKeyCache.set("openai_api_key", apiKey);
  }

  invalidateApiKey() {
 
    return this.apiKeyCache.del("openai_api_key");
  }

  // ===== Training Data Cache =====
  getTrainingData() {
    const data = this.trainingDataCache.get("active_training_data");
    if (data) {
      this.stats.hits++;
      this.stats.trainingDataHits++;

    } else {
      this.stats.misses++;

    }
    return data;
  }

  setTrainingData(trainingData) {
    return this.trainingDataCache.set("active_training_data", trainingData);
  }

  invalidateTrainingData() {
    this.embeddingCache.flushAll();
    this.queryCache.flushAll();
    return this.trainingDataCache.del("active_training_data");
  }

  // ===== Embedding Cache =====
  getEmbedding(text) {
    const hash = this.hashText(text);
    const data = this.embeddingCache.get(hash);
    if (data) {
      this.stats.hits++;
      this.stats.embeddingHits++;
    } else {
      this.stats.misses++;
    }
    return data;
  }

  setEmbedding(text, embedding) {
    const hash = this.hashText(text);
    return this.embeddingCache.set(hash, embedding);
  }

  // ===== Query Result Cache =====
  getQueryResult(query) {
    const hash = this.hashText(query);
    const data = this.queryCache.get(hash);
    if (data) {
      this.stats.hits++;
      this.stats.queryHits++;
      console.log("✅ Query result from cache");
    } else {
      this.stats.misses++;
    }
    return data;
  }

  setQueryResult(query, result) {
    const hash = this.hashText(query);
    return this.queryCache.set(hash, result);
  }

  // ===== Stats & Monitoring =====
  getStats() {
    const total = this.stats.hits + this.stats.misses;
    return {
      ...this.stats,
      hitRate:
        total > 0 ? ((this.stats.hits / total) * 100).toFixed(2) + "%" : "0%",
      cacheSize: {
        apiKey: this.apiKeyCache.keys().length,
        trainingData: this.trainingDataCache.keys().length,
        embeddings: this.embeddingCache.keys().length,
        queries: this.queryCache.keys().length,
      },
    };
  }

  flushAll() {
    this.apiKeyCache.flushAll();
    this.trainingDataCache.flushAll();
    this.embeddingCache.flushAll();
    this.queryCache.flushAll();
    console.log("🧹 All caches cleared");
  }
}

export const cacheService = new CacheService();