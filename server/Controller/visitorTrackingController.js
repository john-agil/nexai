import VisitorTracking from "../DataModel/VisitorTrackingModel.js";
import pluginDownloadDataModel from "../DataModel/pluginDownloadAgent.js";

export const handleVisitorTracking = async (req, res) => {
  try {
    const {
      pluginId,
      sessionId,
      eventType,
      timestamp,
      visitorIP,
      timeSpent,
      isActive,
      userAgent,
      language,
      platform,
      screenResolution,
      timezone,
      referrer,
      currentUrl,
      domain,
    } = req.body;

    if (!pluginId || !sessionId || !eventType || !visitorIP) {
      return res.status(400).json({
        error:
          "Missing required fields: pluginId, sessionId, eventType, visitorIP",
      });
    }

    let locationData = {};
    try {
      const geoResponse = await fetch(`http://ip-api.com/json/${visitorIP}`);
      const geoData = await geoResponse.json();
      if (geoData.status === "success") {
        locationData = {
          country: geoData.country,
          countryCode: geoData.countryCode,
          city: geoData.city,
          region: geoData.regionName,
        };
      }
    } catch (geoError) {
      console.log("Geolocation lookup failed:", geoError.message);
    }
    const existingTracking = await VisitorTracking.findOne({
      pluginId,
      visitorIP,
      domain,
    });

    if (existingTracking) {
      existingTracking.totalTimeSpent =
        (existingTracking.totalTimeSpent || 0) + (timeSpent || 0);
      existingTracking.timeSpent = timeSpent || 0;
      existingTracking.timestamp = timestamp || new Date();
      existingTracking.isActive =
        isActive !== undefined ? isActive : existingTracking.isActive;
      existingTracking.sessionId = sessionId;

      await existingTracking.save();
    } else {
      const trackingData = new VisitorTracking({
        pluginId,
        sessionId,
        eventType,
        timestamp: timestamp || new Date(),
        visitorIP,
        timeSpent: timeSpent || 0,
        totalTimeSpent: timeSpent || 0,
        isActive: isActive !== undefined ? isActive : true,
        userAgent,
        language,
        platform,
        screenResolution,
        timezone,
        referrer,
        currentUrl,
        domain,
        ...locationData,
      });

      await trackingData.save();
    }

    if (eventType === "visit_start") {
      await updatePluginVisitorStats(pluginId, visitorIP, domain);
    }

    res.status(200).json({
      success: true,
      message: "Visitor tracking updated/inserted",
      sessionId,
    });
  } catch (error) {
    console.error("Visitor tracking error:", error);
    res.status(500).json({
      error: "Failed to process visitor tracking",
      details: error.message,
    });
  }
};

export const getVisitorAnalytics = async (req, res) => {
  const email = req.query.email;

  try {
    if (!email) {
      return res.status(400).json({
        success: false,
        error: "Email is required in query params.",
      });
    }

    const userDataList = await pluginDownloadDataModel.find({
      userEmail: email,
    });

    let allDomainNames = [];
    for (const userData of userDataList) {
      const domains = userData.agentTrainedData
        ?.map((agent) => agent.domainName)
        .filter(Boolean);

      allDomainNames.push(...domains);
    }

    allDomainNames = [...new Set(allDomainNames)];

    if (allDomainNames.length === 0) {
      return res.status(200).json({
        success: true,
        data: {
          users: [],
          stats: {
            totalVisitors: 0,
            visitsByDate: {},
            countryPercentage: {},
          },
        },
        message: "No domains found for this user.",
      });
    }

    const matchedVisitors = await VisitorTracking.find({
      domain: { $in: allDomainNames },
    }).sort({ createdAt: -1 });

    const totalVisitors = matchedVisitors.length;

    const visitsByDate = {};
    matchedVisitors.forEach((visitor) => {
      const date = visitor.timestamp.toISOString().split("T")[0];
      visitsByDate[date] = (visitsByDate[date] || 0) + 1;
    });

    const visitsByCountry = {};
    matchedVisitors.forEach((visitor) => {
      const country = visitor.country || "Unknown";
      visitsByCountry[country] = (visitsByCountry[country] || 0) + 1;
    });

    const countryPercentage = {};
    for (const [country, count] of Object.entries(visitsByCountry)) {
      countryPercentage[country] = ((count / totalVisitors) * 100).toFixed(2);
    }

    // Step 7: Send response
    res.status(200).json({
      success: true,
      data: {
        users: matchedVisitors,
        stats: {
          totalVisitors,
          visitsByDate,
          countryPercentage,
        },
      },
    });
  } catch (error) {
    console.error("Analytics query error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to fetch visitor analytics",
      details: error.message,
    });
  }
};

export const deleteVisitorRecord = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        status: "error",
        message: "Visitor ID is required",
      });
    }

    const result = await VisitorTracking.deleteOne({ _id: id });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        status: "error",
        message: "Visitor record not found",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Visitor record deleted successfully",
      deletedId: id,
    });
  } catch (error) {
    console.error("Error deleting visitor record:", error.message);
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
      error: error.message,
    });
  }
};

export default {
  handleVisitorTracking,
  getVisitorAnalytics,
  deleteVisitorRecord,
};
