import express from "express";

// ======================= Middleware Imports =======================
import { uploadMiddlewares } from "../Middleware/AllImageUploadMiddleware.js";
import { uploadMiddleware } from "../Middleware/upload.middleware.js";
import emailVerify from "../Middleware/TokenVerify.js";
import deCodeEmail from "../Middleware/DeCodeEmail.js";
import blogImageUpload from "../Middleware/BlogImageUp.js";
import widgetChatbotImage from "../Middleware/widgetChatbotImage.js";
import uploadAssistantImage from "../Middleware/uploadAssistantImage.js";
import visionImageUpload from "../Middleware/VisionImageUp.js";
import EditAudioUP from "../Middleware/EditAudioUP.js";
import uploadAudio from "../Middleware/AudioFileUp.js";
import googleVerify from "../Middleware/GoogleToken.js";
import videoToText from "../Middleware/VideoToText.js";

// ======================= Controller Imports =======================
// Auth Controllers
import {
  authRegistration,
  authLogin,
  verifyEmail,
  recoverVerifyOTP,
  recoverRestPassword,
  getUserDetails,
  totalLimit,
  googleLogin,
  totalPaidUserList,
} from "../Controller/AuthController.js";

// Assistant Controllers
import {
  createAssistant,
  assistantListAdmin,
  showHideAssistant,
  getEditAssistantAdvanceModel,
  updateAssistantData,
  deleteAssistant,
  getAllAssistantUser,
  chatWithOpenAI,
  updateAssistantPositionInDB,
  vipAssistantListAdmin,
  premiumAssistantListAdmin,
} from "../Controller/AssistantController.js";

// Template Controllers
import {
  createTemplate,
  templateListAdmin,
  showHideTemplate,
  updateTemplateData,
  deleteTemplate,
} from "../Controller/TemplateController.js";

// Package Controllers
import {
  createPackage,
  createPackageList,
  packageDelete,
  showHidePackage,
  getPackageListAdmin,
  updatePackage,
} from "../Controller/packageController.js";

// Blog Controllers
import {
  createBlog,
  readBlogDataAll,
  blogList,
  deleteBlog,
  showHideBlog,
  updateBlogData,
} from "../Controller/BlogController.js";

import {
  uploadBlogImage,
  removeBlogImageController,
} from "../Controller/blogEditorImge.js";

import { activateBlogPlugin } from "../Controller/blogAutomationPlugin.js";

// Payment Controllers
import {
  stripeMethod,
  getStripeDataAdmin,
} from "../Controller/PaymentController.js";

import { getAllOrderHistory } from "../Payment/paypalController.js";

import {
  orderList,
  updateConformData,
} from "../Controller/BlingInformationController.js";

// AI Feature Controllers
import {
  TextToImageController,
  GetTextToImageList,
  AllImageTableData,
} from "../Controller/TextToImageController.js";

import {
  textToAudio,
  AudioTableData,
  deleteAudio,
} from "../Controller/TextToAudioController.js";

import {
  editAudioFile,
  allEditAudio,
  deleteEditAudio,
} from "../Controller/EditAudioController.js";

import {
  SpeechToText,
  AllFileAudioText,
} from "../Controller/SpeechToTextController.js";

import {
  videoToTextController,
  getVideoToText,
} from "../Controller/videoToTextController.js";

import {
  ImageToText,
  getAllImagToTextUserData,
} from "../Controller/VisionController.js";

import {
  imageCaptionGenerate,
  captionImageDataList,
} from "../Controller/ImageCaptionController.js";

import {
  ImaginationImage,
  imaginationImageData,
} from "../Controller/ImaginationImageController.js";

import {
  AICodeGenerate,
  AiCodeList,
} from "../Controller/AICodeGenerateChat.js";

import { CodeGenerate, CodeList } from "../Controller/AICodeGenerate.js";

