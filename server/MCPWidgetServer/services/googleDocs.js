import { GoogleAuth } from 'google-auth-library';
import { google } from 'googleapis';
import McpServerSettingModel from '../../DataModel/MCPServerSetting/McpServerSettingModel.js';
import pluginAgentModel from '../../DataModel/pluginDownloadAgent.js';

// Cache for Google services per user to avoid re-initialization
const userServicesCache = new Map();

/**
 * Get Google services for a specific user based on their service account
 * @param {Object} serviceAccountData - The Google service account credentials
 * @returns {Object} - Google auth and docs service
 */
const getGoogleServicesForUser = (serviceAccountData) => {
  try {
    const auth = new GoogleAuth({
      credentials: serviceAccountData,
      scopes: ['https://www.googleapis.com/auth/documents.readonly'],
    });
    
    const docsService = google.docs({ version: 'v1', auth });
    
    return { auth, docsService };
  } catch (error) {
    console.error('Error creating Google services for user:', error);
    return null;
  }
};

/**
 * Get user-specific Google Docs configuration based on domain name
 * @param {string} domainName - The domain name to match
 * @returns {Promise<Object|null>} - User's Google Docs configuration
 */
export async function getUserGoogleDocsConfig(domainName) {
  try {
    // Step 1: Find the agent data by domain name
    const agentData = await pluginAgentModel.findOne({
      'agentTrainedData.domainName': domainName
    });

    if (!agentData) {

      return null;
    }

    // Find the specific agent training data for this domain
    const specificAgentData = agentData.agentTrainedData.find(
      agent => agent.domainName === domainName
    );

    if (!specificAgentData) {
 
      return null;
    }

    // Step 2: Get user ID and Google Doc IDs from agent data
    const { userId } = agentData;
    const { googleDocIds } = specificAgentData;

    if (!googleDocIds || googleDocIds.length === 0) {
      console.log(`No Google Doc IDs found for domain: ${domainName}`);
      return null;
    }

    // Step 3: Match userID with McpServerSettingModel to get account info
    const userSettings = await McpServerSettingModel.findOne({ userId: userId });

    if (!userSettings || !userSettings.googleServiceAccount) {

      return null;
    }

    return {
      userId,
      googleDocIds,
      serviceAccount: userSettings.googleServiceAccount,
      domainName
    };

  } catch (error) {
    console.error('Error getting user Google Docs config:', error);
    return null;
  }
}

/**
 * Reads content from a Google Document using dynamic user connection
 * @param {string} documentId - The Google Doc ID
 * @param {string} domainName - The domain name for dynamic connection
 * @returns {Promise<string|null>} - Document content or null
 */
export async function readGoogleDocDynamic(documentId, domainName) {
  try {
    // Get user-specific configuration
    const userConfig = await getUserGoogleDocsConfig(domainName);
    
    if (!userConfig) {
  
      return null;
    }

    // Check if the provided documentId is in the user's allowed Google Doc IDs
    if (!userConfig.googleDocIds.includes(documentId)) {

      return null;
    }

    // Create cache key for this user
    const cacheKey = `${userConfig.userId}_${domainName}`;
    
    // Get or create Google services for this user
    let docsService;
    if (userServicesCache.has(cacheKey)) {
      docsService = userServicesCache.get(cacheKey);
    } else {
      const services = getGoogleServicesForUser(userConfig.serviceAccount);
      if (!services) {
        console.error('Failed to create Google services for user');
        return null;
      }
      docsService = services.docsService;
      userServicesCache.set(cacheKey, docsService);
    }

    // Read the document
    const response = await docsService.documents.get({
      documentId: documentId,
    });

    const doc = response.data;
    let text = '';

    if (doc.body && doc.body.content) {
      doc.body.content.forEach((element) => {
        if (element.paragraph) {
          element.paragraph.elements.forEach((elem) => {
            if (elem.textRun) {
              text += elem.textRun.content;
            }
          });
        }
      });
    }


    return text.trim();

  } catch (error) {
    console.error('Error reading Google Doc with dynamic connection:', error);
    return null;
  }
}

