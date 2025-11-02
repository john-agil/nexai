import codeModel from "../DataModel/CodeModelChat.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import OpenAI from "openai";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";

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


export const AICodeGenerate = async (req, res) => {
  const prompt = req.body.inputMessage;
  const email = req.headers.email;
  if (!prompt) {
    return res
      .status(400)
      .json({ success: false, error: "Prompt is required" });
  }

  const apiKey = await getOpenAIKey();
  const openai = new OpenAI({ apiKey });

  try {
    // 🔐 User & Package Validation
    const user = await userModel.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const userPackage = await packageModel.aggregate([
      {
        $match: {
          packageType: user.plan,
          packageDuration: user.packageTime,
        },
      },
    ]);

    if (!userPackage || userPackage.length === 0) {
      return res.status(500).json({ error: "User package info not found" });
    }

    const selectedPackage = userPackage[0];
    if (user.apiUseAiCodeGenerateLimit <= selectedPackage.aiCodeGenerateLimit) {
      return res
        .status(402)
        .json({ error: "AI code generation limit exceeded" });
    }

    // 🤖 GPT Response
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are a helpful assistant who only returns clean, decorated code snippets in markdown.`,
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 3000,
      temperature: 0.7,
      frequency_penalty: 0.4,
      presence_penalty: 0.3,
    });

    const gptReply = String(response.choices[0].message.content);
    const totalTokens = response.usage?.total_tokens || 0;

    // 📥 Prepare messages
    const userMessage = {
      sender: "user",
      message: prompt,
      timestamp: new Date(),
    };

    const gptMessage = {
      sender: "bot",
      message: gptReply,
      timestamp: new Date(),
    };

    await codeModel.findOneAndUpdate(
      { email },
      { $push: { messages: { $each: [userMessage, gptMessage] } } },
      { upsert: true, new: true }
    );

    // 🔢 Update token usage
    await userModel.findOneAndUpdate(
      { email },
      { $inc: { apiUseAiCodeGenerateLimit: totalTokens } }
    );

    // ✅ Send Response
    res.status(200).json({
      success: true,
      result: gptReply,
      tokensUsed: totalTokens,
    });
  } catch (err) {
    console.error("AI Chat Error:", err.response?.data || err.message);
    res.status(500).json({
      success: false,
      error: "Failed to generate AI response",
    });
  }
};

export const AiCodeList = async (req, res) => {
  try {
    const email = req.headers["email"];
    const aggregationResult = await codeModel.aggregate([
      { $match: { email: email } },
      {
        $addFields: {
          timestamp: { $toDate: "$timestamp" },
        },
      },
      { $sort: { timestamp: -1 } },
      {
        $facet: {
          data: [],
          total: [{ $count: "total" }],
        },
      },
    ]);

    const data = aggregationResult[0]?.data || [];
    const totalCount = aggregationResult[0]?.total?.[0]?.total || 0;

    res.status(200).json({
      status: "success",
      data: { data, totalCount },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ status: "failed", error: error.message, data: null });
  }
};



export default { AICodeGenerate, AiCodeList };