import {
  AIScratchCodeGenerate,
  aiScratchCodeList,
} from "../Controller/ScratchToCodeController.js";

import {
  aiReWriter,
  aiRewriterData,
} from "../Controller/AiReWriterController.js";

import {
  userChatImage,
  getAllMatchDataUser,
} from "../Controller/ChatAiController.js";

// Plugin Controllers
import {
  getAllPluginsUser,
  createPluginController,
  getAllPlugins,
  getPluginById,
  updatePlugin,
  deletePlugin,
  togglePluginActive,
  likePlugin,
  handlePluginDownload,
  createOrUpdateTrainedData,
  getUserTrainedList,
  deleteDownloadPlugin,
  updateDownloadPlugin,
  downloadPluginStatus,
} from "../Controller/pluginController.js";

// FAQ Controllers
import {
  createFaqInfo,
  getFaqInfoUser,
  getFaqInfoAdmin,
  showHideFaq,
  deleteFaqData,
  updateFaqAdmin,
} from "../Controller/FaqController.js";

// SMTP Controllers
import {
  createOrUpdateSmtpInfo,
  getSmtpInfo,
} from "../Controller/SmtpController.js";

// API Setting Controllers
import {
  createOpenAPI,
  getOpenAPIAdmin,
  getActiveAPIAdmin,
  updateApiStatusAdmin,
} from "../Controller/APISetting.js";

// Support Issue Controllers
import {
  createIssue,
  getAllIssues,
  updateSupportTicket,
  deleteIssue,
  getUserTokenList,
} from "../Controller/supportIssueController.js";

// Social Media Controllers
import {
  socialMediaCreate,
  readSocialMediaAdmin,
  showHideSocialMedia,
  deleteSocialMedia,
  getAllSocialMedia,
  updateSocialMediaAdmin,
} from "../Controller/SocialMediaController.js";

// Announcement Controllers
import {
  createAnnouncement,
  deleteAnnouncement,
  updateAnnouncement,
  getAnnouncementActive,
  getAllAnnouncements,
  publicAnnouncement,
} from "../Controller/announcementController.js";

// Affiliate Controllers
import {
  SaveAffiliateData,
  getAffiliateData,
} from "../Controller/AffiliateDataController.js";

// Live Chat Controllers
import {
  LiveChatAgentList,
  singleLiveChatAgent,
  deleteChatAgentByID,
  deleteSingleMessageByID,
  adminOpenChatAgent,
} from "../Controller/liveMasseChat.js";

// Visitor Tracking Controllers
import {
  handleVisitorTracking,
  getVisitorAnalytics,
  deleteVisitorRecord,
} from "../Controller/visitorTrackingController.js";

import {
  handleMainSIdeVisitorTracking,
  getMainSdeVisitorAnalytics,
  deleteMainSideVisitorRecord,
} from "../Controller/mainSideTrackingController.js";

// Widget Chatbot Controllers
import {
  createOrUpdateTheme,
  getWidgetUserTheme,
  getGlobalWidgetUserTheme,
} from "../Controller/widgetchatbotThemeController.js";

import { getChatHistory } from "../Controller/widgetChatManageController.js";

// User Dashboard Controllers
import { getAllUserDataDashboard } from "../Controller/userDashboardController.js";

// Training Data Controllers
import {
  createTrainingData,
  updateTrainingData,
  getActiveTrainingData,
  deleteTrainingData,
} from "../Controller/trainingData.controller.js";

// Tools Controllers
import { ChatWithTools } from "../Controller/toolsChat/ToolsChatController.js";
import ToolsController from "../Controller/toolsConnection/toolsConnection.js";

// Plagiarism Checker
import { CheckPlagiarism } from "../Controller/PlagiarismChecker.js";

// MCP Controllers
import {
  GoogleServiceAccount,
  getMcpServiceAccountInfo,
} from "../Controller/MCP/McpServerSetting.js";

