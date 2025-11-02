import { GoogleAuth } from 'google-auth-library';
import { google } from 'googleapis';
import McpServerSettingModel from '../../DataModel/MCPServerSetting/McpServerSettingModel.js';
import GoogleMcpExcelIdModel from '../../DataModel/MCPSmartMailer/McpExcelModel.js';

const userAuthCache = new Map();

/**
 * Get or create Google services for a specific user
 * @param {string} userId - The user ID
 * @returns {Promise<{auth: GoogleAuth, sheetsService: any}>} Google services
 */
const getGoogleServicesForUser = async (userId) => {
  // Check cache first
  if (userAuthCache.has(userId)) {
    console.log(`Using cached Google services for user: ${userId}`);
    return userAuthCache.get(userId);
  }

  try {
    console.log(`Setting up Google services for user: ${userId}`);
    
    // Get user's Google service account settings
    const userSettings = await McpServerSettingModel.findOne({ userId });
    
    if (!userSettings || !userSettings.googleServiceAccount) {
      throw new Error(`No Google service account found for user: ${userId}`);
    }

    console.log(`Found Google service account settings for user: ${userId}`);

    // Create auth with user-specific service account
    const auth = new GoogleAuth({
      credentials: userSettings.googleServiceAccount,
      scopes: [
        'https://www.googleapis.com/auth/spreadsheets.readonly',
        'https://www.googleapis.com/auth/spreadsheets'
      ],
    });
    
    const sheetsService = google.sheets({ version: 'v4', auth });
    
    const services = { auth, sheetsService };
    
    // Cache the services for this user
    userAuthCache.set(userId, services);
    
    console.log(`Successfully set up Google services for user: ${userId}`);
    return services;
  } catch (error) {
    console.error(`Error setting up Google services for user ${userId}:`, error);
    throw error;
  }
};

/**
 * Get user's Google Excel/Sheet IDs
 * @param {string} userId - The user ID
 * @returns {Promise<string[]>} Array of spreadsheet IDs
 */
const getUserExcelIds = async (userId) => {
  try {
    console.log(`Fetching Excel IDs for user: ${userId}`);
    
    const userExcels = await GoogleMcpExcelIdModel.findOne({ userId });
    
    if (!userExcels || !userExcels.googleExcelIds || userExcels.googleExcelIds.length === 0) {
      console.warn(`No Google Excel IDs found for user: ${userId}`);
      return [];
    }
    
    console.log(`Found ${userExcels.googleExcelIds.length} Excel IDs for user: ${userId}`);
    console.log('Excel IDs:', userExcels.googleExcelIds);
    
    return userExcels.googleExcelIds;
  } catch (error) {
    console.error(`Error fetching Excel IDs for user ${userId}:`, error);
    throw error;
  }
};

/**
 * Read data from a specific sheet within a spreadsheet
 * @param {any} sheetsService - Google Sheets service instance
 * @param {string} spreadsheetId - The spreadsheet ID
 * @param {string} sheetName - The sheet name (optional, defaults to first sheet)
 * @returns {Promise<Object>} Sheet data with metadata
 */
const readSheetData = async (sheetsService, spreadsheetId, sheetName = null) => {
  try {
    console.log(`Reading sheet data from spreadsheet: ${spreadsheetId}, sheet: ${sheetName || 'first sheet'}`);
    
    // First, get spreadsheet metadata to find available sheets
    const spreadsheetResponse = await sheetsService.spreadsheets.get({
      spreadsheetId: spreadsheetId,
    });
    
    const spreadsheet = spreadsheetResponse.data;
    const sheets = spreadsheet.sheets || [];
    
    console.log(`Spreadsheet "${spreadsheet.properties.title}" has ${sheets.length} sheets`);
    console.log('Available sheets:', sheets.map(s => s.properties.title));
    
    if (sheets.length === 0) {
      throw new Error('No sheets found in spreadsheet');
    }
    
    // Use specified sheet or first available sheet
    const targetSheet = sheetName 
      ? sheets.find(sheet => sheet.properties.title === sheetName)
      : sheets[0];
    
    if (!targetSheet) {
      throw new Error(`Sheet "${sheetName}" not found. Available sheets: ${sheets.map(s => s.properties.title).join(', ')}`);
    }
    
    const range = targetSheet.properties.title; // This will get all data from the sheet
    
    console.log(`Reading data from sheet: ${targetSheet.properties.title}`);
    
    // Get the values from the sheet
    const valuesResponse = await sheetsService.spreadsheets.values.get({
      spreadsheetId: spreadsheetId,
      range: range,
    });
    
    const values = valuesResponse.data.values || [];
    
    console.log(`Retrieved ${values.length} rows from sheet "${targetSheet.properties.title}"`);
    
    const result = {
      spreadsheetTitle: spreadsheet.properties.title,
      sheetTitle: targetSheet.properties.title,
      data: values,
      rowCount: values.length,
      columnCount: values.length > 0 ? Math.max(...values.map(row => row.length)) : 0
    };
    
    console.log(`Sheet data summary: ${result.rowCount} rows, ${result.columnCount} columns`);
    
    return result;
    
  } catch (error) {
    console.error(`Error reading sheet data from ${spreadsheetId}:`, error);
    throw error;
  }
};

