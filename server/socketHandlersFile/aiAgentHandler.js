import { RAGService } from "../services/rag.service.js";
import Chat from "../DataModel/chat.model.js";

export default class AIAgentHandler {
  constructor(io) {
    this.io = io;
  }

  registerHandlers(socket) {
    socket.on("ai-agent-message", async (data) => {
      const reply = `AI: I understood "${data.message}"`;
      socket.emit("ai-agent-response", { reply });
    });

    socket.on("chat:message", async (data) => {
      try {
        const { userId, message, sessionId } = data;

        if (!message || !userId) {
          socket.emit("error", { message: "Missing required fields" });
          return;
        }

        const trimmedMessage = message.trim();
        if (!trimmedMessage) {
          socket.emit("error", { message: "Empty message" });
          return;
        }

        const finalSessionId = sessionId || `conv_${Date.now()}`;

        socket.emit("chat:message:received", {
          sessionId: finalSessionId,
          message: {
            role: "user",
            content: trimmedMessage,
            timestamp: new Date(),
          },
        });

        const messageId = `msg_${Date.now()}_${socket.id}`;
        socket.emit("chat:stream:start", {
          messageId,
          sessionId: finalSessionId,
        });

        let fullResponse = "";
        let sources = [];
        let chunkCount = 0;

        socket.emit("assistant:typing", {
          isTyping: true,
          sessionId: finalSessionId,
        });

        await RAGService.streamQuery(
          trimmedMessage,

          (chunk) => {
            fullResponse += chunk;
            chunkCount++;
            socket.emit("chat:stream:chunk", {
              messageId,
              chunk,
              chunkIndex: chunkCount,
              sessionId: finalSessionId,
            });
          },

          async (retrievedSources) => {
            sources = retrievedSources || [];

            await Chat.findOneAndUpdate(
              { userId, sessionId: finalSessionId },
              {
                $push: {
                  messages: {
                    $each: [
                      {
                        role: "user",
                        content: trimmedMessage,
                        timestamp: new Date(),
                      },
                      {
                        role: "assistant",
                        content: fullResponse,
                        sources: sources.map((src) => ({
                          content: src.pageContent || src.content,
                          metadata: src.metadata || {},
                        })),
                        timestamp: new Date(),
                      },
                    ],
                  },
                },
                $set: {
                  "metadata.lastActivity": new Date(),
                  "metadata.sourcesUsed": sources.map(
                    (src) => src.metadata?.source || ""
                  ),
                },
              },
              {
                upsert: true,
                new: true,
                setDefaultsOnInsert: true,
              }
            );

            socket.emit("chat:stream:end", {
              messageId,
              sessionId: finalSessionId,
              fullResponse,
              sources: sources.map((src) => ({
                content: src.pageContent || src.content,
                metadata: src.metadata || {},
              })),
              totalChunks: chunkCount,
              message: {
                role: "assistant",
                content: fullResponse,
                timestamp: new Date(),
              },
            });

            socket.emit("assistant:typing", {
              isTyping: false,
              sessionId: finalSessionId,
            });
          },

          (error) => {
            console.error("Streaming error:", error);
            socket.emit("chat:stream:error", {
              messageId,
              sessionId: finalSessionId,
              error: error.message || "Streaming failed",
            });
            socket.emit("assistant:typing", {
              isTyping: false,
              sessionId: finalSessionId,
            });
          }
        );
      } catch (error) {
        console.error("Chat message error:", error);
        socket.emit("error", {
          message: "Failed to process message",
          details: error.message,
        });
      }
    });

    // ✅ FIXED: chat:history handler
    socket.on("chat:history", async (data) => {
      try {
        const { userId, sessionId } = data;

        if (!userId) {
          socket.emit("error", { message: "User ID required" });
          return;
        }

        // Fetch all chats for this user
        const userChats = await Chat.find({ userId })
          .sort({ updatedAt: -1 })
          .lean();

        if (!userChats || userChats.length === 0) {
          socket.emit("chat:history:response", {
            userId,
            chats: [],
            count: 0,
          });
          return;
        }

        // If sessionId provided, return specific session
        if (sessionId) {
          const specificChat = userChats.find(
            (chat) => chat.sessionId === sessionId
          );

          if (specificChat) {
            socket.emit("chat:history:response", {
              userId,
              sessionId,
              messages: specificChat.messages || [],
              metadata: specificChat.metadata || {},
              count: specificChat.messages?.length || 0,
            });
          } else {
            socket.emit("chat:history:response", {
              userId,
              sessionId,
              messages: [],
              count: 0,
            });
          }
        } else {
          socket.emit("chat:history:response", {
            userId,
            chats: userChats.map((chat) => ({
              sessionId: chat.sessionId,
              messageCount: chat.messages?.length || 0,
              lastMessage:
                chat.messages?.[chat.messages.length - 1]?.content || "",
              createdAt: chat.createdAt,
              updatedAt: chat.updatedAt,
            })),
            count: userChats.length,
          });
        }
      } catch (error) {
        console.error("Error fetching chat history:", error);
        socket.emit("error", {
          message: "Failed to fetch chat history",
          details: error.message,
        });
      }
    });

    // ✅ NEW: Get all sessions for a user
    socket.on("chat:sessions", async (data) => {
      try {
        const { userId } = data;

        if (!userId) {
          socket.emit("error", { message: "User ID required" });
          return;
        }

        const sessions = await Chat.find({ userId })
          .select("sessionId messages createdAt updatedAt")
          .sort({ updatedAt: -1 })
          .lean();

        socket.emit("chat:sessions:response", {
          userId,
          sessions: sessions.map((session) => ({
            sessionId: session.sessionId,
            title: `Chat ${new Date(session.createdAt).toLocaleDateString()}`,
            messageCount: session.messages?.length || 0,
            lastMessage:
              session.messages?.[session.messages.length - 1]?.content || "",
            createdAt: session.createdAt,
            updatedAt: session.updatedAt,
          })),
          count: sessions.length,
        });
      } catch (error) {
        console.error("Error fetching sessions:", error);
        socket.emit("error", {
          message: "Failed to fetch sessions",
          details: error.message,
        });
      }
    });
  }

  handleDisconnect(socket) {
  
  }
}
