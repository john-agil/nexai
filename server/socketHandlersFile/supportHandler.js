import SupportIssue from "../DataModel/SupportIssue.js";

class SupportHandler {
  constructor(io) {
    this.io = io;
  }

  // Generate unique ticket ID
  generateTicketId() {
    const randomNumber = Math.floor(100000 + Math.random() * 900000);
    return `TKT-${randomNumber}`;
  }

  // Handle admin issue room join
  handleJoinAdminIssueRoom(socket, roomName) {
    socket.join(roomName);

  }

  // Handle support issue creation
  async handleSupportIssue(socket, data) {
    const ticketId = this.generateTicketId();
    const {
      roomID,
      title,
      description,
      issueType,
      userName,
      prioryType,
      fileName,
      userEmail,
      createdAt,
    } = data;

    try {
      const newIssue = new SupportIssue({
        name: userName,
        userEmail,
        title,
        description,
        issueType,
        attachment: fileName,
        prioryType: prioryType,
        createDate: createdAt,
        ticketID: ticketId,
        from: roomID,
      });

      await newIssue.save();

      // Emit to admin
      this.io.to("admin-support-room").emit("new-issue-generate", {
        from: roomID,
        ticketID: ticketId,
        title,
        description,
        issueType,
        fileName,
        userEmail,
        prioryType,
        userName,
        createdAt,
      });

      // Notify user
      socket
        .to(roomID)
        .emit("issue-received", { status: "received", timestamp: createdAt });

      socket.join(roomID);
    } catch (err) {
      console.error("❌ Error saving support ticket:", err.message);

      // Send error response to user
      socket.emit("issue-error", {
        error: "Failed to create support ticket. Please try again.",
        timestamp: new Date(),
      });
    }
  }

  // Handle topic room joins
  handleJoinTopicRooms(socket, email) {
    const topics = ["textToImage", "chatImage", "aiReWriter", "summarizer"];
    topics.forEach((topic) => {
      const room = `${topic}-${email}`;
      socket.join(room);

    });
  }

  registerHandlers(socket) {
    // Admin issue room join
    socket.on("join-admin-issue-room", (roomName) => {
      this.handleJoinAdminIssueRoom(socket, roomName);
    });

    // Support issue handling
    socket.on("support-issue", async (data) => {
      await this.handleSupportIssue(socket, data);
    });

    // Join topic-based rooms
    socket.on("join-topic-rooms", (email) => {
      this.handleJoinTopicRooms(socket, email);
    });
  }
}

export default SupportHandler;