/**
 * Convert sheet data to readable text format
 * @param {Object} sheetData - Sheet data object
 * @returns {string} Formatted text representation
 */
const formatSheetDataToText = (sheetData) => {
  if (!sheetData.data || sheetData.data.length === 0) {
    return `Sheet "${sheetData.sheetTitle}" is empty.`;
  }
  
  let text = '';
  
  // Add headers if available (first row)
  if (sheetData.data.length > 0) {
    const headers = sheetData.data[0];
    text += `Headers: ${headers.join(' | ')}\n`;
    text += '-'.repeat(50) + '\n';
    
    // Add data rows (show only first 10 rows to avoid too much output)
    const maxRows = Math.min(sheetData.data.length, 11); // 10 data rows + 1 header
    for (let i = 1; i < maxRows; i++) {
      const row = sheetData.data[i];
      // Pad row to match header length
      const paddedRow = [...row];
      while (paddedRow.length < headers.length) {
        paddedRow.push('');
      }
      text += `${paddedRow.join(' | ')}\n`;
    }
    
    if (sheetData.data.length > 11) {
      text += `... and ${sheetData.data.length - 11} more rows\n`;
    }
  }
  
  return text;
};

/**
 * Reads data from Google Excel/Sheets using user-specific authentication
 * @param {string} userId - The user ID
 * @param {string} [specificExcelId] - Specific spreadsheet ID (optional)
 * @param {string} [sheetName] - Specific sheet name (optional)
 * @param {boolean} [returnStructured] - Return structured data instead of text
 * @returns {Promise<string|Object>} Sheet data as text or structured object
 */
export async function readGoogleDocForUser(userId, specificExcelId = null, sheetName = null, returnStructured = false) {
  try {
    console.log(`Reading Google Excel for user: ${userId}`);
    console.log(`Parameters - specificExcelId: ${specificExcelId}, sheetName: ${sheetName}, returnStructured: ${returnStructured}`);
    
    // Get user's Google services
    const { sheetsService } = await getGoogleServicesForUser(userId);
    
    let spreadsheetIds = [];
    
    if (specificExcelId) {
      // Use the specific spreadsheet ID provided
      spreadsheetIds = [specificExcelId];
      console.log(`Using specific spreadsheet ID: ${specificExcelId}`);
    } else {
      // Get all spreadsheet IDs for the user
      spreadsheetIds = await getUserExcelIds(userId);
      
      if (spreadsheetIds.length === 0) {
        console.warn(`No Excel sheets found for user: ${userId}`);
        return returnStructured ? null : "No Excel sheets found for this user.";
      }
    }
    
    let allContent = '';
    const processedSheets = [];
    
    // Process each spreadsheet (typically just one for email sending)
    for (const spreadsheetId of spreadsheetIds) {
      try {
        console.log(`Processing spreadsheet: ${spreadsheetId}`);
        
        const sheetData = await readSheetData(sheetsService, spreadsheetId, sheetName);
        
        processedSheets.push(sheetData);
        
        if (returnStructured) {
          // For email sending, we typically need data from one sheet
          // Return the first successfully read sheet
          console.log(`Returning structured data for sheet: ${sheetData.sheetTitle}`);
          return sheetData;
        } else {
          // Add spreadsheet separator if processing multiple sheets
          if (spreadsheetIds.length > 1) {
            allContent += `\n\n--- Spreadsheet: ${sheetData.spreadsheetTitle} (Sheet: ${sheetData.sheetTitle}) ---\n\n`;
          } else if (sheetName) {
            allContent += `\n\n--- Sheet: ${sheetData.sheetTitle} ---\n\n`;
          }
          
          // Convert to text format
          allContent += formatSheetDataToText(sheetData);
        }
        
        // For structured data, return first successful read
        if (returnStructured) {
          break;
        }
        
      } catch (sheetError) {
        console.error(`Error reading spreadsheet ${spreadsheetId}:`, sheetError);
        
        if (spreadsheetIds.length === 1) {
          // If there's only one spreadsheet and it fails, throw the error
          throw sheetError;
        } else {
          // Continue with other spreadsheets instead of failing completely
          allContent += `\n\n[Error accessing spreadsheet ${spreadsheetId}: ${sheetError.message}]\n\n`;
        }
      }
    }
    
    console.log(`Successfully processed ${processedSheets.length} spreadsheets for user ${userId}`);
    
    if (returnStructured && processedSheets.length > 0) {
      return processedSheets[0];
    }
    
    return allContent.trim() || "No readable content found in the spreadsheets.";
    
  } catch (error) {
    console.error(`Error in readGoogleDocForUser for user ${userId}:`, error);
    throw new Error(`Failed to read Google Sheets: ${error.message}`);
  }
}