/**
 * Read the first available Google Doc for a domain (fallback method)
 * @param {string} domainName - The domain name
 * @returns {Promise<string|null>} - Document content or null
 */
export async function readFirstAvailableGoogleDoc(domainName) {

  try {
    const userConfig = await getUserGoogleDocsConfig(domainName);
    
    if (!userConfig || !userConfig.googleDocIds.length) {
      console.log(`No available Google Docs for domain: ${domainName}`);
      return null;
    }

    // Try to read the first available document
    const firstDocId = userConfig.googleDocIds[0];
    return await readGoogleDocDynamic(firstDocId, domainName);

  } catch (error) {
    console.error('Error reading first available Google Doc:', error);
    return null;
  }
}

/**
 * Read Google Doc with dynamic service account lookup by document ID
 * This function finds which domain/user owns a specific document and uses their credentials
 * @param {string} documentId - The Google Doc ID
 * @returns {Promise<string|null>} - Document content or null
 */
export async function readGoogleDoc(documentId) {
  try {
    // Find which domain/user has this document ID
    const agentData = await pluginAgentModel.findOne({
      'agentTrainedData.googleDocIds': documentId
    });

    if (!agentData) {
  
      return null;
    }

    // Find the specific agent training data that contains this document
    const specificAgentData = agentData.agentTrainedData.find(
      agent => agent.googleDocIds && agent.googleDocIds.includes(documentId)
    );

    if (!specificAgentData) {
    
      return null;
    }

    // Use the domain name to get user configuration and read the document
    const domainName = specificAgentData.domainName;
    return await readGoogleDocDynamic(documentId, domainName);

  } catch (error) {
    console.error('Error reading Google Doc:', error);
    return null;
  }
}

/**
 * Get all available Google Doc IDs for a domain
 * @param {string} domainName - The domain name
 * @returns {Promise<Array|null>} - Array of document IDs or null
 */
export async function getAvailableGoogleDocs(domainName) {
  try {
    const userConfig = await getUserGoogleDocsConfig(domainName);
    
    if (!userConfig || !userConfig.googleDocIds.length) {
      console.log(`No available Google Docs for domain: ${domainName}`);
      return null;
    }

    return userConfig.googleDocIds;
  } catch (error) {
    console.error('Error getting available Google Docs:', error);
    return null;
  }
}

/**
 * Read multiple Google Docs for a domain and combine their content
 * @param {string} domainName - The domain name
 * @param {number} maxDocs - Maximum number of documents to read (default: 3)
 * @returns {Promise<string|null>} - Combined document content or null
 */
export async function readMultipleGoogleDocs(domainName, maxDocs = 3) {
  try {
    const userConfig = await getUserGoogleDocsConfig(domainName);

    if (!userConfig || !userConfig.googleDocIds.length) {

      return null;
    }

    const docsToRead = userConfig.googleDocIds.slice(0, maxDocs);
    const contents = [];

    for (const docId of docsToRead) {
      try {
        const content = await readGoogleDocDynamic(docId, domainName);
        if (content) {
          contents.push(`--- Document ${docId} ---\n${content}\n`);
        }
      } catch (docError) {
        console.error(`Error reading document ${docId}:`, docError);
        // Continue with other documents
      }
    }

    return contents.length > 0 ? contents.join('\n\n') : null;
  } catch (error) {
    console.error('Error reading multiple Google Docs:', error);
    return null;
  }
}

/**
 * Clear cache for a specific user (useful for logout or credential updates)
 * @param {string} userId - The user ID
 * @param {string} domainName - The domain name
 */
export function clearUserCache(userId, domainName) {
  const cacheKey = `${userId}_${domainName}`;
  userServicesCache.delete(cacheKey);
}

/**
 * Clear all cached services (useful for memory management)
 */
export function clearAllCache() {
  userServicesCache.clear();
}
