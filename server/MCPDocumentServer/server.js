import {
  McpServer,
  ResourceTemplate,
} from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { readGoogleDocForUser } from "./services/googleDocs.js";
import { getAIResponse } from "./services/openai.js";

/**
 * Creates and configures the MCP Server with all tools and resources
 * @returns {McpServer} Configured MCP server instance
 */
export const createMcpServer = () => {
  const mcpServer = new McpServer({
    name: "demo-server",
    version: "1.0.0",
  });

  // Chat tool with dynamic Google Docs integration
  mcpServer.tool(
    "fileReader",
    {
      message: z.string().describe("The user's message"),
      documentId: z
        .string()
        .optional()
        .describe("Specific Google Docs document ID (optional)"),
      userId: z
        .string()
        .describe("The user's ID for authentication and document access"),
    },
    async ({ message, documentId, userId }) => {
      try {
        let contextData = null;

        // Read Google Docs with user-specific authentication
        contextData = await readGoogleDocForUser(userId, documentId);

        // Get AI response with context
        const aiResponse = await getAIResponse(message, contextData);

        return {
          content: [
            {
              type: "text",
              text: aiResponse,
            },
          ],
        };
      } catch (error) {
        console.error("Error in fileReader tool:", error);
        return {
          content: [
            {
              type: "text",
              text: `I'm sorry, I encountered an error while processing your request: ${error.message}`,
            },
          ],
        };
      }
    }
  );

  // Math addition tool (keeping existing functionality)
  mcpServer.tool(
    "add",
    {
      a: z.number().describe("First number"),
      b: z.number().describe("Second number"),
    },
    async ({ a, b }) => ({
      content: [{ type: "text", text: String(a + b) }],
    })
  );

  // Greeting resource (keeping existing functionality)
  mcpServer.resource(
    "greeting",
    new ResourceTemplate("greeting://{name}", { list: undefined }),
    async (uri, { name }) => ({
      contents: [
        {
          uri: uri.href,
          text: `Hello, ${name}!`,
        },
      ],
    })
  );

  return mcpServer;
};
