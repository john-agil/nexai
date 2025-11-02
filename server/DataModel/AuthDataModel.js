import mongoose from "mongoose";

const authData = mongoose.Schema(
  {
    name: {
      type: String,
    },
    userName: {
      type: String,
    },
    email: {
      type: String,
      unique: true,
      require: true,
    },
    image: {
      type: String,
      default: "/AllFile/authFile/userIcon.svg",
    },
    auth: {
      type: String,
      default: "user",
    },
    plan: {
      type: String,
      default: "Free",
    },
    packageTime: {
      type: String,
      default: "Monthly",
    },
    apiUseTextToImage: { type: Number, default: 0 },
    apiUseImagination: { type: Number, default: 0 },
    apiUseImageCaption: { type: Number, default: 0 },
    apiUseFreeLimit: { type: Number, default: 0 },
    apiUseChatImageLimit: { type: Number, default: 0 },
    apiUseImageAudioLimit: { type: Number, default: 0 },
    apiUseScratchToCodeLimit: { type: Number, default: 0 },
    apiUseGrammarChekiangLimit: { type: Number, default: 0 },
    apiUseTextToParaphraserLimit: { type: Number, default: 0 },
    apiUseAiChatAssistantLimit: { type: Number, default: 0 },
    apiUseAiTemplateLimit: { type: Number, default: 0 },
    apiUseEditAudioLimit: { type: Number, default: 0 },
    apiUseVideoToTextLimit: { type: Number, default: 0 },
    apiUseAiVisionLimit: { type: Number, default: 0 },
    apiUseWebScriptingLimit: { type: Number, default: 0 },
    apiUseYouTubeAnalyserLimit: { type: Number, default: 0 },
    apiUseAiRewriterLimit: { type: Number, default: 0 },
    apiUseSpeechToTextLimit: { type: Number, default: 0 },
    apiUseAiVoiceoverLimit: { type: Number, default: 0 },
    apiUseAiCodeGenerateLimit: { type: Number, default: 0 },
    apiUseAiMcpSmartMailerLimit: { type: Number, default: 0 },
    apiUsePersonalDataAnalyzeLimit: { type: Number, default: 0 },
    selectedVIPAssistant: [
      {
        value: { type: String, default: "nin" },
        assistantIcon: { type: String, default: "nin" },
        assistantName: { type: String, default: "nin" },
        assistantCategory: { type: String },
      },
    ],
    selectedPremiumAssistant: [
      {
        value: { type: String, default: "nin" },
        assistantIcon: { type: String, default: "nin" },
        assistantName: { type: String, default: "nin" },
        assistantCategory: { type: String },
      },
    ],
    password: {
      type: String,
    },
    refId: {
      type: String,
    },
    Date: {
      type: Date,
      default: Date.now(),
    },
  },
  { versionKey: false }
);

const userModel = mongoose.model("author", authData);
export default userModel;
