// Required modules
const tf = require("@tensorflow/tfjs-node");
const use = require("@tensorflow-models/universal-sentence-encoder");

let globalModel = null;

const documentCorpus = [
  "This is a sample document for testing plagiarism detection.",
  "Machine learning is a subset of artificial intelligence.",
  "Natural language processing helps computers understand human language.",
  "Deep learning uses neural networks with multiple layers.",
  "Content similarity detection is important for academic integrity.",
];

async function loadModel() {
  if (!globalModel) {
    console.log("Loading Universal Sentence Encoder model...");
    try {
      globalModel = await use.load();
      console.log("Model loaded successfully");
    } catch (error) {
      console.error("Error loading model:", error);
      throw new Error("Failed to load TensorFlow model");
    }
  }
  return globalModel;
}

// Main similarity check function
exports.checkContentSimilarity = async (req, res) => {
  const {
    text,
    threshold = 0.8,
    maxResults = 5,
    minSimilarity = 0.3,
    searchType = "basic",
  } = req.body;

  if (!text || typeof text !== "string" || text.trim().length < 10) {
    return res.status(400).json({
      error: "Valid text is required (min 10 characters).",
      success: false,
    });
  }

  if (threshold < 0 || threshold > 1) {
    return res.status(400).json({
      error: "Threshold must be between 0 and 1.",
      success: false,
    });
  }

  const startTime = Date.now();

  try {
    const model = await loadModel();
    const texts = [text, ...documentCorpus];
    const embeddings = await model.embed(texts);

    const inputEmbedding = embeddings.slice([0, 0], [1, -1]);
    const corpusEmbeddings = embeddings.slice([1, 0], [-1, -1]);

    const similarities = tf
      .matMul(inputEmbedding, corpusEmbeddings, false, true)
      .squeeze();
    const similarityScores = await similarities.array();

    // Clean up tensors to prevent memory leaks
    embeddings.dispose();
    inputEmbedding.dispose();
    corpusEmbeddings.dispose();
    similarities.dispose();

    // Find all matches above minimum similarity
    const allMatches = similarityScores
      .map((score, index) => ({
        index,
        score: parseFloat(score.toFixed(4)),
        text: documentCorpus[index],
        length: documentCorpus[index].length,
        // Calculate match percentage
        matchPercentage: parseFloat((score * 100).toFixed(2)),
      }))
      .filter((match) => match.score >= minSimilarity)
      .sort((a, b) => b.score - a.score)
      .slice(0, maxResults);

    // Get the best match
    const bestMatch = allMatches[0];
    const isPlagiarized = bestMatch ? bestMatch.score > threshold : false;

    // Enhanced response structure
    const response = {
      success: true,
      query: {
        text: text.substring(0, 200) + (text.length > 200 ? "..." : ""),
        length: text.length,
        wordCount: text.split(/\s+/).length,
        threshold: parseFloat(threshold.toFixed(2)),
        searchType,
      },
      detection: {
        isPlagiarized,
        overallScore: bestMatch ? bestMatch.score : 0,
        matchPercentage: bestMatch ? bestMatch.matchPercentage : 0,
        riskLevel: getRiskLevel(bestMatch ? bestMatch.score : 0, threshold),
        totalMatches: allMatches.length,
      },
      matches: allMatches.map((match) => ({
        score: match.score,
        matchPercentage: match.matchPercentage,
        text: match.text,
        textLength: match.length,
        textPreview:
          match.text.substring(0, 150) + (match.text.length > 150 ? "..." : ""),
        riskLevel: getRiskLevel(match.score, threshold),
      })),
      analysis: {
        highestSimilarity: bestMatch ? bestMatch.score : 0,
        averageSimilarity:
          allMatches.length > 0
            ? parseFloat(
                (
                  allMatches.reduce((sum, match) => sum + match.score, 0) /
                  allMatches.length
                ).toFixed(4)
              )
            : 0,
        matchesAboveThreshold: allMatches.filter(
          (match) => match.score > threshold
        ).length,
        suggestions: generateSuggestions(allMatches, threshold),
      },
      metadata: {
        processingTime: Date.now() - startTime,
        corpusSize: documentCorpus.length,
        timestamp: new Date().toISOString(),
      },
    };

    return res.json(response);
  } catch (error) {
    console.error("Similarity check error:", error);
    return res.status(500).json({
      error: "Internal server error while checking content.",
      success: false,
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

// Advanced search with additional filters
exports.advancedContentSearch = async (req, res) => {
  const {
    text,
    threshold = 0.8,
    maxResults = 10,
    minSimilarity = 0.1,
    minLength = 0,
    maxLength = Infinity,
    sortBy = "similarity",
    includeAnalysis = true,
  } = req.body;

  if (!text || typeof text !== "string" || text.trim().length < 10) {
    return res.status(400).json({
      error: "Valid text is required (min 10 characters).",
      success: false,
    });
  }

  const startTime = Date.now();

  try {
    const model = await loadModel();
    const texts = [text, ...documentCorpus];
    const embeddings = await model.embed(texts);

    const inputEmbedding = embeddings.slice([0, 0], [1, -1]);
    const corpusEmbeddings = embeddings.slice([1, 0], [-1, -1]);

    const similarities = tf
      .matMul(inputEmbedding, corpusEmbeddings, false, true)
      .squeeze();
    const similarityScores = await similarities.array();

    // Clean up tensors
    embeddings.dispose();
    inputEmbedding.dispose();
    corpusEmbeddings.dispose();
    similarities.dispose();

    // Advanced filtering and sorting
    let matches = similarityScores
      .map((score, index) => ({
        index,
        score: parseFloat(score.toFixed(4)),
        text: documentCorpus[index],
        length: documentCorpus[index].length,
        matchPercentage: parseFloat((score * 100).toFixed(2)),
        wordCount: documentCorpus[index].split(/\s+/).length,
      }))
      .filter(
        (match) =>
          match.score >= minSimilarity &&
          match.length >= minLength &&
          match.length <= maxLength
      );

    // Sort based on criteria
    switch (sortBy) {
      case "length":
        matches.sort((a, b) => b.length - a.length);
        break;
      case "alphabetical":
        matches.sort((a, b) => a.text.localeCompare(b.text));
        break;
      default:
        matches.sort((a, b) => b.score - a.score);
    }

    matches = matches.slice(0, maxResults);

    const response = {
      success: true,
      query: {
        text: text.substring(0, 200) + (text.length > 200 ? "..." : ""),
        filters: {
          threshold,
          minSimilarity,
          minLength,
          maxLength: maxLength === Infinity ? "unlimited" : maxLength,
          sortBy,
          maxResults,
        },
      },
      results: {
        totalFound: matches.length,
        matches: matches.map((match) => ({
          score: match.score,
          matchPercentage: match.matchPercentage,
          text: match.text,
          textLength: match.length,
          wordCount: match.wordCount,
          textPreview:
            match.text.substring(0, 200) +
            (match.text.length > 200 ? "..." : ""),
          riskLevel: getRiskLevel(match.score, threshold),
        })),
      },
      metadata: {
        processingTime: Date.now() - startTime,
        corpusSize: documentCorpus.length,
        timestamp: new Date().toISOString(),
      },
    };

    if (includeAnalysis) {
      response.analysis = {
        highestSimilarity: matches.length > 0 ? matches[0].score : 0,
        averageSimilarity:
          matches.length > 0
            ? parseFloat(
                (
                  matches.reduce((sum, match) => sum + match.score, 0) /
                  matches.length
                ).toFixed(4)
              )
            : 0,
        distribution: getScoreDistribution(matches),
        recommendations: generateAdvancedRecommendations(matches, threshold),
      };
    }

    return res.json(response);
  } catch (error) {
    console.error("Advanced search error:", error);
    return res.status(500).json({
      error: "Internal server error during advanced search.",
      success: false,
    });
  }
};

// Get detailed analysis for a specific match
exports.getMatchDetails = async (req, res) => {
  const { originalText, matchText } = req.body;

  if (!originalText || !matchText) {
    return res.status(400).json({
      error: "Both originalText and matchText are required.",
      success: false,
    });
  }

  try {
    const model = await loadModel();
    const embeddings = await model.embed([originalText, matchText]);

    const embedding1 = embeddings.slice([0, 0], [1, -1]);
    const embedding2 = embeddings.slice([1, 0], [2, -1]);

    const similarity = tf.matMul(embedding1, embedding2, false, true).squeeze();
    const score = await similarity.data();

    // Clean up tensors
    embeddings.dispose();
    embedding1.dispose();
    embedding2.dispose();
    similarity.dispose();

    const response = {
      success: true,
      comparison: {
        similarity: parseFloat(score[0].toFixed(4)),
        matchPercentage: parseFloat((score[0] * 100).toFixed(2)),
        originalLength: originalText.length,
        matchLength: matchText.length,
        lengthDifference: Math.abs(originalText.length - matchText.length),
        wordCountOriginal: originalText.split(/\s+/).length,
        wordCountMatch: matchText.split(/\s+/).length,
      },
      analysis: {
        lengthSimilarity: calculateLengthSimilarity(originalText, matchText),
        structuralSimilarity: calculateStructuralSimilarity(
          originalText,
          matchText
        ),
        riskAssessment: generateRiskAssessment(
          score[0],
          originalText,
          matchText
        ),
      },
      texts: {
        original: {
          text: originalText,
          preview:
            originalText.substring(0, 300) +
            (originalText.length > 300 ? "..." : ""),
        },
        match: {
          text: matchText,
          preview:
            matchText.substring(0, 300) + (matchText.length > 300 ? "..." : ""),
        },
      },
    };

    return res.json(response);
  } catch (error) {
    console.error("Match details error:", error);
    return res.status(500).json({
      error: "Internal server error while getting match details.",
      success: false,
    });
  }
};

// Bulk similarity check
exports.bulkSimilarityCheck = async (req, res) => {
  const { texts, threshold = 0.8 } = req.body;

  if (!Array.isArray(texts) || texts.length === 0) {
    return res.status(400).json({
      error: "Array of texts is required.",
      success: false,
    });
  }

  if (texts.length > 100) {
    return res.status(400).json({
      error: "Maximum 100 texts allowed per request.",
      success: false,
    });
  }

  const startTime = Date.now();

  try {
    const model = await loadModel();
    const results = [];

    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];

      if (!text || typeof text !== "string" || text.trim().length < 10) {
        results.push({
          index: i,
          error: "Invalid text (min 10 characters required)",
          success: false,
        });
        continue;
      }

      const allTexts = [text, ...documentCorpus];
      const embeddings = await model.embed(allTexts);

      const inputEmbedding = embeddings.slice([0, 0], [1, -1]);
      const corpusEmbeddings = embeddings.slice([1, 0], [-1, -1]);

      const similarities = tf
        .matMul(inputEmbedding, corpusEmbeddings, false, true)
        .squeeze();
      const similarityScores = await similarities.array();

      // Clean up tensors
      embeddings.dispose();
      inputEmbedding.dispose();
      corpusEmbeddings.dispose();
      similarities.dispose();

      const maxScore = Math.max(...similarityScores);
      const bestMatchIndex = similarityScores.indexOf(maxScore);

      results.push({
        index: i,
        success: true,
        isPlagiarized: maxScore > threshold,
        score: parseFloat(maxScore.toFixed(4)),
        matchPercentage: parseFloat((maxScore * 100).toFixed(2)),
        riskLevel: getRiskLevel(maxScore, threshold),
        matchedText:
          maxScore > threshold ? documentCorpus[bestMatchIndex] : null,
      });
    }

    return res.json({
      success: true,
      results,
      summary: {
        totalTexts: texts.length,
        plagiarizedCount: results.filter((r) => r.isPlagiarized).length,
        averageScore:
          results.reduce((sum, r) => sum + (r.score || 0), 0) / results.length,
        processingTime: Date.now() - startTime,
      },
    });
  } catch (error) {
    console.error("Bulk similarity check error:", error);
    return res.status(500).json({
      error: "Internal server error during bulk check.",
      success: false,
    });
  }
};

// Helper functions
function getRiskLevel(score, threshold) {
  if (score >= threshold) return "HIGH";
  if (score >= threshold * 0.7) return "MEDIUM";
  if (score >= threshold * 0.4) return "LOW";
  return "MINIMAL";
}

function generateSuggestions(matches, threshold) {
  const suggestions = [];

  if (matches.length === 0) {
    suggestions.push(
      "No similar content found. Content appears to be original."
    );
  } else {
    const highRiskMatches = matches.filter((match) => match.score > threshold);

    if (highRiskMatches.length > 0) {
      suggestions.push(
        `Found ${highRiskMatches.length} high-risk matches. Consider revising or citing sources.`
      );
    }

    if (matches.length > 5) {
      suggestions.push(
        "Multiple similar sources detected. Review for potential over-reliance on existing content."
      );
    }

    if (matches[0] && matches[0].score > 0.9) {
      suggestions.push(
        "Very high similarity detected. Content may be directly copied."
      );
    }
  }

  return suggestions;
}

function generateAdvancedRecommendations(matches, threshold) {
  const recommendations = [];

  if (matches.length === 0) {
    recommendations.push("Excellent! No similar content found.");
    return recommendations;
  }

  const highRisk = matches.filter((m) => m.score > threshold);
  const mediumRisk = matches.filter(
    (m) => m.score > threshold * 0.7 && m.score <= threshold
  );

  if (highRisk.length > 0) {
    recommendations.push(
      `${highRisk.length} high-risk matches found. Immediate review required.`
    );
  }

  if (mediumRisk.length > 0) {
    recommendations.push(
      `${mediumRisk.length} medium-risk matches. Consider paraphrasing or adding citations.`
    );
  }

  const avgScore =
    matches.reduce((sum, m) => sum + m.score, 0) / matches.length;
  if (avgScore > 0.6) {
    recommendations.push(
      "Overall high similarity. Content may lack originality."
    );
  }

  return recommendations;
}

function getScoreDistribution(matches) {
  const ranges = {
    "Very High (0.9-1.0)": 0,
    "High (0.7-0.9)": 0,
    "Medium (0.5-0.7)": 0,
    "Low (0.3-0.5)": 0,
    "Very Low (0.0-0.3)": 0,
  };

  matches.forEach((match) => {
    if (match.score >= 0.9) ranges["Very High (0.9-1.0)"]++;
    else if (match.score >= 0.7) ranges["High (0.7-0.9)"]++;
    else if (match.score >= 0.5) ranges["Medium (0.5-0.7)"]++;
    else if (match.score >= 0.3) ranges["Low (0.3-0.5)"]++;
    else ranges["Very Low (0.0-0.3)"]++;
  });

  return ranges;
}

function calculateLengthSimilarity(text1, text2) {
  const ratio =
    Math.min(text1.length, text2.length) / Math.max(text1.length, text2.length);
  return parseFloat(ratio.toFixed(4));
}

function calculateStructuralSimilarity(text1, text2) {
  const words1 = text1.toLowerCase().split(/\s+/);
  const words2 = text2.toLowerCase().split(/\s+/);

  const commonWords = words1.filter((word) => words2.includes(word));
  const similarity =
    commonWords.length / Math.max(words1.length, words2.length);

  return parseFloat(similarity.toFixed(4));
}

function generateRiskAssessment(score, originalText, matchText) {
  const assessment = {
    overallRisk: getRiskLevel(score, 0.8),
    factors: [],
  };

  if (score > 0.95) {
    assessment.factors.push("Extremely high semantic similarity");
  }

  const lengthRatio =
    Math.min(originalText.length, matchText.length) /
    Math.max(originalText.length, matchText.length);
  if (lengthRatio > 0.9) {
    assessment.factors.push("Very similar text length");
  }

  if (
    originalText
      .toLowerCase()
      .includes(matchText.toLowerCase().substring(0, 50))
  ) {
    assessment.factors.push("Potential direct copying detected");
  }

  return assessment;
}

exports.loadModel = loadModel;
