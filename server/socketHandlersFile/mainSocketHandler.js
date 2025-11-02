import GlobalChatHandler from "./globalChatHandler.js";
import LiveChatHandler from "./liveChatHandler.js";
import SupportHandler from "./supportHandler.js";
import AIAgentHandler from "./aiAgentHandler.js";

const initializeSocketIO = (io) => {
  global._io = io;

  const handlers = {
    global: new GlobalChatHandler(io),
    live: new LiveChatHandler(io),
    support: new SupportHandler(io),
    ai: new AIAgentHandler(io),
  };

  io.on("connection", (socket) => {
    Object.entries(handlers).forEach(([key, handler]) => {
      try {
        handler.registerHandlers(socket);
      } catch (err) {
        console.error(`❌ Failed to register ${key}:`, err);
      }
    });

    socket.on("disconnect", () => {
      console.log("🔥 Disconnected:", socket.id);
      Object.values(handlers).forEach((handler) => {
        if (handler.handleDisconnect) handler.handleDisconnect(socket);
      });
    });
    socket.onAny((event, ...args) => {});
  });
};

export default initializeSocketIO;
