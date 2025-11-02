
import mongoose from "mongoose";

const ChatbotThemeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, 
    },
    domainOption: String,
    headerColor: String,
    headerText: String,
    footerColor: String,
    footerTextColor: String,
    bodyColor: String,
    poweredByText: String,
    userMessageBg: String,
    botMessageBg: String,
    userMessageText: String,
    botMessageText: String,
    inputBgColor: String,
    chatLauncherIconBg: String,
    logoUrl: String,
    chatLauncherIcon: String,
  },
  { timestamps: true }
);


const WidgetChatbotTheme = mongoose.model("ChatbotTheme", ChatbotThemeSchema);

export default WidgetChatbotTheme 