/**
 * Get all sheet names from a specific spreadsheet
 * @param {string} userId - The user ID
 * @param {string} spreadsheetId - The spreadsheet ID
 * @returns {Promise<string[]>} Array of sheet names
 */
export async function getSheetNames(userId, spreadsheetId) {
  try {
    console.log(`Getting sheet names for spreadsheet: ${spreadsheetId}`);
    
    const { sheetsService } = await getGoogleServicesForUser(userId);
    
    const response = await sheetsService.spreadsheets.get({
      spreadsheetId: spreadsheetId,
    });
    
    const sheets = response.data.sheets || [];
    const sheetNames = sheets.map(sheet => sheet.properties.title);
    
    console.log(`Found sheet names: ${sheetNames.join(', ')}`);
    
    return sheetNames;
    
  } catch (error) {
    console.error(`Error getting sheet names for ${spreadsheetId}:`, error);
    throw error;
  }
}

/**
 * Get structured data from a specific range in a sheet
 * @param {string} userId - The user ID
 * @param {string} spreadsheetId - The spreadsheet ID
 * @param {string} range - The range (e.g., 'Sheet1!A1:C10')
 * @returns {Promise<Object>} Range data
 */
export async function getSheetRange(userId, spreadsheetId, range) {
  try {
    console.log(`Getting range ${range} from spreadsheet: ${spreadsheetId}`);
    
    const { sheetsService } = await getGoogleServicesForUser(userId);
    
    const response = await sheetsService.spreadsheets.values.get({
      spreadsheetId: spreadsheetId,
      range: range,
    });
    
    const result = {
      range: response.data.range,
      values: response.data.values || [],
      majorDimension: response.data.majorDimension || 'ROWS'
    };
    
    console.log(`Retrieved ${result.values.length} rows from range ${range}`);
    
    return result;
    
  } catch (error) {
    console.error(`Error getting range ${range} from ${spreadsheetId}:`, error);
    throw error;
  }
}

/**
 * Test function to verify Google Sheets connection
 * @param {string} userId - The user ID
 * @returns {Promise<Object>} Test result
 */
export async function testGoogleSheetsConnection(userId) {
  try {
    console.log(`Testing Google Sheets connection for user: ${userId}`);
    
    const { sheetsService } = await getGoogleServicesForUser(userId);
    const spreadsheetIds = await getUserExcelIds(userId);
    
    if (spreadsheetIds.length === 0) {
      return {
        success: false,
        error: 'No spreadsheet IDs found for user'
      };
    }
    
    const testResults = [];
    
    for (const spreadsheetId of spreadsheetIds) {
      try {
        const response = await sheetsService.spreadsheets.get({
          spreadsheetId: spreadsheetId,
        });
        
        testResults.push({
          success: true,
          spreadsheetId,
          title: response.data.properties.title,
          sheets: response.data.sheets.length
        });
        
      } catch (error) {
        testResults.push({
          success: false,
          spreadsheetId,
          error: error.message
        });
      }
    }
    
    return {
      success: testResults.some(r => r.success),
      results: testResults
    };
    
  } catch (error) {
    console.error(`Error testing Google Sheets connection for user ${userId}:`, error);
    return {
      success: false,
      error: error.message
    };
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
