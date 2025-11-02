import OpenAI from "openai";

let openai = null;

const getOpenAI = () => {
  if (!openai) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openai;
};

/**
 * Gets AI response using OpenAI API
 * @param {string} userMessage - The user's message
 * @param {string|null} contextData - Optional context data from Google Docs
 * @returns {Promise<string>} AI response text
 */
export async function getAIResponse(userMessage, contextData) {
  try {
    const openaiClient = getOpenAI();

    const systemPrompt = contextData
      ? `You are a helpful assistant. Use the following context data to answer the user's question. If the question cannot be answered from the context data, say "I don't have enough information about this in my knowledge base."

Context Data:
${contextData}

Please answer based on this context data.`
      : "I don't have any knowledge base data available. Please let the user know that you don't have information about their query.";

    const response = await openaiClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("Error getting AI response:", error);
    return "I'm sorry, I'm having trouble processing your request right now.";
  }
}