import {
  savePersonalMCPGoogleDocIds,
  getPersonalMCPGoogleDocIds,
  updatePersonalMCPGoogleDocIds,
  deletePersonalMCPGoogleDocIds,
} from "../Controller/MCP/PersonalMcpSetupController.js";

import {
  AIEmailGenerate,
  saveSmartMailerSchedule,
  getSmartMailerSchedule,
  saveSmartMailerMCPGoogleDocIds,
  getSmartMailerMCPGoogleDocIds,
  updateSmartMailerMCPGoogleDocIds,
  deleteSmartMailerMCPGoogleDocIds,
  getSmartMailerHistory,
  mailerUpdateScheduleDatetime,
  deleteEmailHistory,
} from "../Controller/MCP/McpSmartMailer.js";

import EmailConfigController from "../Controller/MCP/EmailConfigController.js";

// ======================= Router Setup =======================
const router = express.Router();
const toolsController = new ToolsController();

// ======================= Authentication Routes =======================
router.post("/login-with-google-account", googleVerify, googleLogin);
router.post("/authRegistration", authRegistration);
router.post("/AuthLogin", authLogin);
router.post("/send-otp", verifyEmail);
router.post("/otp-verify", recoverVerifyOTP);
router.post("/recover-password", recoverRestPassword);
router.get("/totalPaidUserList/:searchKeyword", totalPaidUserList);
router.get("/getUserDetails", emailVerify, getUserDetails);
router.get("/totalLimit", totalLimit);

// ======================= Assistant Routes =======================
router.post(
  "/createAssistant",
  uploadAssistantImage.single("assistantIcon"),
  createAssistant
);
router.get("/assistantListAdmin", assistantListAdmin);
router.get("/premiumAssistantListAdmin", premiumAssistantListAdmin);
router.get("/vipAssistantListAdmin", vipAssistantListAdmin);
router.get("/getAllAssistantUser", getAllAssistantUser);
router.post("/updateAssistantPosition", updateAssistantPositionInDB);
router.post("/showHideAssistant", showHideAssistant);
router.post("/getEditAssistantAdvanceModel", getEditAssistantAdvanceModel);
router.post("/updateAssistant", updateAssistantData);
router.post("/deleteAssistant/:id", deleteAssistant);
router.post("/chat-openai-assistant-bot", emailVerify, chatWithOpenAI);

// ======================= Template Routes =======================
router.post("/createTemplate", createTemplate);
router.get("/templateListAdmin", templateListAdmin);
router.post("/showHideTemplate", showHideTemplate);
router.post("/updateTemplate", updateTemplateData);
router.post("/deleteTemplate/:id", deleteTemplate);

// ======================= Package Routes =======================
router.post("/createPackage", createPackage);
router.get("/package-list", createPackageList);
router.get("/readPackageListAdmin", getPackageListAdmin);
router.put("/update-package-data/:id", updatePackage);
router.post("/showHidePackage", showHidePackage);
router.delete("/packageDelete/:id", packageDelete);

