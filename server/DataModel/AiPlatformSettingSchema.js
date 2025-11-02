import mongoose from "mongoose";

const aiPlatformSettingSchema = new mongoose.Schema({
  openai: {
    apiKey: { type: String, required: false },
    active: { type: Boolean, default: false },
  },
  deepseek: {
    apiKey: { type: String, required: false },
    active: { type: Boolean, default: false },
  },
  llama: {
    apiKey: { type: String, required: false },
    active: { type: Boolean, default: false },
  },
});

export default mongoose.model('AiPlatformSetting', aiPlatformSettingSchema);