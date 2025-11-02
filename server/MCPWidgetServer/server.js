import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  readGoogleDoc,
  readGoogleDocDynamic,
  readFirstAvailableGoogleDoc,
  readMultipleGoogleDocs,
  getUserGoogleDocsConfig,
} from "./services/googleDocs.js";
import {
  getAIResponse,
  analyzeConversationPatterns,
} from "./services/openai.js";
import ConversationModel from "../DataModel/WIdgetConversationModel.js";
import pluginDownloadDataModel from "../DataModel/pluginDownloadAgent.js";

const SESSION_EXPIRY_DAYS = 15;

// Helper functions
const isSessionValid = (createdAt) => {
  const daysDiff = (new Date() - new Date(createdAt)) / (1000 * 60 * 60 * 24);
  return daysDiff <= SESSION_EXPIRY_DAYS;
};

export const createMcpServer = () => {
  const Server = new McpServer({
    name: "chatbot-server",
    version: "1.0.0",
  });

  Server.tool(
    "send_message",
    {
      message: z.string(),
      userId: z.string(),
      domainName: z.string(),
      documentId: z
        .string()
        .optional()
        .describe("Google Docs document ID (optional)"),
    },
    async ({ message, userId, domainName, documentId }) => {
      try {
        // Save user message
        await ConversationModel.findOneAndUpdate(
          { domainName },
          {
            $push: {
              userData: {
                userId,
                message,
                role: "user",
                createdAt: new Date(),
              },
            },
          },
          { upsert: true, new: true }
        );

        // Get recent context (last 10 messages)
        const conversation = await ConversationModel.findOne({ domainName });
        const recentMessages =
          conversation?.userData
            .filter(
              (msg) => msg.userId === userId && isSessionValid(msg.createdAt)
            )
            .slice(-10)
            .map((msg) => `${msg.role}: ${msg.message}`)
            .join("\n") || "";

        // Dynamic Google Docs reading based on domain
        let contextData = null;

        try {
          if (documentId) {
            // Try to read specific document with dynamic connection
            contextData = await readGoogleDocDynamic(documentId, domainName);

            if (!contextData) {
              console.log(
                `Failed to read specific document ${documentId} with domain ${domainName}`
              );
              // Try to find the document by ID alone (dynamic lookup)
              contextData = await readGoogleDoc(documentId);
            }
          } else {
            // Try to read first available document for the domain
            contextData = await readFirstAvailableGoogleDoc(domainName);
          }
        } catch (docError) {
          console.error("Error reading Google Docs:", docError);
          // Continue without context data
        }

        // Get AI response with Google Docs context
        const aiResponse = await getAIResponse(
          message,
          contextData,
          recentMessages
        );

        // Save AI response
        await ConversationModel.findOneAndUpdate(
          { domainName },
          {
            $push: {
              userData: {
                userId,
                message: aiResponse,
                role: "assistant",
                createdAt: new Date(),
              },
            },
          },
          { upsert: true, new: true }
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                response: aiResponse,
                success: true,
                contextUsed: !!contextData,
                domainName: domainName,
              }),
            },
          ],
        };
      } catch (error) {
        console.error("Error sending message:", error);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                error: "Processing error",
                success: false,
              }),
            },
          ],
        };
      }
    }
  );

  // Enhanced chat tool with dynamic connection
  Server.tool(
    "chat",
    {
      message: z.string().describe("The user's message"),
      domainName: z
        .string()
        .optional()
        .describe("Domain name for dynamic Google Docs connection"),
      documentId: z
        .string()
        .optional()
        .describe("Google Docs document ID (optional)"),
    },
    async ({ message, domainName, documentId }) => {
      try {
        let contextData = null;

        if (domainName) {
          // Use dynamic connection based on domain
          try {
            if (documentId) {
              contextData = await readGoogleDocDynamic(documentId, domainName);
            } else {
              contextData = await readFirstAvailableGoogleDoc(domainName);
            }
          } catch (docError) {
            console.error("Dynamic Google Docs read failed:", docError);
          }
        }

        // Fallback methods if dynamic connection failed or no domain provided
        if (!contextData) {
          if (documentId) {
            // Use dynamic lookup to find document owner
            contextData = await readGoogleDoc(documentId);
          }
        }

        // Get AI response with Google Docs context
        const aiResponse = await getAIResponse(message, contextData, "");

        return {
          content: [
            {
              type: "text",
              text: aiResponse,
            },
          ],
        };
      } catch (error) {
        console.error("Error in chat tool:", error);
        return {
          content: [
            {
              type: "text",
              text: "I'm sorry, I encountered an error while processing your request.",
            },
          ],
        };
      }
    }
  );

  // New tool to read multiple documents for a domain
  Server.tool(
    "read_multiple_docs",
    {
      domainName: z.string().describe("Domain name to read documents for"),
      maxDocs: z
        .number()
        .optional()
        .describe("Maximum number of documents to read (default: 3)"),
    },
    async ({ domainName, maxDocs = 3 }) => {
      try {
        const content = await readMultipleGoogleDocs(domainName, maxDocs);

        if (!content) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  success: false,
                  message: "No documents found or unable to read documents",
                  domainName: domainName,
                }),
              },
            ],
          };
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: true,
                content: content,
                domainName: domainName,
                documentsRead: maxDocs,
              }),
            },
          ],
        };
      } catch (error) {
        console.error("Error reading multiple docs:", error);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                error: "Failed to read documents",
                domainName: domainName,
              }),
            },
          ],
        };
      }
    }
  );

  // New tool to get Google Docs configuration for a domain
  Server.tool(
    "get_domain_docs_config",
    {
      domainName: z
        .string()
        .describe("Domain name to get Google Docs configuration for"),
    },
    async ({ domainName }) => {
      try {
        const config = await getUserGoogleDocsConfig(domainName);

        if (!config) {
          return {
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  success: false,
                  message: "No Google Docs configuration found for this domain",
                  domainName: domainName,
                }),
              },
            ],
          };
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: true,
                domainName: config.domainName,
                userId: config.userId,
                availableDocuments: config.googleDocIds.length,
                googleDocIds: config.googleDocIds,
                hasServiceAccount: !!config.serviceAccount,
              }),
            },
          ],
        };
      } catch (error) {
        console.error("Error getting domain docs config:", error);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                error: "Failed to retrieve configuration",
                domainName: domainName,
              }),
            },
          ],
        };
      }
    }
  );

  // Math addition tool (unchanged)
  Server.tool(
    "add",
    {
      a: z.number().describe("First number"),
      b: z.number().describe("Second number"),
    },
    async ({ a, b }) => ({
      content: [{ type: "text", text: String(a + b) }],
    })
  );

  // Cleanup expired sessions (unchanged)
  Server.tool("cleanup_expired_sessions", {}, async () => {
    try {
      const conversations = await ConversationModel.find({});
      let totalCleaned = 0;

      for (const conversation of conversations) {
        const validMessages = conversation.userData.filter((msg) =>
          isSessionValid(msg.createdAt)
        );

        if (validMessages.length !== conversation.userData.length) {
          await ConversationModel.updateOne(
            { _id: conversation._id },
            { userData: validMessages }
          );
          totalCleaned += conversation.userData.length - validMessages.length;
        }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              message: `Cleaned ${totalCleaned} expired messages`,
              success: true,
            }),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              error: "Cleanup failed",
              success: false,
            }),
          },
        ],
      };
    }
  });

  // Enhanced DataInfo resource with dynamic connection capability
  Server.resource(
    "DataInfo",
    new ResourceTemplate("analyze://{email}", { list: undefined }),
    async (uri, { email }) => {
      try {
        const userDataList = await pluginDownloadDataModel.find({
          userEmail: email,
        });
        let allDomainNames = [];

        for (const userData of userDataList) {
          const domains = userData.agentTrainedData
            ?.map((agent) => agent.domainName)
            .filter(Boolean);
          allDomainNames.push(...domains);
        }

        allDomainNames = [...new Set(allDomainNames)];

        if (allDomainNames.length === 0) {
          return {
            contents: [
              {
                uri: uri.href,
                text: JSON.stringify({
                  success: true,
                  message: "No domain found for this email",
                  data: [],
                  totalMessages: 0,
                }),
              },
            ],
          };
        }

        let allMessages = [];

        for (const domain of allDomainNames) {
          try {
            const conversation = await ConversationModel.findOne({
              domainName: domain,
            });
            if (!conversation) continue;

            const validMessages = conversation.userData.filter(
              (msg) => msg && msg.message && isSessionValid(msg.createdAt)
            );

            allMessages.push(
              ...validMessages.map((msg) =>
                typeof msg.message === "string"
                  ? msg.message.trim()
                  : String(msg.message)
              )
            );
          } catch (domainError) {
            console.error(`Error processing domain ${domain}:`, domainError);
          }
        }

        // Filter out empty messages
        allMessages = allMessages.filter((msg) => msg && msg.length > 0);

        if (allMessages.length === 0) {
          return {
            contents: [
              {
                uri: uri.href,
                text: JSON.stringify({
                  success: true,
                  message: "No messages found for analysis",
                  data: [],
                  totalMessages: 0,
                }),
              },
            ],
          };
        }

        const prompt = `
Analyze these user messages and group similar ones together.

Instructions:
- Do NOT include greetings (like "hi", "hello", "good morning", "hey", etc.) in any group or result.
- Group messages with similar intent/topic
- Return only the most frequent patterns
- Focus on actionable insights
- Ensure each group has at least 2% of total messages

Total Messages: ${allMessages.length}

Messages:
${allMessages
  .slice(0, 200)
  .map((msg, i) => `${i + 1}. ${msg}`)
  .join("\n")}
`;

        // Step 4: Get AI analysis with enhanced error handling
        let aiResponse;
        try {
          aiResponse = await analyzeConversationPatterns(prompt);

          const parsedResponse = JSON.parse(aiResponse);
          if (!Array.isArray(parsedResponse)) {
            throw new Error("AI response is not an array");
          }

          if (parsedResponse.length === 0 && allMessages.length > 0) {
            console.warn("AI returned empty analysis, using fallback");
            aiResponse = JSON.stringify([
              {
                category: "General Inquiries",
                count: allMessages.length,
                percentage: "100%",
                examples: allMessages.slice(0, 3),
              },
            ]);
          }
        } catch (aiError) {
          console.error("AI analysis failed:", aiError);
          // Use fallback analysis
          aiResponse = JSON.stringify([
            {
              category: "General Inquiries",
              count: allMessages.length,
              percentage: "100%",
              examples: allMessages.slice(0, 3),
            },
          ]);
        }

        // Step 5: Ensure response format consistency
        let finalResponse;
        try {
          const analysisData = JSON.parse(aiResponse);
          finalResponse = JSON.stringify({
            success: true,
            message: "Analysis completed successfully",
            data: analysisData,
            totalMessages: allMessages.length,
            domainsAnalyzed: allDomainNames,
            analysisDate: new Date().toISOString(),
            email: email,
          });
        } catch (formatError) {
          console.error("Response formatting error:", formatError);
          finalResponse = JSON.stringify({
            success: true,
            message: "Analysis completed with basic categorization",
            data: [],
            totalMessages: allMessages.length,
            domainsAnalyzed: allDomainNames,
            analysisDate: new Date().toISOString(),
            email: email,
          });
        }

        return {
          contents: [
            {
              uri: uri.href,
              text: finalResponse,
            },
          ],
        };
      } catch (err) {
        console.error("DataInfo analysis error:", err);
        return {
          contents: [
            {
              uri: uri.href,
              text: JSON.stringify({
                success: false,
                error: "Failed to analyze messages",
                message: "Analysis service temporarily unavailable",
                data: [],
                totalMessages: 0,
              }),
            },
          ],
        };
      }
    }
  );

  return Server;
};
