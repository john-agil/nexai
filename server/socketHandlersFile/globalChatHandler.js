import crypto from "crypto";
import globalWidgetSchema from "../DataModel/globalWidgetModel.js";
import pluginDownloadDataModel from "../DataModel/pluginDownloadAgent.js";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";
import OpenAI from "openai";


const WIDGET_SECRET = process.env.WIDGET_SECRET || "default_secret";
const hashDomain = (domain) => {
  return crypto.createHmac("sha256", WIDGET_SECRET).update(domain).digest("hex");
};

async function getOpenAIKey() {
  try {
    const settings = await openAiApiModel.findOne();
    if (
      settings &&
      typeof settings.openai === "object" &&
      settings.openai.key
    ) {
      return settings.openai.key;
    }
    if (typeof settings.openai === "string") {
      return settings.openai;
    }
    return null;
  } catch (error) {
    console.error("Error fetching OpenAI API key:", error);
    return null;
  }
}

class GlobalChatHandler {
  constructor(io) {
    this.io = io;
  }

  registerHandlers(socket) {
    socket.on("join-global-chat-room", ({ domain }) => {
      if (!domain) return;
      const room = `global-chat-${domain}`;
      socket.join(room);
      socket.emit("global-chat-connection-status", {
        status: "connected",
        domain,
        message: `Joined ${room}`,
      });
    });

    socket.on("user-global-chat-message", async ({ domain, text }) => {
      if (!domain || !text) return;

      const chatRoom = `global-chat-${domain}`;
      const timestamp = new Date();
      const hashed = hashDomain(domain);

      const isAllowed = await pluginDownloadDataModel.findOne({
        agentTrainedData: {
          $elemMatch: { hasDomain: hashed }
        }
      });

      if (!isAllowed) {
        return this.io.to(chatRoom).emit("receive-global-chat-message", {
          domain,
          sender: "bot",
          text: "You are unauthorized.",
          timestamp,
        });
      }

      // ✅ Save and emit user message
      await this.saveMessage(domain, "user", text, timestamp);
      this.io.to(chatRoom).emit("receive-global-chat-message", {
        domain,
        sender: "user",
        text,
        timestamp,
      });

      const reply = await this.getAIReply(domain, text);
      const replyTime = new Date();

      await this.saveMessage(domain, "bot", reply, replyTime);
      this.io.to(chatRoom).emit("receive-global-chat-message", {
        domain,
        sender: "bot",
        text: reply,
        timestamp: replyTime,
      });
    });

    socket.on("disconnect", () => {
    });
  }

  async saveMessage(domain, sender, text, timestamp) {
    const message = { sender, text, timestamp };

    let chat = await globalWidgetSchema.findOne({ domain });
    if (!chat) {
      chat = new globalWidgetSchema({ domain, messages: [message] });
    } else {
      chat.messages.push(message);
    }

    await chat.save();
  }

  async fetchMcpContext() {
    try {
 
      const docId = "1Z3T0Pm-BdpMAmt5NcHyy6xkkNz5GTIimGwnPR1txuAw"; 
      const uri = new URL(`googledoc://${docId}`);
   
    } catch (err) {
      console.error("MCP fetch error:", err.message);
      return "";
    }
  }

  async getAIReply(domain, userText) {
    const apiKey = await getOpenAIKey();
    if (!apiKey) return "AI unavailable.";

    const context = await this.fetchMcpContext(domain); 

    try {
      const openai = new OpenAI({ apiKey });
      const res = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: `You are a helpful AI assistant for the website ${domain}. Use the following context if helpful:\n\n${context}`
          },
          { role: "user", content: userText },
        ],
        max_tokens: 500,
        temperature: 0.7,
      });

      return res.choices[0]?.message?.content || "No response.";
    } catch (err) {
      console.error("OpenAI Error:", err.message);
      return "Sorry, I'm having trouble responding.";
    }
  }
}

export default GlobalChatHandler;
