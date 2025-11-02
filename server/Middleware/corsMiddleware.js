import pluginDownloadDataModel from "../DataModel/pluginDownloadAgent.js";

const memoryCache = new Map();
const originCache = new Map();
const CACHE_EXPIRY_MS = 1000 * 60 * 60 * 24 * 20;
const ORIGIN_CACHE_EXPIRY_MS = 1000 * 60 * 60 * 2;

const hardcodedAllowedDomains = [
  "localhost:8080",
  "localhost:5173",
  "localhost:3000",
  "127.0.0.1:8080",
  "127.0.0.1:5173",
  "127.0.0.1:3000",
  "nexaibackendserver.mernsolution.com",
  "nexai.mernsolution.com",
];

function extractHostnameAndPort(originUrl) {
  try {
    const url = new URL(originUrl);
    const hostname = url.hostname.toLowerCase();
    const port = url.port;

    return port ? `${hostname}:${port}` : hostname;
  } catch (err) {
    console.error("❌ Invalid URL:", originUrl, err.message);
    return null;
  }
}

// ✅ FIXED: Better domain matching logic
function isDomainMatched(origin, allowedDomains) {
  const hostnameWithPort = extractHostnameAndPort(origin);
  if (!hostnameWithPort) return false;

  // Exact match or subdomain match
  const isMatched = allowedDomains.some((domain) => {
    const cleanDomain = domain.toLowerCase();
    return (
      hostnameWithPort === cleanDomain ||
      hostnameWithPort.endsWith(`.${cleanDomain}`)
    );
  });

  return isMatched;
}

async function getCachedAllowedDomains() {
  const now = Date.now();
  const cached = memoryCache.get("allowedDomains");

  if (cached && now - cached.timestamp < CACHE_EXPIRY_MS) {
    return cached.data;
  }

  try {
    const allDocs = await pluginDownloadDataModel.find(
      {},
      { "agentTrainedData.domainName": 1 }
    );
    const domainSet = new Set();

    allDocs.forEach((doc) => {
      doc.agentTrainedData.forEach((item) => {
        if (item.domainName) {
          let cleanDomain = item.domainName
            .toLowerCase()
            .replace(/^https?:\/\//, "")
            .replace(/\/$/, "");

          domainSet.add(cleanDomain);
        }
      });
    });

    const dbDomainList = Array.from(domainSet);
    memoryCache.set("allowedDomains", { data: dbDomainList, timestamp: now });
    return dbDomainList;
  } catch (error) {
    console.error("❌ Error fetching allowed domains:", error);
    return [];
  }
}

// Check if origin is cached
function isOriginCached(origin) {
  const cached = originCache.get(origin);
  if (!cached) return null;

  const now = Date.now();
  if (now - cached.timestamp > ORIGIN_CACHE_EXPIRY_MS) {
    originCache.delete(origin);
    return null;
  }
  return cached.allowed;
}

// Cache origin result
function cacheOriginResult(origin, allowed) {
  originCache.set(origin, {
    allowed,
    timestamp: Date.now(),
  });
}

// ✅ OPTIMIZED CORS middleware
export function dynamicCorsMiddleware() {
  return async function (origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    // 🔥 CHECK CACHE FIRST
    const cachedResult = isOriginCached(origin);
    if (cachedResult !== null) {
      if (cachedResult) {
        return callback(null, true);
      } else {
        return callback(new Error("❌ Origin Not Allowed by CORS (Cached)"));
      }
    }

    try {
      // Get all allowed domains
      const dbDomains = await getCachedAllowedDomains();
      const allAllowed = [
        ...new Set([...hardcodedAllowedDomains, ...dbDomains]),
      ];

      const isAllowed = isDomainMatched(origin, allAllowed);
      cacheOriginResult(origin, isAllowed);

      if (isAllowed) {
        callback(null, true);
      } else {
        console.log("❌ Origin not allowed:", origin);
        console.log("📋 Available domains:", allAllowed);
        callback(new Error("❌ Origin Not Allowed by CORS"));
      }
    } catch (err) {
      console.error("❌ CORS middleware error:", err);
      callback(err);
    }
  };
}

export function clearAllCaches() {
  originCache.clear();
  memoryCache.clear();
}

export function clearOriginCache() {
  originCache.clear();
}

export function getCacheStats() {
  return {
    originCacheSize: originCache.size,
    domainCacheSize: memoryCache.size,
    originCacheEntries: Array.from(originCache.entries()).map(
      ([origin, data]) => ({
        origin,
        allowed: data.allowed,
        age: Date.now() - data.timestamp,
      })
    ),
  };
}
