import VisitorTracking from "../DataModel/mainSideTrackingModel.js";

export const handleMainSIdeVisitorTracking = async (req, res) => {
  try {
    const {
      userId, sessionId, eventType, timestamp, timeSpent, totalTimeSpent,
      isActive, isReturningUser, visitCount, url, domain, pathname, title,
      referrer, userAgent, language, platform, screenResolution, deviceType,
      operatingSystem, browserName, browserVersion, connectionType,
      cookiesEnabled, deviceMemory, hardwareConcurrency, onlineStatus,
      ip, country, countryCode, region, city, latitude, longitude,
      timezone, isp, postal, utmSource, utmMedium, utmCampaign,
      sessionStartTime, pageLoadTime,
    } = req.body;

    const visitorIP = ip || req.headers["x-forwarded-for"]?.split(",")[0] || 
                     req.connection.remoteAddress || req.socket.remoteAddress || 
                     req.ip || "unknown";

    if (!sessionId || !eventType) {
      return res.status(400).json({
        error: "Missing required fields: sessionId, eventType",
        received: { sessionId, eventType },
      });
    }

    // Check if visitor already exists by IP
    let existingTracking = await VisitorTracking.findOne({
      visitorIP,
    });

    if (existingTracking) {
      const updatedTimeData = {
        totalTimeSpent: (existingTracking.totalTimeSpent || 0) + (timeSpent || 0),
        timeSpent: timeSpent || existingTracking.timeSpent,
        timestamp: timestamp ? new Date(timestamp) : new Date(),
        isActive: isActive !== undefined ? isActive : existingTracking.isActive,
      };

      await VisitorTracking.updateOne(
        { _id: existingTracking._id }, 
        { $set: updatedTimeData }
      );

      return res.status(200).json({
        success: true,
        message: "Visitor time tracking updated successfully",
        sessionId, 
        visitorIP, 
        action: "time_updated",
        timeSpent: timeSpent || 0,
        totalTimeSpent: updatedTimeData.totalTimeSpent,
      });
    }

    // যদি IP না পাওয়া যায়, তাহলে geo data lookup করে নতুন record create করবো
    let geoData = {
      country: country || "Unknown",
      countryCode: countryCode || "Unknown", 
      city: city || "Unknown",
      region: region || "Unknown",
      latitude: latitude || null,
      longitude: longitude || null,
      timezone: timezone || null,
      isp: isp || null,
      postal: postal || null,
    };

    // Geo data lookup শুধুমাত্র নতুন record এর জন্য
    if (visitorIP && visitorIP !== "::1" && visitorIP !== "127.0.0.1" && visitorIP !== "unknown") {
      try {
        const geoResponse = await fetch(
          `http://ip-api.com/json/${visitorIP}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,query`
        );
        if (geoResponse.ok) {
          const geoResult = await geoResponse.json();
          if (geoResult.status === "success") {
            geoData = {
              country: geoResult.country || country || "Unknown",
              countryCode: geoResult.countryCode || countryCode || "Unknown",
              city: geoResult.city || city || "Unknown", 
              region: geoResult.regionName || region || "Unknown",
              latitude: geoResult.lat || latitude,
              longitude: geoResult.lon || longitude,
              timezone: geoResult.timezone || timezone,
              isp: geoResult.isp || isp,
              postal: geoResult.zip || postal,
            };
          }
        }
      } catch (geoError) {
        console.warn("⚠️ Geolocation lookup failed:", geoError.message);
      }
    }

    // Create new record with all fields
    const newTracking = new VisitorTracking({
      userId: userId || null,
      sessionId, 
      visitorIP, 
      eventType,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
      timeSpent: timeSpent || 0,
      totalTimeSpent: timeSpent || 0,
      sessionStartTime: sessionStartTime ? new Date(sessionStartTime) : new Date(),
      pageLoadTime: pageLoadTime || null,
      isActive: isActive !== undefined ? isActive : true,
      isReturningUser: isReturningUser || false,
      visitCount: visitCount || 1,
      url: url || "unknown",
      domain: domain || "unknown", 
      pathname: pathname || "unknown",
      title: title || "unknown",
      referrer: referrer || "direct",
      userAgent: userAgent || "unknown",
      language: language || "unknown",
      platform: platform || "unknown",
      screenResolution: screenResolution || "unknown",
      deviceType: deviceType || "unknown",
      operatingSystem: operatingSystem || "unknown",
      browserName: browserName || "unknown",
      browserVersion: browserVersion || "unknown",
      deviceMemory: deviceMemory || null,
      hardwareConcurrency: hardwareConcurrency || null,
      connectionType: connectionType || "unknown",
      cookiesEnabled: cookiesEnabled !== undefined ? cookiesEnabled : null,
      onlineStatus: onlineStatus !== undefined ? onlineStatus : null,
      country: geoData.country,
      countryCode: geoData.countryCode,
      city: geoData.city,
      region: geoData.region,
      latitude: geoData.latitude,
      longitude: geoData.longitude,
      timezone: geoData.timezone,
      isp: geoData.isp,
      postal: geoData.postal,
      utmSource: utmSource || null,
      utmMedium: utmMedium || null,
      utmCampaign: utmCampaign || null,
    });

    await newTracking.save();

    return res.status(201).json({
      success: true,
      message: "New visitor tracking record created successfully",
      sessionId, 
      visitorIP, 
      action: "created", 
      geoData,
      timeSpent: timeSpent || 0,
      totalTimeSpent: timeSpent || 0,
    });

  } catch (error) {
    console.error("❌ Visitor tracking error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to process visitor tracking",
      message: error.message,
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};
export const getMainSdeVisitorAnalytics = async (req, res) => {
  try {
    const userDataList = await VisitorTracking.find();

    const totalVisitors = userDataList.length;

    const visitsByDate = {};
    const countryCount = {};
    const matchedVisitors = userDataList;

    userDataList.forEach((visitor) => {
      const dateKey = new Date(visitor.timestamp).toISOString().split("T")[0];
      visitsByDate[dateKey] = (visitsByDate[dateKey] || 0) + 1;

      const country = visitor.country || "Unknown";
      countryCount[country] = (countryCount[country] || 0) + 1;
    });

    const countryPercentage = Object.fromEntries(
      Object.entries(countryCount).map(([country, count]) => [
        country,
        ((count / totalVisitors) * 100).toFixed(1) + "%",
      ])
    );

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

// Controller: Delete visitor record
export const deleteMainSideVisitorRecord = async (req, res) => {
  try {
    const { id } = req.params;
    console.log(id);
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
  handleMainSIdeVisitorTracking,
  getMainSdeVisitorAnalytics,
  deleteMainSideVisitorRecord,
};
