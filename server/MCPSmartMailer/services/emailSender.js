import { readGoogleDocForUser } from "./googleDocs.js";
import { getAIResponse } from "./openai.js";
import EmailHistoryModel from "../../DataModel/MCPSmartMailer/EmailHistoryModel.js";
import EmailConfigModel from "../../DataModel/MCPSmartMailer/EmailConfigModel.js";
import PackageModel from "../../DataModel/packageModel.js";
import userModel from "../../DataModel/AuthDataModel.js";
import nodemailer from "nodemailer";

/**
 * Check if user has enough email sending limit
 * @param {string} userId - User ID
 * @param {number} emailCount - Number of emails to send
 * @returns {Promise<Object>} Limit check result
 */
const checkEmailLimit = async (userId, emailCount) => {
  try {
    // Get user data
    const user = await userModel.findById(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Get user's package details
    const userPackage = await PackageModel.findOne({
      packageType: user.plan,
      active: true,
      isDeleted: false,
    });

    if (!userPackage) {
      throw new Error(`Package not found for plan: ${user.plan}`);
    }

    // Get current usage and package limit
    const currentUsage = user.apiUseAiMcpSmartMailerLimit || 0;
    const packageLimit = userPackage.aiMcpSmartMailerLimit || 0;

    console.log(
      `Email Limit Check - User: ${userId}, Plan: ${user.plan}, Current Usage: ${currentUsage}, Package Limit: ${packageLimit}, Requesting: ${emailCount}`
    );

    // Check if user has enough limit
    const remainingLimit = packageLimit - currentUsage;

    if (remainingLimit < emailCount) {
      return {
        hasLimit: false,
        currentUsage,
        packageLimit,
        remainingLimit,
        requestedCount: emailCount,
        message: `Your email sending limit has ended. Current usage: ${currentUsage}/${packageLimit}. You need ${emailCount} emails but only ${remainingLimit} remaining.`,
      };
    }

    return {
      hasLimit: true,
      currentUsage,
      packageLimit,
      remainingLimit,
      requestedCount: emailCount,
      message: `Email sending allowed. Usage after sending: ${
        currentUsage + emailCount
      }/${packageLimit}`,
    };
  } catch (error) {
    console.error("Error checking email limit:", error);
    throw error;
  }
};

/**
 * Update user's email usage count
 * @param {string} userId - User ID
 * @param {number} sentEmailCount - Number of successfully sent emails
 * @returns {Promise<void>}
 */
const updateEmailUsage = async (userId, sentEmailCount) => {
  try {
    await userModel.findByIdAndUpdate(
      userId,
      {
        $inc: { apiUseAiMcpSmartMailerLimit: sentEmailCount },
      },
      { new: true }
    );

    console.log(
      `Updated email usage for user ${userId}: +${sentEmailCount} emails`
    );
  } catch (error) {
    console.error("Error updating email usage:", error);
    throw error;
  }
};

/**
 * @param {string} userId - User ID
 * @param {string} rangeStr - Range string like "1-10" or "5-15"
 * @returns {Promise<Array>} Array of recipient objects
 */
const getRecipientsFromRange = async (userId, rangeStr) => {
  try {
    // Parse range (e.g., "1-10" -> [1, 10])
    const [start, end] = rangeStr.split("-").map((num) => parseInt(num.trim()));

    if (isNaN(start) || isNaN(end) || start > end) {
      throw new Error('Invalid range format. Use format like "1-10"');
    }

    console.log(`Parsed range: ${start} to ${end}`);

    // Get sheet data - this will return structured data
    const sheetData = await readGoogleDocForUser(userId, null, null, true);

    console.log("Sheet data received:", sheetData);

    if (!sheetData || !sheetData.data || sheetData.data.length < 2) {
      throw new Error("No data found in Google Sheets");
    }

    const headers = sheetData.data[0];
    console.log("Headers found:", headers);

    // Find column indices (case-insensitive search with more flexible email matching)
    const serialNoIndex = headers.findIndex(
      (h) =>
        h.toLowerCase().includes("serial") ||
        h.toLowerCase().includes("sriale") ||
        h.toLowerCase().includes("no") ||
        h.toLowerCase().includes("sno")
    );

    // More flexible email column search to handle typos like "emal"
    const emailIndex = headers.findIndex((h) => {
      const lowerH = h.toLowerCase();
      return (
        lowerH.includes("email") ||
        lowerH.includes("emal") ||
        lowerH.includes("mail") ||
        lowerH.includes("e-mail")
      );
    });

    const nameIndex = headers.findIndex((h) =>
      h.toLowerCase().includes("name")
    );

    // Find designation column
    const designationIndex = headers.findIndex((h) => {
      const lowerH = h.toLowerCase();
      return (
        lowerH.includes("designation") ||
        lowerH.includes("dagination") ||
        lowerH.includes("position") ||
        lowerH.includes("title")
      );
    });

    console.log(
      `Column indices - Serial: ${serialNoIndex}, Email: ${emailIndex}, Name: ${nameIndex}, Designation: ${designationIndex}`
    );

    if (serialNoIndex === -1) {
      throw new Error(
        'Serial No column not found in sheet. Looking for columns containing "serial", "sriale", "no", or "sno"'
      );
    }

    if (emailIndex === -1) {
      throw new Error(
        'Email column not found in sheet. Looking for columns containing "email", "emal", "mail", or "e-mail"'
      );
    }

    const recipients = [];

    // Skip header row and search for matching serial numbers
    for (let i = 1; i < sheetData.data.length; i++) {
      const row = sheetData.data[i];

      if (!row || row.length === 0) continue;

      // Get serial number from the row
      const serialNo = parseInt(String(row[serialNoIndex] || "").trim());

      console.log(
        `Row ${i}: Serial No = ${serialNo}, Email = ${row[emailIndex]}, Name = ${row[nameIndex]}, Designation = ${row[designationIndex]}`
      );

      // Check if serial number is in our range
      if (!isNaN(serialNo) && serialNo >= start && serialNo <= end) {
        const email = row[emailIndex] ? String(row[emailIndex]).trim() : "";
        const name =
          nameIndex !== -1 && row[nameIndex]
            ? String(row[nameIndex]).trim()
            : "Recipient";
        const designation =
          designationIndex !== -1 && row[designationIndex]
            ? String(row[designationIndex]).trim()
            : "";

        if (email) {
          recipients.push({
            email: email,
            name: name,
            designation: designation,
            serialNo: serialNo,
            rowNumber: i + 1,
          });

          console.log(
            `Added recipient: ${name} (${email}) - Serial: ${serialNo}, Designation: ${designation}`
          );
        } else {
          console.warn(
            `Row ${i + 1} has serial ${serialNo} but no email address`
          );
        }
      }
    }

    console.log(`Found ${recipients.length} recipients in range ${rangeStr}`);

    // Sort recipients by serial number to maintain order
    recipients.sort((a, b) => a.serialNo - b.serialNo);

    return recipients;
  } catch (error) {
    console.error("Error getting recipients from range:", error);
    throw error;
  }
};

/**
 * Get email configuration from database
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Email configuration object
 */
const getEmailConfig = async (userId) => {
  try {
    const config = await EmailConfigModel.findOne({ userId });

    if (!config) {
      throw new Error(
        `Email configuration not found for user: ${userId}. Please configure your email settings first.`
      );
    }

    console.log(`Email configuration loaded for user: ${userId}`);
    return config;
  } catch (error) {
    console.error("Error getting email configuration:", error);
    throw error;
  }
};

/**
 * Create email transporter with dynamic configuration from database
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Nodemailer transporter
 */
const createEmailTransporter = async (userId) => {
  try {
    // Get dynamic email configuration from database
    const emailConfig = await getEmailConfig(userId);

    // Build transporter configuration based on encryption type
    const transporterConfig = {
      host: emailConfig.smtpHost,
      port: emailConfig.smtpPort,
      auth: {
        user: emailConfig.senderEmail,
        pass: emailConfig.smtpPassword,
      },
    };

    // Configure encryption settings based on smtpEncryption
    if (emailConfig.smtpEncryption === "ssl") {
      transporterConfig.secure = true; // Use SSL
      transporterConfig.tls = {
        rejectUnauthorized: false,
      };
    } else if (emailConfig.smtpEncryption === "tls") {
      transporterConfig.secure = false; // Use TLS
      transporterConfig.requireTLS = true;
      transporterConfig.tls = {
        rejectUnauthorized: false,
      };
    } else {
      // No encryption
      transporterConfig.secure = false;
      transporterConfig.ignoreTLS = true;
    }

    console.log(
      `Creating email transporter with config: Host: ${emailConfig.smtpHost}, Port: ${emailConfig.smtpPort}, Encryption: ${emailConfig.smtpEncryption}`
    );

    return nodemailer.createTransport(transporterConfig);
  } catch (error) {
    console.error("Error creating email transporter:", error);
    throw error;
  }
};

/**
 * Extract subject from email content
 * @param {string} emailContent - Full email content with subject
 * @returns {string} Extracted subject
 */
const extractSubject = (emailContent) => {
  const lines = emailContent.split("\n");
  const subjectLine = lines.find((line) =>
    line.toLowerCase().startsWith("subject:")
  );

  if (subjectLine) {
    return subjectLine.replace(/^subject:\s*/i, "").trim();
  }

  // Fallback to a default subject
  return "Important Notice";
};

/**
 * Send single email
 * @param {Object} transporter - Nodemailer transporter
 * @param {Object} recipient - Recipient object
 * @param {string} subject - Email subject
 * @param {string} content - Email content
 * @param {Object} emailConfig - Email configuration from database
 * @returns {Promise<Object>} Send result
 */
const sendSingleEmail = async (
  transporter,
  recipient,
  subject,
  content,
  emailConfig
) => {
  try {
    const mailOptions = {
      from: `${emailConfig.senderName} <${emailConfig.senderEmail}>`,
      to: recipient.email,
      subject: subject,
      html: content
        .replace("{{name}}", recipient.name)
        .replace("{{designation}}", recipient.designation),
    };

    const result = await transporter.sendMail(mailOptions);

    return {
      success: true,
      email: recipient.email,
      name: recipient.name,
      designation: recipient.designation,
      serialNo: recipient.serialNo,
      messageId: result.messageId,
      rowNumber: recipient.rowNumber,
    };
  } catch (error) {
    console.error(`Error sending email to ${recipient.email}:`, error);
    return {
      success: false,
      email: recipient.email,
      name: recipient.name,
      designation: recipient.designation,
      serialNo: recipient.serialNo,
      error: error.message,
      rowNumber: recipient.rowNumber,
    };
  }
};

/**
 * Save email history to database
 * @param {string} userId - User ID
 * @param {Array} results - Email send results
 * @param {string} topic - Email topic
 * @param {string} range - Selected range
 */
const saveEmailHistory = async (userId, results, topic, range) => {
  try {
    const historyData = {
      userId,
      emailTopic: topic,
      selectedRange: range,
      totalEmails: results.length,
      successfulEmails: results.filter((r) => r.success).length,
      failedEmails: results.filter((r) => !r.success).length,
      emailResults: results,
      sentAt: new Date(),
    };

    await EmailHistoryModel.create(historyData);
    console.log("Email history saved successfully");
  } catch (error) {
    console.error("Error saving email history:", error);
  }
};

/**
 * Main function to send emails with delay
 * @param {string} userId - User ID
 * @param {string} emailTopic - Complete email content with subject and body
 * @param {string} selectedRange - Range of recipients (e.g., "1-10")
 * @returns {Promise<string>} Result message
 */
const sendEmailsWithDelay = async (userId, emailTopic, selectedRange) => {
  try {
    console.log(
      `Starting email send process for user: ${userId}, range: ${selectedRange}`
    );

    // Get recipients from Google Sheets based on Serial No range
    const recipients = await getRecipientsFromRange(userId, selectedRange);

    if (recipients.length === 0) {
      return `No recipients found in the specified range ${selectedRange}. Please check if the serial numbers exist in your sheet.`;
    }

    console.log(`Found ${recipients.length} recipients to send emails to`);

    // Check email sending limit BEFORE processing
    const limitCheck = await checkEmailLimit(userId, recipients.length);

    if (!limitCheck.hasLimit) {
      console.log(
        `Email limit exceeded for user ${userId}: ${limitCheck.message}`
      );
      return limitCheck.message;
    }

    console.log(`Email limit check passed: ${limitCheck.message}`);

    // Get email configuration from database
    const emailConfig = await getEmailConfig(userId);

    // Create email transporter with dynamic configuration
    const transporter = await createEmailTransporter(userId);

    // Extract subject from email topic
    const subject = extractSubject(emailTopic);

    const results = [];

    console.log(
      `Sending personalized emails to ${recipients.length} recipients with 10-second delays...`
    );

    // Send emails one by one with 10-second delay
    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];
      debugger;
      console.log(
        `Sending email ${i + 1}/${recipients.length} to: ${
          recipient.email
        } (Serial: ${recipient.serialNo}, Name: ${
          recipient.name
        }, Designation: ${recipient.designation})`
      );

      // Personalize the existing email content by adding recipient's name
      console.log(`Personalizing email content for ${recipient.name}...`);

      const personalizedPrompt = `Please personalize this email by adding the recipient's name "${recipient.name}" in the greeting. Keep all the original content exactly the same, just make it addressed to the specific person. Here is the email:

${emailTopic}

Only add the name to make it personal, don't change the content or message.`;

      const emailContent = await getAIResponse(
        personalizedPrompt,
        `Recipient: ${recipient.name}, Designation: ${recipient.designation}`
      );

      console.log(`Email content personalized for ${recipient.name}`);

      // Send email with dynamic configuration
      const result = await sendSingleEmail(
        transporter,
        recipient,
        subject,
        emailContent,
        emailConfig
      );

      results.push(result);

      if (result.success) {
        console.log(`✓ Email sent successfully to ${recipient.email}`);
      } else {
        console.log(
          `✗ Failed to send email to ${recipient.email}: ${result.error}`
        );
      }

      // Add 10-second delay between emails (except for the last one)
      if (i < recipients.length - 1) {
        console.log("Waiting 10 seconds before next email...");
        await new Promise((resolve) => setTimeout(resolve, 10000));
      }
    }

    // Count successful emails
    const successfulEmailCount = results.filter((r) => r.success).length;

    // Update user's email usage count only for successfully sent emails
    if (successfulEmailCount > 0) {
      await updateEmailUsage(userId, successfulEmailCount);
      console.log(
        `Updated email usage: ${successfulEmailCount} successful emails added to user's count`
      );
    }

    // Save to history database
    await saveEmailHistory(userId, results, emailTopic, selectedRange);

    // Generate summary
    const successful = results.filter((r) => r.success).length;
    const failed = results.filter((r) => !r.success).length;

    let summary = `Email sending completed!\n`;
    summary += `Range: ${selectedRange}\n`;
    summary += `Total: ${results.length}, Successful: ${successful}, Failed: ${failed}\n`;
    summary += `Email usage updated: +${successfulEmailCount} emails\n\n`;

    if (successful > 0) {
      summary += `Successfully sent personalized emails:\n`;
      results
        .filter((r) => r.success)
        .forEach((r) => {
          summary += `✓ Serial ${r.serialNo}: ${r.email} (${r.name} - ${r.designation})\n`;
        });
      summary += `\n`;
    }

    if (failed > 0) {
      summary += `Failed emails:\n`;
      results
        .filter((r) => !r.success)
        .forEach((r) => {
          summary += `✗ Serial ${r.serialNo}: ${r.email} (${r.name} - ${r.designation}) - ${r.error}\n`;
        });
    }

    return summary;
  } catch (error) {
    console.error("Error in sendEmailsWithDelay:", error);
    throw new Error(`Failed to send emails: ${error.message}`);
  }
};

export { sendEmailsWithDelay };
