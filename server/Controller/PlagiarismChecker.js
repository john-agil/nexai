import OpenAI from 'openai';
import axios from 'axios';
import { load } from 'cheerio';
import * as tf from '@tensorflow/tfjs';
import openAiApiModel from '../DataModel/OpenAISettingModel.js';

// === Fetch API Key from DB ===
async function getOpenAIKey() {
  try {
    const settings = await openAiApiModel.findOne();
    if (settings && settings.openai) {
      if (typeof settings.openai === 'object' && settings.openai.key) {
        return settings.openai.key;
      }
      if (typeof settings.openai === 'string') {
        return settings.openai;
      }
    }
    return null;
  } catch (error) {
    console.error("Error fetching OpenAI API key:", error);
    return null;
  }
}

// === Get Embedding from OpenAI ===
const getEmbedding = async (openai, text) => {
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });
    return response.data[0].embedding;
  } catch (error) {
    console.error('Error getting embedding:', error);
    throw new Error('Failed to get text embedding');
  }
};

// === Cosine Similarity ===
const cosineSimilarity = (vecA, vecB) => {
  try {
    const a = tf.tensor(vecA);
    const b = tf.tensor(vecB);

    const dot = a.dot(b).dataSync()[0];
    const normA = a.norm().dataSync()[0];
    const normB = b.norm().dataSync()[0];

    a.dispose();
    b.dispose();

    return dot / (normA * normB);
  } catch (error) {
    console.error('Error calculating cosine similarity:', error);
    return 0;
  }
};

// === SerpAPI Search (Most Reliable) ===
const searchWithSerpAPI = async (query) => {
  try {
    // Get your free API key from https://serpapi.com/
    const SERP_API_KEY = process.env.SERP_API_KEY;
    if (!SERP_API_KEY) {
      console.log('SERP_API_KEY not found, skipping SerpAPI search');
      return [];
    }

    const response = await axios.get('https://serpapi.com/search', {
      params: {
        q: `"${query}"`,
        api_key: SERP_API_KEY,
        engine: 'google',
        num: 10
      }
    });

    const results = response.data.organic_results || [];
    return results.map(result => result.link).filter(Boolean);
  } catch (error) {
    console.error('SerpAPI search error:', error.message);
    return [];
  }
};

// === ValueSERP Search (Alternative) ===
const searchWithValueSERP = async (query) => {
  try {
    // Get your free API key from https://www.valueserp.com/
    const VALUESERP_API_KEY = process.env.VALUESERP_API_KEY;
    if (!VALUESERP_API_KEY) {
      console.log('VALUESERP_API_KEY not found, skipping ValueSERP search');
      return [];
    }

    const response = await axios.get('https://api.valueserp.com/search', {
      params: {
        api_key: VALUESERP_API_KEY,
        q: `"${query}"`,
        search_type: 'web',
        num: 10
      }
    });

    const results = response.data.organic_results || [];
    return results.map(result => result.link).filter(Boolean);
  } catch (error) {
    console.error('ValueSERP search error:', error.message);
    return [];
  }
};

// === Bing Search API ===
const searchWithBing = async (query) => {
  try {
    // Get your free API key from https://www.microsoft.com/en-us/bing/apis/bing-web-search-api
    const BING_API_KEY = process.env.BING_API_KEY;
    if (!BING_API_KEY) {
      console.log('BING_API_KEY not found, skipping Bing search');
      return [];
    }

    const response = await axios.get('https://api.bing.microsoft.com/v7.0/search', {
      headers: {
        'Ocp-Apim-Subscription-Key': BING_API_KEY
      },
      params: {
        q: `"${query}"`,
        count: 10
      }
    });

    const results = response.data.webPages?.value || [];
    return results.map(result => result.url).filter(Boolean);
  } catch (error) {
    console.error('Bing search error:', error.message);
    return [];
  }
};

// === DuckDuckGo Search (Free but Less Reliable) ===
const searchDuckDuckGo = async (query) => {
  try {
    // Using DuckDuckGo instant answers API
    const response = await axios.get('https://api.duckduckgo.com/', {
      params: {
        q: query,
        format: 'json',
        no_html: 1,
        skip_disambig: 1
      }
    });

    // DuckDuckGo instant answers don't provide web results
    // This is a fallback that scrapes their HTML (less reliable)
    const htmlResponse = await axios.get('https://duckduckgo.com/html/', {
      params: { q: `"${query}"` },
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      timeout: 10000
    });

    const $ = load(htmlResponse.data);
    const links = [];

    $('.result__url').each((i, el) => {
      const href = $(el).attr('href');
      if (href && href.startsWith('http')) {
        links.push(href);
      }
    });

    return links.slice(0, 5);
  } catch (error) {
    console.error('DuckDuckGo search error:', error.message);
    return [];
  }
};

