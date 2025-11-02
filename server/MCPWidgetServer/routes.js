import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpServer } from './server.js';

/**
 * Handles MCP POST requests (Stateless approach)
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 */
export async function handleWidgetMcpPost(req, res) {
  try {
 
    const server = createMcpServer();
    
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });
    res.on('close', () => {
      console.log('MCP Request closed');
      transport.close();
      server.close();
    });
    
    // Handle cleanup on error as well
    res.on('error', (error) => {
      console.error('MCP Response error:', error);
      transport.close();
      server.close();
    });
    
    // Connect server to transport
    await server.connect(transport);
    
    // Handle the request
    await transport.handleRequest(req, res, req.body);
    
  } catch (error) {
    console.error('Error handling MCP request:', error);
    
    // Only send error response if headers haven't been sent yet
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
 * Handles MCP GET requests - Updated to support both chat history and resource reading
 * @param {Request} req - Express request object  
 * @param {Response} res - Express response object
 */
export async function handleWidgetMcpGet(req, res) {
  try {
    const server = createMcpServer();

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    // Clean up when request is closed
    res.on('close', () => {
      console.log('MCP GET Request closed');
      transport.close();
      server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res);

  } catch (error) {
    console.error('Error handling MCP GET request:', error);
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
 * Handles MCP DELETE requests (Method not allowed)
 * @param {Request} req 
 * @param {Response} res 
 */
export async function handleWidgetMcpDelete(req, res) {
  console.log('Received DELETE MCP request');
  
  // Set proper headers for JSON response
  res.setHeader('Content-Type', 'application/json');
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed."
    },
    id: null
  });
}

/**
 * Alternative: Stateful MCP handler with session management
 * Use this if you need to maintain state between requests
 */
const transports = new Map(); // Store transports by session ID

export async function handleWidgetMcpPostStateful(req, res) {
  try {
    const sessionId = req.headers['mcp-session-id'];
    let transport;
    
    if (sessionId && transports.has(sessionId)) {
      transport = transports.get(sessionId);
    } else if (!sessionId && isInitializeRequest(req.body)) {
      const server = createMcpServer();
      
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => crypto.randomUUID(),
        onsessioninitialized: (sessionId) => {
          // Store the transport by session ID
          transports.set(sessionId, transport);
        }
      });
      
      // Clean up transport when closed
      transport.onclose = () => {
        if (transport.sessionId) {
          transports.delete(transport.sessionId);
        }
      };
      
      await server.connect(transport);
    } else {
      // Invalid request
      res.status(400).json({
        jsonrpc: '2.0',
        error: {
          code: -32000,
          message: 'Bad Request: No valid session ID provided',
        },
        id: null,
      });
      return;
    }
    
    // Handle the request
    await transport.handleRequest(req, res, req.body);
    
  } catch (error) {
    console.error('Error handling stateful MCP request:', error);
    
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

// Helper function to check if it's an initialize request
function isInitializeRequest(body) {
  return body && body.method === 'initialize';
}

/**
 * Handles MCP OPTIONS requests (CORS preflight)
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 */
export async function handleWidgetMcpOptions(req, res) {
  console.log('Received OPTIONS MCP request');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, mcp-session-id');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
  
  res.status(200).end();
}

/**
 * Health check endpoint for MCP server
 */
export async function handleWidgetMcpHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'MCP Server',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
}