// ======================= Blog Routes =======================
router.post(
  "/crateBlog",
  blogImageUpload.fields([
    { name: "thumbnail", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  createBlog
);
router.post(
  "/updateBlogData",
  blogImageUpload.fields([
    { name: "thumbnail", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  updateBlogData
);
router.post(
  "/uploadBlogImage",
  blogImageUpload.single("image"),
  uploadBlogImage
);
router.post("/removeBlogImage", removeBlogImageController);
router.get("/read-blog", readBlogDataAll);
router.get("/blogList/:searchKeyword", blogList);
router.post("/showHideBlog", showHideBlog);
router.delete("/deleteBlog/:id", deleteBlog);
router.post("/activateBlogPlugin", activateBlogPlugin);

// ======================= Payment Routes =======================
router.post("/payment-checkout-stripe", stripeMethod);
router.get("/getStripeDataAdmin", getStripeDataAdmin);
router.get("/get-all-order-history", getAllOrderHistory);
router.get("/orderList", orderList);
router.post("/updateConformData", updateConformData);

// ======================= Text to Image Routes =======================
router.post("/text-to-image-generator", deCodeEmail, TextToImageController);
router.get("/get-text-to-img-list", emailVerify, GetTextToImageList);
router.get("/allimagetabledata", emailVerify, AllImageTableData);

// ======================= Text to Audio Routes =======================
router.post("/text-to-audio", deCodeEmail, textToAudio);
router.get("/audio-table-data", emailVerify, AudioTableData);
router.delete("/delete-audio/:id", deleteAudio);

// ======================= Edit Audio Routes =======================
router.post(
  "/audio-edit-file",
  EditAudioUP.single("audioFile"),
  deCodeEmail,
  editAudioFile
);
router.get("/all-edit-audio", emailVerify, allEditAudio);
router.delete("/delete-edit-audio/:id", deleteEditAudio);

// ======================= Speech to Text Routes =======================
router.post(
  "/speech-to-text",
  uploadAudio.single("audio"),
  deCodeEmail,
  SpeechToText
);
router.get("/get-all-file-audio-text", emailVerify, AllFileAudioText);

// ======================= Video to Text Routes =======================
router.post(
  "/video-text-convert",
  videoToText,
  deCodeEmail,
  videoToTextController
);
router.get("/get-video-to-text", emailVerify, getVideoToText);

// ======================= Vision AI (Image to Text) Routes =======================
router.post(
  "/img-to-text",
  visionImageUpload.single("image"),
  deCodeEmail,
  ImageToText
);
router.get("/get-img-to-text-data", emailVerify, getAllImagToTextUserData);

// ======================= Image Caption Routes =======================
router.post(
  "/image-description-make",
  uploadMiddlewares.descriptionImage.single("image"),
  deCodeEmail,
  imageCaptionGenerate
);
router.get("/get-distortion-data-list", emailVerify, captionImageDataList);

// ======================= Imagination Image Routes =======================
router.post(
  "/imagination-ImageMake",
  uploadMiddlewares.imaginationFile.single("image"),
  deCodeEmail,
  ImaginationImage
);
router.get("/get-imagination-image-data", emailVerify, imaginationImageData);

// ======================= AI Code Generation Routes =======================
router.post("/ai-code-generate", deCodeEmail, AICodeGenerate);
router.get("/AiCodeList", emailVerify, AiCodeList);
router.post("/code-generate", deCodeEmail, CodeGenerate);
router.get("/code-list", emailVerify, CodeList);

// ======================= UI/UX Code Generation Routes =======================
router.post(
  "/ui-ux-code-generate",
  uploadMiddlewares.scratchImage.single("image"),
  deCodeEmail,
  AIScratchCodeGenerate
);
router.get("/get-ui-ux-code-list", emailVerify, aiScratchCodeList);

// ======================= AI Rewriter Routes =======================
router.post("/aiReWriter", deCodeEmail, aiReWriter);
router.get("/get-ai-rewrite-data", emailVerify, aiRewriterData);

// ======================= Chat Image Routes =======================
router.post("/chat-image-generate", deCodeEmail, userChatImage);
router.get("/get-all-chatting-img-data", emailVerify, getAllMatchDataUser);

// ======================= Plugin Routes =======================
router.post(
  "/createPlugin",
  uploadAssistantImage.single("image"),
  createPluginController
);
router.get("/pluginsList", getAllPlugins);
router.get("/all-plugins-user", getAllPluginsUser);
router.get("/plugins-list-single/:id", getPluginById);
router.put(
  "/update-plugin-data/:id",
  uploadAssistantImage.single("image"),
  updatePlugin
);
router.delete("/delete-plugins/:id", deletePlugin);
router.patch("/active-plugin/:id/toggle", togglePluginActive);
router.put("/plugin-like/:pluginId", likePlugin);
router.post("/plugin-download", handlePluginDownload);
router.post("/create-trined", createOrUpdateTrainedData);
router.get("/user-trined-list", getUserTrainedList);
router.delete("/delete-download-plugins/:id", deleteDownloadPlugin);
router.put("/update-download-plugin-data/:id", updateDownloadPlugin);
router.patch("/status-download-plugin/:id/toggle", downloadPluginStatus);

// ======================= FAQ Routes =======================
router.post("/faqDataCreate", createFaqInfo);
router.get("/getFaqDataUser", getFaqInfoUser);
router.get("/getFaqDataAdmin", getFaqInfoAdmin);
router.post("/updateFaqAdmin", updateFaqAdmin);
router.post("/deleteFaqData/:id", deleteFaqData);
router.post("/showHideFaq", showHideFaq);

// ======================= SMTP Routes =======================
router.post("/createSmtpInfo", createOrUpdateSmtpInfo);
router.get("/getSmtpData", getSmtpInfo);

// ======================= API Setting Routes =======================
router.post("/create-open-api", createOpenAPI);
router.get("/get-open-api", getOpenAPIAdmin);
router.get("/get-active-api-admin", getActiveAPIAdmin);
router.post("/update-api-status-ai", updateApiStatusAdmin);

// ======================= Support Issue Routes =======================
router.post("/createIssue", createIssue);
router.get("/getallsupportissues", getAllIssues);
router.get("/getusertokenlist/:email", getUserTokenList);
router.put("/update-token-status", updateSupportTicket);
router.delete("/deleteissue/:id", deleteIssue);

// ======================= Social Media Routes =======================
router.post("/socialMediaCreate", socialMediaCreate);
router.post("/updateSocialMediaAdmin", updateSocialMediaAdmin);
router.get("/getAllSocialMedia", getAllSocialMedia);
router.get("/readSocialMediaAdmin", readSocialMediaAdmin);
router.delete("/deleteSocialMedia/:ticketID", deleteSocialMedia);
router.post("/showHideSocialMedia", showHideSocialMedia);

// ======================= Announcement Routes =======================
router.post("/createAnnouncement", createAnnouncement);
router.post("/update-status", publicAnnouncement);
router.get("/announcements", getAllAnnouncements);
router.get("/active-announcement", getAnnouncementActive);
router.put("/update-announcement/:id", updateAnnouncement);
router.delete("/delete-announcement/:id", deleteAnnouncement);

// ======================= Affiliate Routes =======================
router.post("/saveAffiliateData", SaveAffiliateData);
router.get("/getAffiliateData", getAffiliateData);

// ======================= Live Chat Routes =======================
router.get("/liveChatAgentList", LiveChatAgentList);
router.get("/singleLiveChatAgent", singleLiveChatAgent);
router.delete("/chat-agent/:id", deleteChatAgentByID);
router.delete("/chat-agent/message/:messageId", deleteSingleMessageByID);
router.post("/admin-open-chat-agent", adminOpenChatAgent);

// ======================= Visitor Tracking Routes =======================
router.post("/visitor-tracking", handleVisitorTracking);
router.get("/get-tracking-data", getVisitorAnalytics);
router.delete("/delete-visitor-record/:id", deleteVisitorRecord);

router.post(
  "/handle-main-side-visitor-tracking",
  handleMainSIdeVisitorTracking
);
router.get("/get-main-side-visitor-analytics", getMainSdeVisitorAnalytics);
router.delete(
  "/delete-main-side-visitor-record/:id",
  deleteMainSideVisitorRecord
);

// ======================= Widget Chatbot Routes =======================
router.post(
  "/customize-chatbot-theme",
  widgetChatbotImage.fields([
    { name: "logo", maxCount: 1 },
    { name: "chatLauncherIcon", maxCount: 1 },
  ]),
  createOrUpdateTheme
);
router.get("/get-widget-user-theme/:id", getWidgetUserTheme);
router.get("/get-Global-Widget-User-Theme/:domain", getGlobalWidgetUserTheme);
router.get("/get-widget-cat-data", getChatHistory);

// ======================= User Dashboard Routes =======================
router.get(
  "/get-all-user-generated-data",
  emailVerify,
  getAllUserDataDashboard
);

// ======================= Training Data Routes =======================
router.post(
  "/createTrainingData",
  uploadMiddleware.single("file"),
  createTrainingData
);
router.put(
  "/update-training-data/:id",
  uploadMiddleware.single("file"),
  updateTrainingData
);
router.get("/getVectorData", getActiveTrainingData);
router.delete("/delete-vector-data/:id", deleteTrainingData);

// ======================= Tools Routes =======================
router.post("/chatWithTools", ChatWithTools);
router.get(
  "/usersConnectedTools",
  toolsController.userConnectedTools.bind(toolsController)
);
router.get("/all-tools", toolsController.getAllTools.bind(toolsController));
router.get(
  "/get-connected-tools",
  toolsController.getAllAuthConnectedTools.bind(toolsController)
);
router.post(
  "/initiateConnection",
  toolsController.initiateConnection.bind(toolsController)
);
router.post(
  "/get-connected-status/:userId/:connectionId",
  toolsController.getConnectionStatus.bind(toolsController)
);
router.get(
  "/get-connected-status/:userId/:connectionId",
  toolsController.getConnectionStatus.bind(toolsController)
);
router.get(
  "/getActiveAllData/:userId",
  toolsController.getActiveAllData.bind(toolsController)
);
router.patch(
  "/toggle-connection-status",
  toolsController.toggleConnectionStatus.bind(toolsController)
);

// ======================= Email Config Routes =======================
router.post("/email-config", EmailConfigController.createOrUpdateEmailConfig);
router.get("/email-config/:userId", EmailConfigController.getEmailConfig);

// ======================= Plagiarism Checker Routes =======================
router.post("/check-plagiarism", CheckPlagiarism);

// ======================= MCP Server Configuration Routes =======================
router.post("/google-service-account", GoogleServiceAccount);
router.get(
  "/get-mcp-server-configuration-data",
  emailVerify,
  getMcpServiceAccountInfo
);

// ======================= Personal MCP Data Analysis Routes =======================
router.post(
  "/google-personal-doc-id",
  deCodeEmail,
  savePersonalMCPGoogleDocIds
);
router.get(
  "/get-google-personal-doc-id",
  emailVerify,
  getPersonalMCPGoogleDocIds
);
router.put(
  "/update-google-personal-doc-id",
  emailVerify,
  updatePersonalMCPGoogleDocIds
);
router.post(
  "/delete-google-personal-doc-id",
  emailVerify,
  deletePersonalMCPGoogleDocIds
);

// ======================= Smart Mailer MCP Routes =======================
router.post(
  "/save-google-excel-id",
  deCodeEmail,
  saveSmartMailerMCPGoogleDocIds
);
router.get("/get-google-excel-id", emailVerify, getSmartMailerMCPGoogleDocIds);
router.put(
  "/update-google-excel-id",
  emailVerify,
  updateSmartMailerMCPGoogleDocIds
);
router.post(
  "/delete-google-excel-id",
  emailVerify,
  deleteSmartMailerMCPGoogleDocIds
);

router.post("/generate-email", AIEmailGenerate);
router.post("/smart-mailer-schedule", saveSmartMailerSchedule);
router.get("/get-smart-mailer-schedule/:id", getSmartMailerSchedule);
router.put(
  "/mailer-update-schedule-datetime/:id",
  mailerUpdateScheduleDatetime
);
router.delete("/delete-email-history/:id", deleteEmailHistory);
router.get("/get-smart-mailer-history/:id", getSmartMailerHistory);

export default router;