// === Custom Search Engine (Google CSE) ===
const searchWithGoogleCSE = async (query) => {
  try {
    const GOOGLE_CSE_API_KEY = process.env.GOOGLE_CSE_API_KEY;
    const GOOGLE_CSE_ID = process.env.GOOGLE_CSE_ID;
    
    if (!GOOGLE_CSE_API_KEY || !GOOGLE_CSE_ID) {
      console.log('Google CSE credentials not found, skipping CSE search');
      return [];
    }

    const response = await axios.get('https://www.googleapis.com/customsearch/v1', {
      params: {
        key: GOOGLE_CSE_API_KEY,
        cx: GOOGLE_CSE_ID,
        q: `"${query}"`,
        num: 10
      }
    });

    const results = response.data.items || [];
    return results.map(result => result.link).filter(Boolean);
  } catch (error) {
    console.error('Google CSE search error:', error.message);
    return [];
  }
};

// === Fallback: Use Common Article Sites ===
const searchCommonSites = async (query) => {
  const commonSites = [
    'wikipedia.org',
    'medium.com',
    'stackoverflow.com',
    'reddit.com',
    'quora.com',
    'academia.edu',
    'researchgate.net',
    'scribd.com',
    'studymode.com',
    'coursehero.com'
  ];

  const searchUrls = commonSites.map(site => 
    `https://www.google.com/search?q=site:${site}+${encodeURIComponent(query)}`
  );

  return [
    `https://en.wikipedia.org/wiki/${encodeURIComponent(query.replace(/ /g, '_'))}`,
    `https://www.reddit.com/search/?q=${encodeURIComponent(query)}`,
    `https://stackoverflow.com/search?q=${encodeURIComponent(query)}`
  ];
};

// === Enhanced Text Scraper ===
const scrapeTextFromUrl = async (url) => {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate',
        'Connection': 'keep-alive'
      },
      timeout: 15000,
      maxRedirects: 3
    });

    const $ = load(response.data);
    
    // Remove unwanted elements
    $('script, style, nav, header, footer, aside, .ads, .advertisement, .sidebar').remove();
    
    // Try different content selectors
    const contentSelectors = [
      'article',
      '[role="main"]',
      '.content',
      '.post-content',
      '.entry-content',
      '.article-content',
      '.main-content',
      '.post-body',
      '.text-content',
      'main',
      'body'
    ];
    
    let content = '';
    for (const selector of contentSelectors) {
      const element = $(selector);
      if (element.length && element.text().trim().length > 200) {
        content = element.text();
        break;
      }
    }
    
    if (!content) {
      content = $('body').text();
    }
    
    // Clean up the content
    content = content
      .replace(/\s+/g, ' ')
      .replace(/\n+/g, ' ')
      .trim();
    
    return content;
  } catch (error) {
    console.error(`Error scraping ${url}:`, error.message);
    return '';
  }
};

// === Advanced Similarity Analysis ===
const analyzeTextSimilarity = async (openai, inputText, contentText) => {
  try {
    // Split content into paragraphs
    const paragraphs = contentText.split(/\n\n+/).filter(p => p.trim().length > 50);
    
    let maxSimilarity = 0;
    let bestMatch = '';
    
    const inputEmbedding = await getEmbedding(openai, inputText);
    
    for (const paragraph of paragraphs.slice(0, 10)) { // Check first 10 paragraphs
      try {
        const paragraphEmbedding = await getEmbedding(openai, paragraph);
        const similarity = cosineSimilarity(inputEmbedding, paragraphEmbedding);
        
        if (similarity > maxSimilarity) {
          maxSimilarity = similarity;
          bestMatch = paragraph.slice(0, 300) + '...';
        }
      } catch (error) {
        console.error('Error processing paragraph:', error.message);
      }
    }
    
    return { similarity: maxSimilarity, matchedText: bestMatch };
  } catch (error) {
    console.error('Error in similarity analysis:', error.message);
    return { similarity: 0, matchedText: '' };
  }
};

