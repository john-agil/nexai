import pluginAgentModel from "../DataModel/pluginAgentModel.js";
import userModel from "../DataModel/AuthDataModel.js";
import pluginDownloadDataModel from "../DataModel/pluginDownloadAgent.js";
import JSZip from "jszip";
import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config();

export const createPluginController = async (req, res) => {
  try {
    const {
      chatbotName,
      frontedUrl,
      backendUrl,
      shortTitle,
      targetPlatform,
      active,
      iconData,
    } = req.body;
    const coverImage = req.file?.path;
    const plugin = new pluginAgentModel({
      frontedUrl,
      backendUrl,
      chatbotName,
      shortTitle,
      targetPlatform,
      active,
      iconData,
      imageUrl: coverImage || "",
    });

    const savedPlugin = await plugin.save();

    return res
      .status(201)
      .json({ message: "Plugin created successfully", data: savedPlugin });
  } catch (error) {
    console.error("Create Plugin Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// Read All Plugins
export const getAllPlugins = async (req, res) => {
  try {
    const plugins = await pluginAgentModel.find();
    return res.status(200).json({
      success: true,
      data: plugins,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch plugins",
      error: error.message,
    });
  }
};

// Read All Plugins
export const getAllPluginsUser = async (req, res) => {
  try {
    const plugins = await pluginAgentModel.find({ active: "true" });
    return res.status(200).json({
      success: true,
      data: plugins,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch plugins",
      error: error.message,
    });
  }
};

// Read Single Plugin by ID
export const getPluginById = async (req, res) => {
  try {
    const plugin = await pluginAgentModel.findById(req.params.id);

    if (!plugin) {
      return res.status(404).json({
        success: false,
        message: "Plugin not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: plugin,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Error retrieving plugin",
      error: error.message,
    });
  }
};

export const updatePlugin = async (req, res) => {
  const { id } = req.params;
  const {
    chatbotName,
    shortTitle,
    targetPlatform,
    active,
    iconData,
    frontedUrl,
    backendUrl,
  } = req.body;

  const updateFields = {
    chatbotName,
    shortTitle,
    targetPlatform,
    active: active === "true" || active === true,
    iconData,
    frontedUrl,
    backendUrl,
  };

  // If image uploaded (using disk storage)
  if (req.file) {
    updateFields.imageUrl = req.file.path;
  }

  try {
    const updatedPlugin = await pluginAgentModel.findByIdAndUpdate(
      id,
      updateFields,
      {
        new: true,
      }
    );

    if (!updatedPlugin) {
      return res.status(404).json({
        success: false,
        message: "Plugin not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Plugin updated successfully",
      data: updatedPlugin,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update plugin",
      error: error.message,
    });
  }
};

export const deletePlugin = async (req, res) => {
  try {
    const deleted = await pluginAgentModel.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Plugin not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Plugin deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete plugin",
      error: error.message,
    });
  }
};

export const togglePluginActive = async (req, res) => {
  try {
    const { id } = req.params;

    const plugin = await pluginAgentModel.findById(id);
    if (!plugin) {
      return res.status(404).json({
        success: false,
        message: "Plugin not found",
      });
    }

    plugin.active = !plugin.active;
    await plugin.save();

    return res.status(200).json({
      success: true,
      message: `Plugin is now ${plugin.active ? "active" : "inactive"}`,
      data: plugin,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to toggle plugin status",
      error: error.message,
    });
  }
};

// controllers/pluginController.js
export const likePlugin = async (req, res) => {
  const { pluginId } = req.params;
  const { userId } = req.body;

  if (!userId) return res.status(400).json({ message: "User ID required" });

  try {
    const plugin = await pluginAgentModel.findById(pluginId);
    if (!plugin) return res.status(404).json({ message: "Plugin not found" });

    if (!plugin.likedBy) plugin.likedBy = [];

    const hasLiked = plugin.likedBy.includes(userId);

    if (hasLiked) {
      plugin.likePlugin -= 1;
      plugin.likedBy = plugin.likedBy.filter((id) => id !== userId);
    } else {
      plugin.likePlugin += 1;
      plugin.likedBy.push(userId);
    }

    await plugin.save();

    res.status(200).json({
      success: true,
      likes: plugin.likePlugin,
      likedByUser: !hasLiked,
    });
  } catch (error) {
    res.status(500).json({ message: "Error updating likes", error });
  }
};

export const handlePluginDownload = async (req, res) => {
  try {
    const { userId, pluginId, targetPlatform } = req.body;
    const plugin = await pluginAgentModel.findById(pluginId);
    const user = await userModel.findById(userId);

    if (!plugin || !user) {
      return res.status(404).json({ error: "Plugin or user not found" });
    }

    const effectivePlatform = (
      targetPlatform ||
      plugin.targetPlatform ||
      "default"
    ).toLowerCase();
    const todayKey = new Date().toISOString().slice(0, 10);
    const alreadyDownloadedToday = await pluginDownloadDataModel.findOne({
      agentId: pluginId,
      userEmail: user.email,
      downloadedDate: todayKey,
    });

    if (!alreadyDownloadedToday) {
      const alreadyDownloadedOnce = await pluginDownloadDataModel.findOne({
        agentId: pluginId,
        userEmail: user.email,
      });

      if (!alreadyDownloadedOnce) {
        plugin.downloadPlugin = (plugin.downloadPlugin || 0) + 1;
      }
      plugin.downloadHistory = plugin.downloadHistory || new Map();
      const todayCount = plugin.downloadHistory.get(todayKey) || 0;
      plugin.downloadHistory.set(todayKey, todayCount + 1);

      await plugin.save();
      await pluginDownloadDataModel.create({
        agentId: plugin._id,
        targetPlatform: effectivePlatform,
        userName: user.name,
        userEmail: user.email,
        userId: user._id,
        downloadedDate: todayKey,
      });
    }

    const fullWidgetUrl = `${plugin.frontedUrl}/widget`;
    const trackingApiUrl = `${plugin.backendUrl}/v02/visitor-tracking`;

    const widgetJS = `
document.addEventListener('DOMContentLoaded', () => {
  let visitStartTime = Date.now();
  let sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  let isActive = true;
  let lastActivityTime = Date.now();

  async function getVisitorIP() {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      return 'unknown';
    }
  }
  
  async function sendTrackingData(eventType, additionalData = {}) {
    try {
      const visitorIP = await getVisitorIP();
      const trackingData = {
        pluginId: '${pluginId}',
        sessionId: sessionId,
        eventType: eventType,
        timestamp: new Date().toISOString(),
        visitorIP: visitorIP,
        timeSpent: Math.floor((Date.now() - visitStartTime) / 1000),
        userAgent: navigator.userAgent,
        language: navigator.language,
        platform: navigator.platform,
        domain: window.location.hostname,
        ...additionalData
      };

      await fetch('${trackingApiUrl}', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trackingData),
        mode: 'cors'
      });
    } catch (error) {
      console.warn('Tracking failed:', error);
    }
  }
  
  function handleVisibilityChange() {
    if (document.hidden) {
      isActive = false;
      sendTrackingData('page_hidden');
    } else {
      isActive = true;
      lastActivityTime = Date.now();
      sendTrackingData('page_visible');
    }
  }

  function trackActivity() {
    if (isActive) lastActivityTime = Date.now();
  }

  setInterval(() => {
    if (isActive && (Date.now() - lastActivityTime) < 30000) {
      sendTrackingData('heartbeat');
    }
  }, 30000);

  window.addEventListener('beforeunload', () => {
    sendTrackingData('visit_end');
  });

  // Create widget
  const iframeWrapper = document.createElement('div');
  iframeWrapper.style.cssText = 'position:fixed;bottom:20px;right:20px;width:400px;height:700px;border-radius:12px;z-index:9999;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.15);';

  const iframe = document.createElement('iframe');
  iframe.src = '${fullWidgetUrl}';
  iframe.style.cssText = 'width:100%;height:100%;border:none;background:transparent;';
  
  iframe.onload = () => {
    sendTrackingData('widget_loaded');
    try {
      iframe.contentWindow.postMessage({
        type: 'PARENT_DOMAIN_RESPONSE',
        domain: window.location.hostname
      }, '*');
    } catch (e) {}
  };

  window.addEventListener('message', (event) => {
    if (event.data?.type === 'GET_PARENT_DOMAIN') {
      try {
        event.source.postMessage({
          type: 'PARENT_DOMAIN_RESPONSE',
          domain: window.location.hostname
        }, '*');
      } catch (e) {}
    }
  });

  document.addEventListener('visibilitychange', handleVisibilityChange);
  ['mousemove', 'keydown', 'scroll', 'click'].forEach(event => {
    document.addEventListener(event, trackActivity);
  });

  iframeWrapper.appendChild(iframe);
  document.body.appendChild(iframeWrapper);
  sendTrackingData('visit_start');
});
`;

    if (effectivePlatform === "wordpress") {
      const zip = new JSZip();
      const phpCode = `<?php
/**
 * Plugin Name: SmartAI Chatbot WP Plugin
 * Description: Embeds your SmartAI chatbot with visitor tracking.
 * Version: 1.0.0
 * Author: nexAI-Team
 */

if (!defined('ABSPATH')) exit;

function smartai_enqueue_chatbot_script() {
    wp_enqueue_script('smartai-chatbot-loader', plugin_dir_url(__FILE__) . 'js/chatbot-loader.js', array(), '1.0.0', true);
}
add_action('wp_footer', 'smartai_enqueue_chatbot_script');
?>`;

      zip.file("smartai-chatbot.php", phpCode);
      zip.folder("js").file("chatbot-loader.js", widgetJS);
      const buffer = await zip.generateAsync({ type: "nodebuffer" });

      res.set({
        "Content-Disposition": `attachment; filename=smartai-chatbot-${effectivePlatform}.zip`,
        "Content-Type": "application/zip",
      });
      return res.status(200).send(buffer);
    }

    const zip = new JSZip();
    const indexHtml = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>SmartAI Chatbot</title></head>
<body>
<h1>SmartAI Chatbot - ${plugin.chatbotName}</h1>
<p>User: ${user.name}</p>
<script type="module">${widgetJS}</script>
</body></html>`;

    const embedCode = `Copy this code before </body> tag:
<script type="module">${widgetJS}</script>`;

    zip.file("index.html", indexHtml);
    zip.file("embed-code.txt", embedCode);
    const buffer = await zip.generateAsync({ type: "nodebuffer" });

    res.set({
      "Content-Disposition": `attachment; filename=smartai-chatbot-${effectivePlatform}.zip`,
      "Content-Type": "application/zip",
    });
    return res.status(200).send(buffer);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getUserTrainedList = async (req, res) => {
  const { userEmail } = req.query;

  if (!userEmail) {
    return res.status(400).json({ message: "userEmail is required" });
  }

  try {
    const userPlugins = await pluginDownloadDataModel.find({ userEmail });

    const sanitizedPlugins = userPlugins.map((doc) => {
      const obj = doc.toObject();
      obj.agentTrainedData = obj.agentTrainedData.map((agent) => {
        const { serviceAccountJson, ...rest } = agent;
        return rest;
      });
      return obj;
    });

    res.status(200).json({ data: sanitizedPlugins });
  } catch (error) {
    console.error("Plugin fetch error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

const WIDGET_SECRET = process.env.WIDGET_SECRET || "default_secret";

const hashDomain = (domain) => {
  return crypto
    .createHmac("sha256", WIDGET_SECRET)
    .update(domain)
    .digest("hex");
};

export const createOrUpdateTrainedData = async (req, res) => {
  try {
    const {
      userId,
      agentId,
      chatbotName,
      domainName,
      targetPlatform,
      active,
      googleDocIds,
    } = req.body;

    const user = await userModel.findById(userId);
    const agent = await pluginAgentModel.findById(agentId);

    if (!user || !agent) {
      return res.status(404).json({ message: "User or Agent not found" });
    }

    const existingEntry = await pluginDownloadDataModel.findOne({
      agentId,
      userEmail: user.email,
    });

    const newData = {
      chatbotName,
      domainName,
      hasDomain: hashDomain(domainName),
      targetPlatform,
      active,
      googleDocIds: googleDocIds || [],
      createDate: new Date(),
      lastUpdated: new Date(),
    };

    if (existingEntry) {
      if (!Array.isArray(existingEntry.agentTrainedData)) {
        existingEntry.agentTrainedData = [];
      }

      const index = existingEntry.agentTrainedData.findIndex(
        (item) =>
          item.domainName &&
          item.domainName.toLowerCase().trim() ===
            domainName.toLowerCase().trim()
      );

      if (index !== -1) {
        existingEntry.agentTrainedData[index] = {
          ...existingEntry.agentTrainedData[index],
          ...newData,
        };
      } else {
        existingEntry.agentTrainedData.push(newData);
      }

      await existingEntry.save();
      return res
        .status(200)
        .json({ message: "Updated plugin data", data: existingEntry });
    }

    // Create new entry
    const newPluginData = new pluginDownloadDataModel({
      agentId,
      userId,
      userEmail: user.email,
      targetPlatform: agent.targetPlatform,
      agentTrainedData: [newData],
    });

    await newPluginData.save();
    return res
      .status(201)
      .json({ message: "Created new plugin data", data: newPluginData });
  } catch (error) {
    console.error("Create/Update Error:", error);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateDownloadPlugin = async (req, res) => {
  const { id } = req.params;
  const { chatbotName, domainName, targetPlatform, active, googleDocIds } =
    req.body;

  try {
    // Update the specific item in the agentTrainedData array
    const result = await pluginDownloadDataModel.updateOne(
      { "agentTrainedData._id": id },
      {
        $set: {
          "agentTrainedData.$.chatbotName": chatbotName,
          "agentTrainedData.$.domainName": domainName,
          "agentTrainedData.$.targetPlatform": targetPlatform,
          "agentTrainedData.$.active": active,
          "agentTrainedData.$.googleDocIds": googleDocIds || [],
          "agentTrainedData.$.lastUpdated": new Date(),
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res
        .status(404)
        .json({ message: "Plugin data not found or unchanged." });
    }

    return res.status(200).json({ message: "Plugin updated successfully." });
  } catch (error) {
    console.error("Error updating plugin:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};

export const deleteDownloadPlugin = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pluginDownloadDataModel.updateOne(
      { "agentTrainedData._id": id },
      {
        $pull: {
          agentTrainedData: { _id: id },
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res
        .status(404)
        .json({ message: "No matching data found to delete." });
    }

    return res
      .status(200)
      .json({ message: "Trained plugin data deleted successfully." });
  } catch (error) {
    console.error("Error deleting trained data:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};

export const downloadPluginStatus = async (req, res) => {
  const { id } = req.params;
  const { active } = req.body;

  try {
    const parentDoc = await pluginDownloadDataModel.findOne({
      "agentTrainedData._id": id,
    });

    if (!parentDoc) {
      return res.status(404).json({
        message: "Plugin data not found or agentTrainedData is missing.",
      });
    }

    const result = await pluginDownloadDataModel.updateOne(
      { "agentTrainedData._id": id },
      {
        $set: {
          "agentTrainedData.$[elem].active": active,
        },
      },
      {
        arrayFilters: [{ "elem._id": id }],
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        message: "Plugin not updated. Maybe already in desired state.",
      });
    }

    return res.status(200).json({
      message: `Plugin status updated to ${active ? "active" : "inactive"}`,
    });
  } catch (error) {
    console.error("Failed to toggle active status:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};

export default {
  createPluginController,
  getAllPlugins,
  getPluginById,
  updatePlugin,
  deletePlugin,
  togglePluginActive,
  getAllPluginsUser,
  likePlugin,
  handlePluginDownload,
  createOrUpdateTrainedData,
  getUserTrainedList,
  deleteDownloadPlugin,
  updateDownloadPlugin,
  downloadPluginStatus,
};
