import mongoose from "mongoose";

const aiSettingsSchema = new mongoose.Schema(
  {
    openai: {
      key: { type: String },
      active: { type: Boolean, default: false },
    },
    gemini: {
      key: { type: String },
      active: { type: Boolean, default: false },
    },
    deepseek: {
      key: { type: String },
      active: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export default mongoose.model("openAISettingData", aiSettingsSchema);