// === Main Search Function ===
const searchAllSources = async (query) => {
  console.log('Starting comprehensive search...');
  
  // Try all search methods in parallel
  const searchPromises = [
    searchWithSerpAPI(query),
    searchWithValueSERP(query),
    searchWithBing(query),
    searchWithGoogleCSE(query),
    searchDuckDuckGo(query)
  ];
  
  const results = await Promise.allSettled(searchPromises);
  
  // Combine all successful results
  const allUrls = [];
  results.forEach((result, index) => {
    if (result.status === 'fulfilled' && result.value.length > 0) {
      console.log(`Search method ${index + 1} found ${result.value.length} URLs`);
      allUrls.push(...result.value);
    }
  });
  
  // If no results from APIs, use fallback
  if (allUrls.length === 0) {
    console.log('No results from APIs, using fallback search...');
    const fallbackUrls = await searchCommonSites(query);
    allUrls.push(...fallbackUrls);
  }
  
  // Remove duplicates and filter valid URLs
  const uniqueUrls = [...new Set(allUrls)].filter(url => 
    url && 
    url.startsWith('http') && 
    !url.includes('google.com') &&
    !url.includes('bing.com') &&
    !url.includes('duckduckgo.com')
  );
  
  console.log(`Total unique URLs found: ${uniqueUrls.length}`);
  return uniqueUrls.slice(0, 10); // Limit to 10 URLs
};

// === Main Controller ===
export const CheckPlagiarism = async (req, res) => {
  const { text } = req.body;

  if (!text || text.length < 20) {
    return res.status(400).json({ 
      error: 'Valid text is required (minimum 20 characters)' 
    });
  }

  try {
    console.log('Starting plagiarism check for text:', text.slice(0, 100) + '...');
    
    const apiKey = await getOpenAIKey();
    if (!apiKey || typeof apiKey !== 'string') {
      return res.status(500).json({ 
        error: 'OpenAI API key not configured properly' 
      });
    }

    const openai = new OpenAI({ apiKey });

    // Search for similar content
    const urls = await searchAllSources(text);
    
    if (urls.length === 0) {
      return res.json({
        isPlagiarized: false,
        maxSimilarity: 0,
        sources: [],
        message: 'No sources found. Try adding API keys for better results.',
        suggestion: 'Add SERP_API_KEY, BING_API_KEY, or GOOGLE_CSE_API_KEY to environment variables'
      });
    }

    const results = [];
    let isPlagiarized = false;
    let maxSimilarity = 0;

    // Process each URL
    for (const url of urls) {
      try {
     
  
        const content = await scrapeTextFromUrl(url);
        
        if (content.length < 100) {
          console.log(`Skipping ${url} - insufficient content`);
          continue;
        }

        const { similarity, matchedText } = await analyzeTextSimilarity(openai, text, content);
        

        
        if (similarity > 0.25) {
          const source = {
            url,
            similarity: parseFloat(similarity.toFixed(4)),
            matchedText: matchedText || content.slice(0, 200) + '...',
            status: similarity > 0.7 ? 'high' : similarity > 0.5 ? 'medium' : 'low',
            title: extractTitle(url)
          };
          
          results.push(source);
          
          if (similarity > 0.6) isPlagiarized = true;
          if (similarity > maxSimilarity) maxSimilarity = similarity;
        }
        
        // Small delay to avoid overwhelming servers
        await new Promise(resolve => setTimeout(resolve, 200));
        
      } catch (error) {
        console.error(`Error processing ${url}:`, error.message);
      }
    }

    // Sort results by similarity
    results.sort((a, b) => b.similarity - a.similarity);

    res.json({
      isPlagiarized,
      maxSimilarity: parseFloat(maxSimilarity.toFixed(4)),
      sources: results,
      totalSourcesChecked: urls.length,
      message: results.length > 0 ? 
        `Found ${results.length} potential sources` : 
        'No matching sources found',
      searchMethods: {
        totalUrls: urls.length,
        sourcesWithMatches: results.length
      }
    });

  } catch (error) {
    console.error('Plagiarism check failed:', error.message);
    res.status(500).json({ 
      error: 'Plagiarism check failed',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// === Helper function to extract title from URL ===
const extractTitle = (url) => {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '') + urlObj.pathname.split('/').pop();
  } catch {
    return 'Unknown Source';
  }
};

export default { CheckPlagiarism };
