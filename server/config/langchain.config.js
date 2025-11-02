import { OpenAIEmbeddings } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";

let embeddingsInstance = null;

export const getOpenAIKey = async () => {
  let apiKey = null;

  try {
    const settings = await openAiApiModel.findOne();

    if (settings?.openai?.key) {
      apiKey = settings.openai.key;
    } else if (typeof settings?.openai === "string") {
      apiKey = settings.openai;
    }

    if (!apiKey) {
      apiKey = process.env.OPENAI_API_KEY;
    }
  } catch (error) {
    console.error("❌ Error fetching API key from DB:", error);

    apiKey = process.env.OPENAI_API_KEY;
  }

  if (!apiKey) {
    throw new Error("❌ OpenAI API Key not found in DB or ENV!");
  }

  return apiKey;
};

export const embeddingsConfig = async () => {
  if (!embeddingsInstance) {
    const apiKey = await getOpenAIKey();
    embeddingsInstance = new OpenAIEmbeddings({
      openAIApiKey: apiKey,
      modelName: "text-embedding-ada-002",
    });
  }
  return embeddingsInstance;
};

export const invalidateEmbeddings = () => {
  embeddingsInstance = null;
};

export const textSplitterConfig = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
  separators: ["\n\n", "\n", " ", ""],
});
