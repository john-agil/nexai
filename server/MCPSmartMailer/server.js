import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import cron from "node-cron";
import { sendEmailsWithDelay } from "./services/emailSender.js";
import ScheduledEmail from "../DataModel/MCPSmartMailer/ScheduledEmail.js";

let isExecuting = false;
let cronJob = null;

export const createMcpServer = () => {
  const mcpServer = new McpServer({
    name: "demo-server",
    version: "1.0.0",
  });

  const getBangladeshTime = () => {
    const now = new Date();
    const bdTime = new Date(
      now.toLocaleString("en-US", { timeZone: "Asia/Dhaka" })
    );
    return bdTime;
  };

  const formatBangladeshDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const parseTimeString = (timeStr) => {
    try {
      const time12HourMatch = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (time12HourMatch) {
        let hour = parseInt(time12HourMatch[1]);
        const minute = parseInt(time12HourMatch[2]);
        const period = time12HourMatch[3].toUpperCase();

        if (period === "AM" && hour === 12) hour = 0;
        else if (period === "PM" && hour !== 12) hour += 12;

        return { hour, minute };
      }

      // Handle 24-hour format (e.g., "13:57", "01:57")
      const time24HourMatch = timeStr.match(/^(\d{1,2}):(\d{2})$/);
      if (time24HourMatch) {
        const hour = parseInt(time24HourMatch[1]);
        const minute = parseInt(time24HourMatch[2]);
        return { hour, minute };
      }

      return null;
    } catch (error) {
      return null;
    }
  };

  const stopExistingCronJob = () => {
    if (cronJob) {
      cronJob.stop();
      cronJob.destroy();
      cronJob = null;
    }
  };

  const initializeCronJob = () => {
    stopExistingCronJob();

    cronJob = cron.schedule(
      "* * * * *",
      async () => {
        if (isExecuting) {
          return;
        }

        try {
          isExecuting = true;
          console.log("🔒 Execution lock acquired");

          const bdTime = getBangladeshTime();
          const currentDate = formatBangladeshDate(bdTime);
          const currentHour = bdTime.getHours();
          const currentMinute = bdTime.getMinutes();
          const pendingEmails = await ScheduledEmail.find({
            status: false,
            scheduleDate: currentDate,
          });

          for (const email of pendingEmails) {
            const emailId = email._id.toString();
            const parsedTime = parseTimeString(email.scheduleTime);
            if (!parsedTime) {
              continue;
            }

            const { hour: scheduleHour, minute: scheduleMinute } = parsedTime;
            if (
              scheduleHour === currentHour &&
              scheduleMinute === currentMinute
            ) {
              try {
                const updatedEmail = await ScheduledEmail.findOneAndUpdate(
                  {
                    _id: email._id,
                    status: false, 
                  },
                  {
                    status: true,
                    sentAt: new Date(),
                    attempts: (email.attempts || 0) + 1,
                    lastAttempt: new Date(),
                  },
                  {
                    new: true,
                  }
                );
                if (!updatedEmail) {
                  continue;
                }

                // Send email using the same function as direct send
                const result = await sendEmailsWithDelay(
                  email.userId,
                  email.content,
                  email.range
                );
              } catch (sendError) {
                console.error(
                  `❌ Failed to send scheduled email ${emailId.slice(-6)}:`,
                  sendError.message
                );

                // Revert status if send failed (atomic operation)
                await ScheduledEmail.findByIdAndUpdate(email._id, {
                  status: false,
                  attempts: (email.attempts || 0) + 1,
                  lastAttempt: new Date(),
                  lastError: sendError.message,
                });
              }
            }
          }
        } catch (error) {
          console.error("❌ Cron job error:", error.message);
        } finally {
          isExecuting = false; // Release lock
        }
      },
      {
        scheduled: true,
        timezone: "Asia/Dhaka",
      }
    );
  };

  // Initialize cron job once
  initializeCronJob();

  // Tools
  mcpServer.tool(
    "sendMailer",
    {
      message: z.string(),
      userId: z.string(),
      selectedRange: z.string(),
    },
    async ({ message, userId, selectedRange }) => {
      try {
        const result = await sendEmailsWithDelay(
          userId,
          message,
          selectedRange
        );
        console.log(`✅ Direct send completed: ${result}`);
        return { content: [{ type: "text", text: result }] };
      } catch (error) {
        console.error(`❌ Direct send error:`, error.message);
        return { content: [{ type: "text", text: `Error: ${error.message}` }] };
      }
    }
  );

  mcpServer.tool(
    "scheduleEmail",
    {
      message: z.string(),
      userId: z.string(),
      selectedRange: z.string(),
      scheduleDate: z.string(),
      scheduleTime: z.string(),
    },
    async ({ message, userId, selectedRange, scheduleDate, scheduleTime }) => {
      try {
        // Validate time format
        const parsedTime = parseTimeString(scheduleTime);
        if (!parsedTime) {
          throw new Error(
            `Invalid time format: ${scheduleTime}. Use format like "01:57 AM" or "13:57"`
          );
        }

        const scheduledEmail = new ScheduledEmail({
          userId,
          content: message,
          range: selectedRange,
          scheduleDate,
          scheduleTime,
          status: false,
          attempts: 0,
          createdAt: new Date(),
        });

        await scheduledEmail.save();

        const confirmationMessage = `✅ Email scheduled successfully!\nDate: ${scheduleDate}\nTime: ${scheduleTime} (Bangladesh Time)\nUser: ${userId}`;

        return {
          content: [{ type: "text", text: confirmationMessage }],
        };
      } catch (error) {
        console.error(`❌ Schedule error:`, error.message);
        return { content: [{ type: "text", text: `Error: ${error.message}` }] };
      }
    }
  );

  return mcpServer;
};
