
import { GoogleAuth } from 'google-auth-library';
import { google } from 'googleapis';
import McpServerSettingModel from '../../DataModel/MCPServerSetting/McpServerSettingModel.js';
import GoogleMcpPersonalDocIdModel from '../../DataModel/MCPDocument/MCPPeritonealServer.js';

const userAuthCache = new Map();

/**
 * Get or create Google services for a specific user
 * @param {string} userId - The user ID
 * @returns {Promise<{auth: GoogleAuth, docsService: any}>} Google services
 */
const getGoogleServicesForUser = async (userId) => {
  // Check cache first
  if (userAuthCache.has(userId)) {
    return userAuthCache.get(userId);
  }

  try {
    // Get user's Google service account settings
    const userSettings = await McpServerSettingModel.findOne({ userId });
    
    if (!userSettings || !userSettings.googleServiceAccount) {
      throw new Error(`No Google service account found for user: ${userId}`);
    }

    // Create auth with user-specific service account
    const auth = new GoogleAuth({
      credentials: userSettings.googleServiceAccount,
      scopes: ['https://www.googleapis.com/auth/documents.readonly'],
    });
    
    const docsService = google.docs({ version: 'v1', auth });
    
    const services = { auth, docsService };
    
    // Cache the services for this user
    userAuthCache.set(userId, services);
    
    return services;
  } catch (error) {
    console.error(`Error setting up Google services for user ${userId}:`, error);
    throw error;
  }
};

/**
 * Get user's Google Doc IDs
 * @param {string} userId - The user ID
 * @returns {Promise<string[]>} Array of document IDs
 */
const getUserDocIds = async (userId) => {
  try {
    const userDocs = await GoogleMcpPersonalDocIdModel.findOne({ userId });
    
    if (!userDocs || !userDocs.googleDocIds || userDocs.googleDocIds.length === 0) {
      console.warn(`No Google Doc IDs found for user: ${userId}`);
      return [];
    }
    
    return userDocs.googleDocIds;
  } catch (error) {
    console.error(`Error fetching doc IDs for user ${userId}:`, error);
    throw error;
  }
};

/**
 * Reads content from a Google Document using user-specific authentication
 * @param {string} userId - The user ID
 * @param {string} [specificDocId] - Specific document ID (optional)
 * @returns {Promise<string|null>} Document content or null if error
 */
export async function readGoogleDocForUser(userId, specificDocId = null) {
  try {
    console.log(`Reading Google Doc for user: ${userId}, specificDocId: ${specificDocId}`);
    
    // Get user's Google services
    const { docsService } = await getGoogleServicesForUser(userId);
    
    let documentIds = [];
    
    if (specificDocId) {
      // Use the specific document ID provided
      documentIds = [specificDocId];
    } else {
      // Get all document IDs for the user
      documentIds = await getUserDocIds(userId);
      
      if (documentIds.length === 0) {
        return "No documents found for this user.";
      }
    }
    
    let allContent = '';
    const processedDocs = [];
    
    // Process each document
    for (const docId of documentIds) {
      try {
        console.log(`Processing document: ${docId}`);
        
        const response = await docsService.documents.get({
          documentId: docId,
        });

        const doc = response.data;
        let docText = '';

        if (doc.body && doc.body.content) {
          doc.body.content.forEach((element) => {
            if (element.paragraph) {
              element.paragraph.elements.forEach((elem) => {
                if (elem.textRun) {
                  docText += elem.textRun.content;
                }
              });
            }
          });
        }

        if (docText.trim()) {
          processedDocs.push({
            id: docId,
            title: doc.title || `Document ${docId}`,
            content: docText.trim()
          });
          
          // Add document separator if processing multiple docs
          if (documentIds.length > 1) {
            allContent += `\n\n--- Document: ${doc.title || docId} ---\n\n`;
          }
          allContent += docText.trim();
        }
        
      } catch (docError) {
        console.error(`Error reading document ${docId}:`, docError);
        // Continue with other documents instead of failing completely
        allContent += `\n\n[Error accessing document ${docId}: ${docError.message}]\n\n`;
      }
    }
    
    console.log(`Successfully processed ${processedDocs.length} documents for user ${userId}`);
    
    return allContent.trim() || "No readable content found in the documents.";
    
  } catch (error) {
    console.error(`Error in readGoogleDocForUser for user ${userId}:`, error);
    throw new Error(`Failed to read Google Docs: ${error.message}`);
  }
}

/**
 * Clear cached auth for a user (useful for testing or when credentials change)
 * @param {string} userId - The user ID
 */
export function clearUserAuthCache(userId) {
  userAuthCache.delete(userId);
  console.log(`Cleared auth cache for user: ${userId}`);
}

/**
 * Clear all cached auth (useful for cleanup)
 */
export function clearAllAuthCache() {
  userAuthCache.clear();
  console.log('Cleared all auth cache');
}