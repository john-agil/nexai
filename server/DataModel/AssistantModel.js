import mongoose from "mongoose";

const AiAssistantSchema = mongoose.Schema(
  {
    assistantIcon: { type: String },
    assistantName: { type: String },
    matchId: { type: String },
    title: { type: String },
    packageType: { type: String },
    category: { type: String },
    promptDescription: { type: String },
    brandIcon: { type: String },
    position: { type: Number },
    selectedModel: { type: String, default: "gpt-4-0125-preview" },
    token: { type: Number, default: 500 },
    randomness: { type: Number, default: 0.5 },
    frequencyPenalty: { type: Number, default: 0.8 },
    presencePenalty: { type: Number, default: 0.7 },
    last_chat: [
      {
        role: {
          type: String,
          enum: ["user", "assistant"], 
          required: true,
        },
        content: { type: String, required: true },
        sendTime: { type: Date, default: Date.now },
        email: { type: String },
      },
    ],
    active: { type: String, default: false },
    favorite: { type: String, default: "dislike" },
    createDate: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

// Default welcome message
AiAssistantSchema.pre("save", function (next) {
  if (!this.last_chat || this.last_chat.length === 0) {
    this.last_chat.push({
      role: "assistant",
      content: "Hello, welcome to Smart AI!",
      sendTime: new Date(),
    });
  }
  next();
});

const AiAssistantModel = mongoose.model("AiAssistant", AiAssistantSchema);
export default AiAssistantModel;
