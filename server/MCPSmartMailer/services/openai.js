// services/openai.js - Updated OpenAI Service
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
 * Gets AI response for email generation
 * @param {string} userMessage - The user's message/topic
 * @param {string|null} contextData - Optional context data
 * @returns {Promise<string>} AI generated email content
 */
export async function getAIResponse(userMessage, contextData) {
  try {
    const openaiClient = getOpenAI();

    // Updated system prompt for personalized email generation
    const systemPrompt = `You are an expert email writer. Generate professional, engaging emails based on the given topic and recipient information.

Instructions:
- Create a complete HTML email with proper structure
- Use {{name}} placeholder for recipient name personalization
- Use {{designation}} placeholder for recipient designation/position
- Make the email professional but friendly and personalized
- Address the recipient appropriately based on their designation
- Include a clear subject and well-formatted body
- Keep it concise but informative and relevant to their position
- Add appropriate greeting and closing
- Make the content relevant to their designation when possible

${contextData ? `Context Data: ${contextData}` : ''}

Generate a complete personalized email based on the topic and recipient information provided.`;

    const response = await openaiClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      max_tokens: 1000,
      temperature: 0.7,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("Error getting AI response:", error);
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #333;">Dear {{name}},</h2>
        <p style="color: #666; line-height: 1.6;">I hope this email finds you well in your role as {{designation}}.</p>
        <p style="color: #666; line-height: 1.6;">Regarding: ${userMessage}</p>
        <p style="color: #666; line-height: 1.6;">I would appreciate your time and consideration on this matter.</p>
        <p style="color: #666; line-height: 1.6;">Thank you for your attention.</p>
        <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee;">
          <p style="color: #666; margin: 0;">Best regards,<br><strong>Your Team</strong></p>
        </div>
      </div>
    `;
  }
}
