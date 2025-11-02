import OpenAI from "openai";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import articleGenerateModel from "../DataModel/ArticleGenerateModel.js";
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

export const aiReWriter = async (req, res) => {
  const apiKey = await getOpenAIKey();
  const openai = new OpenAI({
    apiKey: apiKey,
  });
  const { description, writingStyle, language } = req.body;
  const email = req.headers.email;

  if (!description || description.trim() === "") {
    return res.status(404).json({ success: false, error: "Prompt problem" });
  }
  if (!writingStyle || !language) {
    return res
      .status(400)
      .json({ success: false, error: "Tone and language must be specified" });
  }

  try {
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    const userPackage = await packageModel.aggregate([
      {
        $match: {
          packageType: user.plan,
          packageDuration: user.packageTime,
        },
      },
    ]);

    if (!userPackage || userPackage.length === 0) {
      return res
        .status(500)
        .json({ error: "User package information not found" });
    }

    const selectedPackage = userPackage[0];
    if (user.apiUseAiRewriterLimit >= selectedPackage.aiRewriterLimit) {
      return res
        .status(402)
        .json({ error: "Access limit exceeded for article generation" });
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4",
      messages: [
        {
          role: "system",
          content:
            "You are a professional article rewriter specialized in creating SEO-friendly, unique content.",
        },
        {
          role: "user",
          content: `
Rewrite the following text according to these instructions:
- Use a ${writingStyle} tone.
- Write the entire output in ${language}.
- Ensure the content is plagiarism-free and optimized for SEO.
- Maintain the original meaning but make it more engaging and clear.

Text to rewrite:
${description}
      `,
        },
      ],
      max_tokens: 4000,
      temperature: 0.7,
      frequency_penalty: 0,
      presence_penalty: 0,
    });

    const generatedText = response.choices[0].message.content.trim();
    const totalTokens = response.usage ? response.usage.total_tokens : 0;

    const timestamp = new Date().toISOString();

    await articleGenerateModel.create({
      text: generatedText,
      timestamp: timestamp,
      email: email,
    });

    await userModel.findOneAndUpdate(
      { email },
      { $inc: { apiUseAiRewriterLimit: totalTokens } }
    );

    res.status(200).json({ data: generatedText });
  } catch (error) {
    if (error.response) {
      console.log(error.response.status);
      console.log(error.response.data);
    } else {
      console.log(error.message);
    }
    res
      .status(400)
      .json({ success: false, error: "The text could not be generated" });
  }
};

export const aiRewriterData = async (req, res) => {
  try {
    const email = req.headers["email"];
    const aggregationResult = await articleGenerateModel.aggregate([
      { $match: { email: email } },
      {
        $addFields: {
          timestamp: { $toDate: "$timestamp" },
        },
      },
      { $sort: { timestamp: -1 } },
      {
        $facet: {
          data: [{ $skip: 0 }, { $limit: 100 }],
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

export default { aiReWriter, aiRewriterData };
