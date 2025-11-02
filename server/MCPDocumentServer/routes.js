import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from './server.js';

/**
 * Handles MCP POST requests
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 */
export async function handleDocumentMcpPost(req, res) {
  try {
    const server = createMcpServer();
    
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, 
    });
    
    // Proper cleanup handling
    res.on('close', () => {
      console.log('MCP Request closed');
      transport.close();
      server.close();
    });
    
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error('Error handling MCP request:', error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: '2.0',
        error: {
          code: -32603,
          message: 'Internal server error',
        },
        id: null,
      });
    }
  }
}

/**
 * Handles MCP GET requests (Method not allowed)
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 */
export async function handleDocumentMcpGet(req, res) {
  console.log('Received GET MCP request');
  res.writeHead(405).end(JSON.stringify({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed."
    },
    id: null
  }));
}

/**
 * Handles MCP DELETE requests (Method not allowed)
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 */
export async function handleDocumentMcpDelete(req, res) {
  console.log('Received DELETE MCP request');
  res.writeHead(405).end(JSON.stringify({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed."
    },
    id: null
  }));
}