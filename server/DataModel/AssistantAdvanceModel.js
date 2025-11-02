import mongoose from "mongoose";

const AiAssistAdvanceSetting = mongoose.Schema(
  {
    userEmail: { type: String },
    selectedId: { type: String, default: 0 },
    promptText: { type: String },
    selectedModel: { type: String, default: "gpt-4-0125-preview" },
    token: { type: Number, default: 500 },
    randomness: { type: Number, default: 0.5 },
    frequencyPenalty: { type: Number, default: 0.8 },
    presencePenalty: { type: Number, default: 0.7 },
  },
  { versionKey: false }
);

const AiAssistAdvanceSettingModel = mongoose.model(
  "AiAssistAdvanceSetting",
  AiAssistAdvanceSetting
);
export default AiAssistAdvanceSettingModel;
