import express from "express";
import mongoose from "mongoose";
import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import helmet from "helmet";
import hpp from "hpp";
import rateLimiter from "express-rate-limit";
import xss from "xss";
import initializeSocketIO from "./socketHandlersFile/mainSocketHandler.js";
import Router from "./Router/route.js";
import {
  handleDocumentMcpPost,
  handleDocumentMcpGet,
  handleDocumentMcpDelete,
} from "./MCPDocumentServer/routes.js";
import { dynamicCorsMiddleware } from "./Middleware/corsMiddleware.js";
import {
  handleWidgetMcpPost,
  handleWidgetMcpGet,
  handleWidgetMcpDelete,
  handleWidgetMcpOptions,
} from "./MCPWidgetServer/routes.js";
import {
  handleMailerMcpPost,
  handleMailerMcpGet,
  handleMailerMcpDelete,
} from "./MCPSmartMailer/routes.js";
import cors from "cors";
import { stripeWebhook } from "./Payment/stripeController.js";
import {
  payPalPaymentProcessing,
  paypalWebhookHandler,
  handlePaymentSuccess,
} from "./Payment/paypalController.js";

dotenv.config();

const app = express();
app.use(helmet());
app.use(hpp());

const limiter = rateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 55000,
  message: "Too many requests from this IP, please try again later.",
});
app.use(limiter);
app.use(
  cors({
    origin: dynamicCorsMiddleware(),
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "token",
      "mcp-protocol-version",
    ],
    optionsSuccessStatus: 200,
    preflightContinue: false,
  })
);

app.use((req, res, next) => {
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  next();
});

app.options("*", (req, res) => {
  res.status(200).end();
});

// ✅ Body Parsers
app.use(express.json({ limit: "100mb" }));

// ✅ XSS sanitize
const sanitizeBody = (req, res, next) => {
  if (req.body) {
    for (let key in req.body) {
      if (typeof req.body[key] === "string" && key !== "mediaIcon") {
        req.body[key] = xss(req.body[key]);
      }
    }
  }
  next();
};

app.use(sanitizeBody);
app.use(
  cors({
    origin: dynamicCorsMiddleware(),
    credentials: true,
  })
);

// ✅ Static Files
app.use("/AllFile", express.static("AllFile"));

// ✅ MCP Widget chatbot Routes
app.options("/mcpWidget", handleWidgetMcpOptions);
app.post("/mcpWidget", handleWidgetMcpPost);
app.get("/mcpWidget", handleWidgetMcpGet);
app.delete("/mcpWidget", handleWidgetMcpDelete);

// ✅ MCP User document analyser Routes
app.post("/mcpDoc", handleDocumentMcpPost);
app.get("/mcpDoc", handleDocumentMcpGet);
app.delete("/mcpDoc", handleDocumentMcpDelete);

// ✅ MCP User document Mailer Routes
app.post("/mcpMailer", handleMailerMcpPost);
app.get("/mcpMailer", handleMailerMcpGet);
app.delete("/mcpMailer", handleMailerMcpDelete);

// ✅ App Routes
app.use("/v02", Router);

// ✅ PayPal
app.post("/open-paypal-processing-method", payPalPaymentProcessing);
app.post("/paypal/webhook", paypalWebhookHandler);
app.get("/paypal/success", handlePaymentSuccess);

// ✅ Stripe
app.post("/webhook", express.raw({ type: "application/json" }), stripeWebhook);

// ✅ MongoDB Connection
const connect = async () => {
  try {
    await mongoose.connect(process.env.DATABASE_URL);
    console.log("✅ MongoDB connected");
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
  }
};

// ✅ Start Server + Socket.io
const PORT = process.env.PORT || 8080;
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
  },
});
initializeSocketIO(io);

server.listen(PORT, () => {
  connect();
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📡 MCP Server ready at http://localhost:${PORT}/mcp`);
});
