import { Composio } from "@composio/core";
import axios from "axios";
import UserToolsKitAuthConfig from "../../DataModel/toolsConnection/UserConnection.js";

// ✅ Simple in-memory cache
const cache = new Map();
const CACHE_TTL = 1 * 24 * 60 * 60 * 1000;

class ToolsConnectionController {
  constructor() {
    this.composio = new Composio({
      apiKey: process.env.COMPOSIO_API_KEY,
    });
    this.apiKey = process.env.COMPOSIO_API_KEY;
    this.baseURL = "https://backend.composio.dev/api/v3";
    this.cacheKey = "allTools";
  }

  async userConnectedTools(req, res) {
    const { userId, authConfigId, authConfigIds } = req.query;

    if (!userId) {
      return res
        .status(400)
        .json({ success: false, message: "userId is required" });
    }

    let authConfigIdsArray = [];
    if (authConfigIds) {
      authConfigIdsArray = authConfigIds.split(",").map((id) => id.trim());
    } else if (authConfigId) {
      authConfigIdsArray = [authConfigId];
    } else {
      return res.status(400).json({
        success: false,
        message: "authConfigId or authConfigIds is required",
      });
    }

    try {
      const response = await axios.get(`${this.baseURL}/connected_accounts`, {
        headers: {
          "x-api-key": this.apiKey,
          "Content-Type": "application/json",
        },
        params: {
          user_id: userId,
          auth_config_ids: authConfigIdsArray.join(","),
        },
      });

      const connectedAccounts = response.data.items || [];

      // ✅ Save to DB
      if (connectedAccounts.length > 0) {
        const authConfigs = connectedAccounts.map((acc) => ({
          id: acc.id,
          toolkitName: acc.toolkit?.slug || "",
          connectedAccountId: acc.id,
          connectionStatus: acc.status?.toLowerCase() || "inactive",
          token: acc.data?.access_token || "",
          authConfigId: acc.auth_config?.id || "",
        }));

        await UserToolsKitAuthConfig.findOneAndUpdate(
          { userId },
          { userId, authConfigs, updatedAt: new Date() },
          { upsert: true, new: true }
        );
      }

      // Single authConfigId response
      if (authConfigId && !authConfigIds) {
        const matchedAccount = connectedAccounts.find(
          (acc) =>
            acc.user_id === userId &&
            acc.auth_config?.id === authConfigId &&
            acc.status?.toUpperCase() === "ACTIVE"
        );

        if (!matchedAccount) {
          return res.status(200).json({
            success: true,
            status: "inactive",
            data: null,
            message: "No active connection found",
          });
        }

        return res.status(200).json({
          success: true,
          status: "active",
          data: matchedAccount,
          message: "Connection is active",
        });
      }

      // Multiple authConfigIds response
      const activeConnections = connectedAccounts
        .filter(
          (acc) =>
            acc.user_id === userId &&
            authConfigIdsArray.includes(acc.auth_config?.id) &&
            acc.status?.toUpperCase() === "ACTIVE"
        )
        .map((acc) => ({
          authConfigId: acc.auth_config?.id,
          appName: acc.toolkit?.slug,
          toolkitSlug: acc.toolkit?.slug,
          accountId: acc.id,
          status: acc.status,
        }));

      return res.status(200).json({
        success: true,
        data: activeConnections,
        total: activeConnections.length,
        message: `Found ${activeConnections.length} active connections`,
      });
    } catch (error) {
      console.error("Error:", error.message);

      if (
        error.response?.status === 404 ||
        error.response?.data?.items?.length === 0
      ) {
        return res.status(200).json({
          success: true,
          status: authConfigId ? "inactive" : undefined,
          data: authConfigId ? null : [],
          total: authConfigIds ? 0 : undefined,
          message: authConfigId
            ? "No connection found"
            : "No active connections",
        });
      }

      res.status(error.response?.status || 500).json({
        success: false,
        message: "Failed to check connection status",
        error: error.response?.data || error.message,
      });
    }
  }

  async getAllAuthConnectedTools(req, res) {
    const limit = parseInt(req.query.limit) || 50;

    try {
      const cacheKey = `authConfigs_limit_${limit}`;

      const cached = cache.get(cacheKey);
      if (cached && Date.now() < cached.expiry) {
        return res.status(200).json({
          success: true,
          data: cached.data,
          message: "Auth configs retrieved successfully (from cache)",
        });
      }

      const response = await axios.get(`${this.baseURL}/auth_configs`, {
        headers: {
          "x-api-key": this.apiKey,
          "Content-Type": "application/json",
        },
        params: { limit },
      });

      // ✅ Cache the data
      cache.set(cacheKey, {
        data: response.data,
        expiry: Date.now() + CACHE_TTL,
      });

      res.status(200).json({
        success: true,
        data: response.data,
        message: "Auth configs retrieved successfully",
      });
    } catch (error) {
      res.status(error.response?.status || 500).json({
        success: false,
        message: "Failed to fetch auth configs",
        error: error.response?.data || error.message,
      });
    }
  }

