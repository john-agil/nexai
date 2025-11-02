import ChatAgent from "../DataModel/ChatMessage.js";

class LiveChatHandler {
  constructor(io) {
    this.io = io;
    this.onlineUsers = {};
  }

  handleJoinLiveChat(socket, userID) {
    if (userID) {
      const liveChatRoom = `livechat-${userID}`;
      socket.join(liveChatRoom);
      this.onlineUsers[socket.id] = userID;

      this.io.to(liveChatRoom).emit("user-status", {
        userId: userID,
        status: "online",
      });


    }
  }

  async handleLiveChatMessage(socket, data) {
    const { userID, text, timestamp } = data;
    if (!userID || !text) return false;
    const userRoom = `livechat-${userID}`;
    const adminRoom = `livechat-admin-room`;

    const newMessage = {
      sender: "user",
      text,
      timestamp: timestamp || new Date(),
    };

    try {
      let chat = await ChatAgent.findOne({ userID });

      if (!chat) {
        chat = new ChatAgent({
          userID,
          messages: [newMessage],
        });
      } else {
        chat.messages.push(newMessage);
      }

      await chat.save();
    } catch (err) {
      console.error("❌ Error saving message:", err.message);
    }

    // Emit to user and admin
    const payload = {
      sender: "user",
      text,
      userID,
      timestamp,
    };

    this.io.to(userRoom).emit("receive-chat-message", payload);
    this.io.to(adminRoom).emit("receive-chat-message", payload);

    return true;
  }

  async handleAdminReply(socket, { text, userID, timestamp }) {
    const userRoom = `livechat-${userID}`;

    const adminMessage = {
      sender: "bot",
      text,
      timestamp: timestamp || new Date(),
    };

    try {
      const chat = await ChatAgent.findOne({ userID });

      if (chat) {
        chat.messages.push(adminMessage);
        await chat.save();
      } else {
        await ChatAgent.create({
          userID,
          messages: [adminMessage],
        });
      }
    } catch (err) {
      console.error("❌ Error saving admin message:", err.message);
    }

    this.io.to(userRoom).emit("receive-chat-message", {
      sender: "bot",
      text,
      userID,
      timestamp,
    });
  }

  handleDisconnect(socket) {
    const userID = this.onlineUsers[socket.id];
    if (userID) {
      this.io.to(`livechat-${userID}`).emit("user-status", {
        userId: userID,
        status: "offline",
      });
      delete this.onlineUsers[socket.id];
    }
  }

  registerHandlers(socket) {
    socket.on("join-live-chat", (data) => {
      this.handleJoinLiveChat(socket, data);
    });

    socket.on("user-chat-message", async (data) => {
      await this.handleLiveChatMessage(socket, data);
    });

    socket.on("admin-reply", async (data) => {
      await this.handleAdminReply(socket, data);
    });

    socket.on("disconnect", () => {
      this.handleDisconnect(socket);
    });
  }
}

export default LiveChatHandler;
