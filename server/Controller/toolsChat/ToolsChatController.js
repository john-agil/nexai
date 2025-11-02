import { OpenAI } from "openai";
import { Composio } from "@composio/core";
import openAiApiModel from "../../DataModel/OpenAISettingModel.js";
import UserToolsKitAuthConfig from "../../DataModel/toolsConnection/UserConnection.js";

// Get OpenAI key from database
async function getOpenAIKey() {
  try {
    const settings = await openAiApiModel.findOne();
    return (
      settings?.openai?.key || settings?.openai || process.env.OPENAI_API_KEY
    );
  } catch (error) {
    console.error("Error fetching OpenAI API key:", error);
    return process.env.OPENAI_API_KEY;
  }
}

/**
 * Phase 1: Use GPT-4o-mini to select relevant tools (cheap & fast)
 */
async function selectToolsWithMini(openai, userMessage, availableToolkits) {
  const systemPrompt = `You are a tool selector. Analyze the user's request and return ONLY the toolkit names that are needed.

Available toolkits:
${availableToolkits.map((t, i) => `${i + 1}. ${t}`).join("\n")}

Rules:
1. Return ONLY toolkit names that are DIRECTLY needed for this task
2. Be minimal - don't include unnecessary tools
3. Return response in JSON format: {"toolkits": ["toolkit1", "toolkit2"]}
4. If no tools are needed, return: {"toolkits": []}
5. Common mappings:
   - email, gmail, mail → gmail
   - slack, message, channel → slack
   - drive, file, upload → googledrive
   - calendar, meeting, event → googlecalendar
   - sheets, spreadsheet, table → googlesheets
   - notion, note, page → notion
   - trello, board, card → trello

IMPORTANT: Return toolkit names in LOWERCASE only!

Examples:
User: "Read my emails and send to Slack"
Response: {"toolkits": ["gmail", "slack"]}

User: "Upload file to drive"
Response: {"toolkits": ["googledrive"]}

User: "What is the weather?"
Response: {"toolkits": []}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini", // Cheap model for selection
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      response_format: { type: "json_object" },
      temperature: 0, 
      max_tokens: 200, 
    });

    const result = JSON.parse(response.choices[0].message.content);
    const selectedToolkits = result.toolkits || [];

    return selectedToolkits;
  } catch (error) {
    // Fallback to all available tools if selection fails
    return availableToolkits;
  }
}

/**
 * Main chat handler with intelligent tool selection
 */
export const ChatWithTools = async (req, res) => {
  const startTime = Date.now();

  try {
    const { userId, messages, toolkitNames } = req.body;

    // Validation
    if (!userId || !messages || !Array.isArray(messages)) {
      return res.status(400).json({
        success: false,
        message: "userId and messages array are required",
      });
    }

    // Initialize OpenAI client
    const openAIKey = await getOpenAIKey();
    const openai = new OpenAI({
      apiKey: openAIKey,
    });
    const composio = new Composio({ apiKey: process.env.COMPOSIO_API_KEY });

    // Get user's connected tools
    const userConfig = await UserToolsKitAuthConfig.findOne({ userId });

    if (!userConfig?.authConfigs?.length) {
      return res.status(400).json({
        success: false,
        message: "No connected tools found",
      });
    }

    // Get active toolkits
    const activeToolkits = userConfig.authConfigs
      .filter(
        (c) => c.connectionStatus === "active" && c.accessStatus === "active"
      )
      .map((c) => c.toolkitName);

    if (!activeToolkits.length) {
      return res.status(400).json({
        success: false,
        message: "No active tool connections",
      });
    }

    // Get the last user message for tool selection
    const lastUserMessage = [...messages]
      .reverse()
      .find((m) => m.role === "user")?.content;

    if (!lastUserMessage) {
      return res.status(400).json({
        success: false,
        message: "No user message found",
      });
    }

    // ============================================
    // PHASE 1: Intelligent Tool Selection
    // ============================================
    let toolkitsToUse;

    if (toolkitNames?.length) {
      // User explicitly requested specific toolkits
      toolkitsToUse = toolkitNames.filter((n) => activeToolkits.includes(n));
    } else {
      // Use GPT-4o-mini to intelligently select tools
      const selectedToolkits = await selectToolsWithMini(
        openai,
        lastUserMessage,
        activeToolkits
      );

      // Filter to only connected toolkits (case-insensitive match)
      toolkitsToUse = selectedToolkits
        .map((t) => t.toLowerCase())
        .filter((t) => activeToolkits.map((a) => a.toLowerCase()).includes(t))
        .map((t) => {
          return activeToolkits.find((a) => a.toLowerCase() === t);
        })
        .filter(Boolean);

      if (!toolkitsToUse.length) {
        toolkitsToUse = activeToolkits;
      }
    }

    // ============================================
    // PHASE 2: Load Only Selected Tools
    // ============================================
    const tools = await composio.tools.get(userId, {
      toolkits: toolkitsToUse,
    });

    // Add system message
    if (messages[0]?.role !== "system") {
      messages.unshift({
        role: "system",
        content: `You are a helpful assistant with access to: ${toolkitsToUse.join(
          ", "
        )}. Use these tools when needed to help the user.`,
      });
    }

    // ============================================
    // PHASE 3: Execute with GPT-4o (Powerful Model)
    // ============================================

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      tools,
      tool_choice: "auto",
      
    });

    const assistantMessage = response.choices[0].message;
    const toolCalls = assistantMessage.tool_calls;

    // If no tool calls, return text response
    if (!toolCalls?.length) {
      const totalTime = Date.now() - startTime;
      console.log(`✅ Completed in ${totalTime}ms (no tools used)`);

      return res.status(200).json({
        success: true,
        data: {
          message: assistantMessage.content,
          toolsUsed: [],
          metadata: {
            toolkitsLoaded: toolkitsToUse,
            toolsAvailable: tools.length,
            executionTimeMs: totalTime,
          },
        },
      });
    }

    // ============================================
    // PHASE 4: Execute Tool Calls
    // ============================================

    const toolResults = await Promise.all(
      toolCalls.map(async (toolCall) => {
        try {
          const result = await composio.provider.executeToolCall(
            userId,
            toolCall,
            { connectedAccountId: "" }
          );

          return {
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify(result),
          };
        } catch (error) {
          console.error(
            `❌ Tool execution failed for ${toolCall.function.name}:`,
            error.message
          );
          return {
            role: "tool",
            tool_call_id: toolCall.id,
            content: JSON.stringify({
              error: true,
              message: `Failed to execute ${toolCall.function.name}: ${error.message}`,
            }),
          };
        }
      })
    );

    // ============================================
    // PHASE 5: Generate Final Response
    // ============================================

    const finalResponse = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [...messages, assistantMessage, ...toolResults],
      max_tokens: 900, 
    });

    const totalTime = Date.now() - startTime;
    const finalMessage = finalResponse.choices[0].message.content;

    return res.status(200).json({
      success: true,
      data: {
        message: finalMessage,
        toolsUsed: toolCalls.map((tc) => tc.function.name),
        metadata: {
          toolkitsLoaded: toolkitsToUse,
          toolkitsAvailable: activeToolkits.length,
          toolsAvailable: tools.length,
          toolCallsMade: toolCalls.length,
          executionTimeMs: totalTime,
        },
      },
    });
  } catch (error) {
    console.error("❌ Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message,
      error: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};

export default { ChatWithTools };