  async getAllTools(req, res) {
    try {
      // Check cache
      const cached = cache.get(this.cacheKey);
      if (cached && Date.now() < cached.expiry) {
        return res.status(200).json({
          success: true,
          data: cached.data,
          message: "All tools retrieved successfully",
        });
      }

      // Fetch from API
      const response = await axios.get(`${this.baseURL}/toolkits`, {
        headers: {
          "x-api-key": this.apiKey,
          "Content-Type": "application/json",
        },
      });

      // Save to cache
      cache.set(this.cacheKey, {
        data: response.data,
        expiry: Date.now() + CACHE_TTL,
      });

      res.status(200).json({
        success: true,
        data: response.data,
        message: "All tools retrieved successfully",
      });
    } catch (error) {
      res.status(error.response?.status || 500).json({
        success: false,
        message: "Failed to fetch tools",
        error: error.response?.data || error.message,
      });
    }
  }

  async initiateConnection(req, res) {
    try {
      const { userId, authConfigId } = req.body;

      if (!userId || !authConfigId) {
        return res.status(400).json({
          success: false,
          message: "User ID and authConfigId are required",
        });
      }

      const response = await axios.post(
        `${this.baseURL}/connected_accounts`,
        {
          auth_config: {
            id: authConfigId,
          },
          connection: {
            user_id: userId,
          },
        },
        {
          headers: {
            "x-api-key": this.apiKey,
            "Content-Type": "application/json",
          },
        }
      );

      const data = response.data;

      res.status(200).json({
        success: true,
        redirectUrl: data.redirectUrl || data.redirect_url,
        connectedAccountId: data.id,
        message: "Please complete OAuth in browser",
      });
    } catch (error) {
      console.error("Error initiating connection:", error);
      res.status(error.response?.status || 500).json({
        success: false,
        message: "Failed to initiate connection",
        error: error.response?.data || error.message,
      });
    }
  }

  async getConnectionStatus(req, res) {
    try {
      const { userId, connectionId } = req.params;
      const response = await axios.get(
        `${this.baseURL}/connected_accounts/${connectionId}`,
        {
          headers: { "x-api-key": this.apiKey },
        }
      );

      const data = await UserToolsKitAuthConfig.findOneAndUpdate(
        { userId },
        {
          $push: {
            authConfigs: {
              id: response.id,
              toolkitName: response.data.toolkit.slug,
              connectedAccountId: response.data.id,
              connectionStatus: response.data.status,
              token: response.data.data?.access_token,
            },
          },
        },
        { upsert: true, new: true }
      );

      res.status(200).json({
        success: true,
        data,
        message: "Connection status saved and retrieved successfully",
      });
    } catch (error) {
      res.status(error.response?.status || 500).json({
        success: false,
        message: "Failed to retrieve connection status",
        error: error.response?.data || error.message,
      });
    }
  }

  async getActiveAllData(req, res) {
    try {
      const { userId } = req.params;

      const data = await UserToolsKitAuthConfig.findOne({ userId });

      if (!data) {
        return res.status(404).json({
          success: false,
          message: "No active data found",
        });
      }

      res.status(200).json({
        success: true,
        data,
        message: "Active data retrieved successfully",
      });
    } catch (error) {
      res.status(error.response?.status || 500).json({
        success: false,
        message: "Failed to retrieve active data",
        error: error.response?.data || error.message,
      });
    }
  }

  async toggleConnectionStatus(req, res) {
    try {
      const { connectedAccountId, isEnabled } = req.body;
      console.log("Toggle request:", { connectedAccountId, isEnabled });

      if (!connectedAccountId || typeof isEnabled !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "Connected Account ID and isEnabled (boolean) are required",
        });
      }

      // Update status via Composio API
      const response = await fetch(
        `https://backend.composio.dev/api/v3/connected_accounts/${connectedAccountId}/status`,
        {
          method: "PATCH",
          headers: {
            "x-api-key": this.apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            enabled: isEnabled,
          }),
        }
      );

      // Check if the API call was successful
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Composio API error: ${JSON.stringify(errorData)}`);
      }

      const composioResponse = await response.json();
      res.status(200).json({
        success: true,
        data: {
          enabled: isEnabled,
          status: composioResponse.connectionStatus,
        },
        message: `Connection ${
          isEnabled ? "enabled" : "disabled"
        } successfully`,
      });
    } catch (error) {
      console.error("Error in toggleConnectionStatus:", error);

      res.status(500).json({
        success: false,
        message: "Failed to toggle connection status",
        error: error.message,
      });
    }
  }
}

export default ToolsConnectionController;
