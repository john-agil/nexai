
import OpenAI from 'openai';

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
 * @param {string} recentMessages - Recent conversation history
 * @returns {Promise<string>} AI response text
 */
export async function getAIResponse(userMessage, contextData, recentMessages = '') {
  try {
    const openaiClient = getOpenAI();
    
    const systemPrompt = contextData 
      ? `You are a helpful assistant. Use the following context data to answer the user's question. If the question cannot be answered from the context data, say "I don't have enough information about this in my knowledge base."

Context Data:
${contextData}

${recentMessages ? `Recent conversation history:\n${recentMessages}\n` : ''}

Please answer based on this context data.`
      : "I don't have any knowledge base data available. Please let the user know that you don't have information about their query.";

    const response = await openaiClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
      max_tokens: 500,
      temperature: 0.7,
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error('Error getting AI response:', error);
    return "I'm sorry, I'm having trouble processing your request right now.";
  }
}

/**
 * Validate and sanitize analysis result to ensure proper format
 * @param {Object} result - Raw AI analysis result
 * @param {number} totalMessages - Total number of messages
 * @returns {Object} Validated and formatted result
 */
function validateAndFormatResult(result, totalMessages) {
  const defaultResult = [];
  
  try {
    // Ensure result is an array
    if (!Array.isArray(result)) {
      console.warn('AI returned non-array result, using default');
      return defaultResult;
    }

    // Validate and format each item
    const validatedResult = result
      .filter(item => item && typeof item === 'object')
      .map(item => {
        // Ensure required fields exist and are properly typed
        const message = typeof item.message === 'string' ? item.message.trim() : 'Unknown Message';
        const count = typeof item.count === 'number' && item.count > 0 ? item.count : 1;
        const category = typeof item.category === 'string' ? item.category.trim() : 'General';
        
        // Calculate percentage with validation
        let percentage = typeof item.percentage === 'number' ? item.percentage : 0;
        
        // Recalculate percentage if it seems wrong
        if (percentage <= 0 || percentage > 100) {
          percentage = totalMessages > 0 ? Math.round((count / totalMessages) * 100 * 100) / 100 : 0;
        }
        
        // Ensure percentage doesn't exceed 100%
        percentage = Math.min(percentage, 100);
        
        return {
          message: message.length > 100 ? message.substring(0, 100) + '...' : message,
          count: Math.max(1, Math.min(count, totalMessages)), // Ensure count is between 1 and totalMessages
          percentage: percentage,
          category: category.length > 50 ? category.substring(0, 50) : category
        };
      })
      .filter(item => item.message && item.message !== 'Unknown Message')
      .slice(0, 10); // Limit to top 10 results

    // Sort by count descending
    validatedResult.sort((a, b) => b.count - a.count);

    // Ensure percentages add up correctly (adjust if needed)
    const totalPercentage = validatedResult.reduce((sum, item) => sum + item.percentage, 0);
    if (totalPercentage > 100) {
      const adjustmentFactor = 100 / totalPercentage;
      validatedResult.forEach(item => {
        item.percentage = Math.round(item.percentage * adjustmentFactor * 100) / 100;
      });
    }

    return validatedResult.length > 0 ? validatedResult : defaultResult;
    
  } catch (error) {
    console.error('Error validating result:', error);
    return defaultResult;
  }
}

/**
 * Analyze conversation patterns with enhanced error handling and formatting
 * @param {string} prompt - Analysis prompt with messages
 * @returns {Promise<string>} Formatted JSON string
 */
export async function analyzeConversationPatterns(prompt) {
  try {
    const openaiClient = getOpenAI();
    
    // Extract messages from prompt to count them
    const messageLines = prompt.split('\n').filter(line => line.match(/^\d+\./));
    const totalMessages = messageLines.length;
    
    if (totalMessages === 0) {
      return JSON.stringify([]);
    }

    // Enhanced system prompt with strict formatting requirements
    const systemPrompt = `You are a data analyst. Analyze the user messages and group similar ones together.

CRITICAL REQUIREMENTS:
1. Return ONLY a valid JSON array - no additional text or explanations
2. Each object must have exactly these fields: message, count, percentage, category
3. Count must be a positive integer
4. Percentage must be a number between 0.1 and 100
5. Message and category must be non-empty strings
6. Maximum 10 groups
7. Sort by count (highest first)

Example format:
[
  {
    "message": "How to reset password?",
    "count": 15,
    "percentage": 25.5,
    "category": "Account Issues"
  }
]

Total messages to analyze: ${totalMessages}`;

    const response = await openaiClient.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt }
      ],
      max_tokens: 1500,
      temperature: 0.1, // Lower temperature for more consistent formatting
      response_format: { type: "json_object" }
    });

    let aiResult;
    try {
      // Try to parse the AI response
      const responseContent = response.choices[0].message.content.trim();
      
      // Handle case where AI wraps the array in an object
      const parsed = JSON.parse(responseContent);
      if (Array.isArray(parsed)) {
        aiResult = parsed;
      } else if (parsed.data && Array.isArray(parsed.data)) {
        aiResult = parsed.data;
      } else if (parsed.results && Array.isArray(parsed.results)) {
        aiResult = parsed.results;
      } else {
        // Extract array from object if possible
        const arrayKey = Object.keys(parsed).find(key => Array.isArray(parsed[key]));
        aiResult = arrayKey ? parsed[arrayKey] : [];
      }
    } catch (parseError) {
      console.error('Failed to parse AI response:', parseError);
      aiResult = [];
    }

    // Validate and format the result
    const validatedResult = validateAndFormatResult(aiResult, totalMessages);
    
    return JSON.stringify(validatedResult);
    
  } catch (error) {
    console.error('Error in analyzeConversationPatterns:', error);
    
    // Return empty array as fallback - ensures frontend doesn't break
    return JSON.stringify([]);
  }
}

/**
 * Backup analysis function using simple text processing
 * @param {Array} messages - Array of messages
 * @returns {string} Formatted JSON string
 */
function fallbackAnalysis(messages) {
  try {
    if (!messages || messages.length === 0) {
      return JSON.stringify([]);
    }

    // Simple keyword-based analysis as fallback
    const categories = {
      'password': 'Account Issues',
      'login': 'Account Issues', 
      'reset': 'Account Issues',
      'error': 'Technical Issues',
      'bug': 'Technical Issues',
      'help': 'General Support',
      'how': 'How-to Questions',
      'what': 'Information Requests',
      'when': 'Information Requests',
      'where': 'Information Requests'
    };

    const categoryCounts = {};
    const sampleMessages = {};

    messages.forEach(message => {
      let category = 'General';
      const lowerMessage = message.toLowerCase();
      
      for (const [keyword, cat] of Object.entries(categories)) {
        if (lowerMessage.includes(keyword)) {
          category = cat;
          break;
        }
      }

      if (!categoryCounts[category]) {
        categoryCounts[category] = 0;
        sampleMessages[category] = message;
      }
      categoryCounts[category]++;
    });

    const result = Object.entries(categoryCounts)
      .map(([category, count]) => ({
        message: sampleMessages[category].length > 100 
          ? sampleMessages[category].substring(0, 100) + '...' 
          : sampleMessages[category],
        count: count,
        percentage: Math.round((count / messages.length) * 100 * 100) / 100,
        category: category
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return JSON.stringify(result);
    
  } catch (error) {
    console.error('Fallback analysis failed:', error);
    return JSON.stringify([]);
  }
}
