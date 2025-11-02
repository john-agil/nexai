import mongoose from "mongoose";

const packageSchema = new mongoose.Schema(
  {
    title: { type: String },
    packageType: {
      type: String,

      enum: ["Free", "Basic", "Standard", "Premium", "Business"],
    },
    packageDuration: {
      type: String,

      enum: ["Monthly", "Yearly", "Life-Time"],
    },
    packageCurrency: {
      type: String,
    },
    price: { type: Number, min: 0 },

    // AI Feature Limits
    textToImageLimit: { type: Number, default: 0, min: 0 },
    imageLimit: { type: Number, default: 0, min: 0 },
    imageCaptionLimit: { type: Number, default: 0, min: 0 },
    aiChatLimit: { type: Number, default: 0, min: 0 },
    imageToAudioLimit: { type: Number, default: 0, min: 0 },
    scratchToCodeLimit: { type: Number, default: 0, min: 0 },
    grammarCheckingLimit: { type: Number, default: 0, min: 0 },
    textToParaphraserLimit: { type: Number, default: 0, min: 0 },
    aiChatAssistantLimit: { type: Number, default: 0, min: 0 },
    aiTemplateLimit: { type: Number, default: 0, min: 0 },
    ttsAudioLimit: { type: Number, default: 0, min: 0 },
    videoToTextLimit: { type: Number, default: 0, min: 0 },
    aiVisionLimit: { type: Number, default: 0, min: 0 },
    webScriptingLimit: { type: Number, default: 0, min: 0 },
    aiRewriterLimit: { type: Number, default: 0, min: 0 },
    speechToTextLimit: { type: Number, default: 0, min: 0 },
    aiVoiceoverLimit: { type: Number, default: 0, min: 0 },
    aiCodeGenerateLimit: { type: Number, default: 0, min: 0 },
    aiMcpSmartMailerLimit: { type: Number, default: 0, min: 0 },
    personalDataAnalyzeLimit: { type: Number, default: 0, min: 0 },

    selectedVIP: [
      {
        value: { type: String },
        assistantIcon: { type: String },
        assistantName: { type: String },
        assistantCategory: { type: String },
      },
    ],
    selectedPremium: [
      {
        value: { type: String },
        assistantIcon: { type: String },
        assistantName: { type: String },
        assistantCategory: { type: String },
      },
    ],

    // Status and metadata
    active: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    createDate: { type: Date, default: Date.now },
    updateDate: { type: Date, default: Date.now },
  },
  {
    versionKey: false,
    timestamps: true,
  }
);

// Indexes for better performance
packageSchema.index({ packageType: 1, active: 1 });
packageSchema.index({ createDate: -1 });
packageSchema.index({ isDeleted: 1 });

const PackageModel = mongoose.model("Package", packageSchema);
export default PackageModel;
