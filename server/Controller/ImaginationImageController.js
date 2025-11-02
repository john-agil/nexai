import fs from "fs/promises";
import path from "path";
import base64 from "base64-js";
import axios from "axios";
import OpenAI from "openai";
import imaginationModel from "../DataModel/ImaginationImageModel.js";
import userModel from "../DataModel/AuthDataModel.js";
import packageModel from "../DataModel/packageModel.js";
import openAiApiModel from "../DataModel/OpenAISettingModel.js";

async function getOpenAIKey() {
  try {
    const settings = await openAiApiModel.findOne();
    if (
      settings &&
      typeof settings.openai === "object" &&
      settings.openai.key
    ) {
      return settings.openai.key;
    }
    if (typeof settings.openai === "string") {
      return settings.openai;
    }
    return null;
  } catch (error) {
    console.error("Error fetching OpenAI API key:", error);
    return null;
  }
}

const CaptionImagesFolder = "./AllFile/ImaginationFile";

function getLastFileNumber(files) {
  if (!files || files.length === 0) return null;
  const sortedFiles = files.sort();
  return sortedFiles[sortedFiles.length - 1];
}

function analyzeInstruction(instruction) {
  const lowerInstruction = instruction.toLowerCase();

  const requestTypes = {
    text_addition: {
      keywords: [
        "add text",
        "write",
        "text saying",
        "words",
        "caption",
        "title",
        "label",
        "sign",
      ],
      confidence: 0,
    },

    background_change: {
      keywords: [
        "background",
        "bg",
        "backdrop",
        "behind",
        "scenery",
        "setting",
        "replace background",
      ],
      preserveKeywords: [
        "keep",
        "preserve",
        "maintain",
        "same",
        "don't change",
        "not change",
        "only bg",
      ],
      confidence: 0,
    },

    object_modification: {
      keywords: [
        "add",
        "remove",
        "change",
        "replace",
        "modify",
        "put",
        "place",
        "insert",
      ],
      confidence: 0,
    },

    style_change: {
      keywords: [
        "style",
        "artistic",
        "cartoon",
        "realistic",
        "painting",
        "sketch",
        "vintage",
        "modern",
      ],
      confidence: 0,
    },

    lighting_color: {
      keywords: [
        "lighting",
        "bright",
        "dark",
        "color",
        "saturation",
        "contrast",
        "exposure",
      ],
      confidence: 0,
    },

    recreation: {
      keywords: [
        "make",
        "create",
        "generate",
        "new image",
        "similar to",
        "like this",
      ],
      confidence: 0,
    },
  };

  Object.keys(requestTypes).forEach((type) => {
    const config = requestTypes[type];
    let score = 0;

    config.keywords.forEach((keyword) => {
      if (lowerInstruction.includes(keyword)) {
        score += 1;
      }
    });

    if (type === "background_change" && config.preserveKeywords) {
      const hasPreserve = config.preserveKeywords.some((keyword) =>
        lowerInstruction.includes(keyword)
      );
      if (hasPreserve) score += 2;
    }

    requestTypes[type].confidence = score;
  });

  // Find the most likely request type
  const mostLikely = Object.keys(requestTypes).reduce((a, b) =>
    requestTypes[a].confidence > requestTypes[b].confidence ? a : b
  );

  return {
    primaryType: mostLikely,
    confidence: requestTypes[mostLikely].confidence,
    allScores: requestTypes,
    isAmbiguous: requestTypes[mostLikely].confidence <= 1,
  };
}

// Enhanced image analysis based on instruction type
async function analyzeImageWithContext(
  openai,
  base64Image,
  mimeType,
  instruction,
  instructionType
) {
  let analysisPrompt = "";

  switch (instructionType.primaryType) {
    case "text_addition":
      analysisPrompt = `You are an expert image analyzer specializing in text placement and design.
Analyze this image for:
1. Current text/signs visible in the image
2. Best locations for adding new text (considering composition, readability, and aesthetics)
3. Appropriate text styles that would fit the image (font style, size, color recommendations)
4. Overall image description for context

User wants to: ${instruction}`;
      break;

    case "background_change":
      analysisPrompt = `You are an expert image analyst focusing on background replacement.
Provide extremely detailed analysis of:
1. EXACT description of all people/subjects (facial features, clothing, poses, expressions, hair, skin tone, age, body position)
2. Current background and lighting
3. How lighting affects the subjects
4. Image composition and framing

This analysis will be used to recreate the EXACT same people with a different background.
User instruction: ${instruction}`;
      break;

    case "object_modification":
      analysisPrompt = `You are an expert image analyst for object modification.
Analyze this image for:
1. All objects currently in the image and their positions
2. Lighting and shadows
3. Image style and quality
4. Spatial relationships between objects
5. Best approach for the requested modification

User wants to: ${instruction}`;
      break;

    case "style_change":
      analysisPrompt = `You are an expert image analyst for style transformation.
Analyze this image for:
1. Current style, lighting, and artistic qualities
2. Main subjects and their characteristics
3. Composition and framing
4. Color palette and mood
5. Technical aspects (depth of field, camera angle, etc.)

User wants to change style: ${instruction}`;
      break;

    case "lighting_color":
      analysisPrompt = `You are an expert image analyst for lighting and color modification.
Analyze this image for:
1. Current lighting setup and direction
2. Color temperature and mood
3. Shadows and highlights
4. Subject positioning and how lighting affects them
5. Overall atmosphere

User wants to modify: ${instruction}`;
      break;

    default: // recreation or general
      analysisPrompt = `You are an expert creative image analyzer.
Provide comprehensive analysis of this image including:
1. All visual elements in detail
2. Style and artistic qualities  
3. Lighting and composition
4. Mood and atmosphere
5. Technical aspects

User instruction: ${instruction}`;
  }

  const payload = {
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: analysisPrompt,
          },
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType};base64,${base64Image}`,
              detail: "high",
            },
          },
        ],
      },
    ],
    max_tokens: 2500,
  };

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${await getOpenAIKey()}`,
  };

  const response = await axios.post(
    "https://api.openai.com/v1/chat/completions",
    payload,
    { headers }
  );

  return response.data.choices[0].message.content;
}

// Generate specialized DALL-E prompts based on instruction type
function generateSpecializedPrompt(
  analysisResult,
  userInstruction,
  instructionType
) {
  let basePrompt =
    "You are a world-class professional photographer and digital artist with 40 years of experience. ";
  let specificInstructions = "";

  switch (instructionType.primaryType) {
    case "text_addition":
      specificInstructions = `Your task is to add text to an image while maintaining photorealistic quality.

REQUIREMENTS:
- Add the requested text naturally and professionally
- Choose appropriate font style, size, and placement based on the image context
- Ensure text is readable and well-integrated
- Maintain the original image quality and realism
- Consider lighting effects on the text (shadows, reflections if appropriate)

Original image analysis: ${analysisResult}

Text to add: ${userInstruction}

Create a photorealistic image with professional text integration.`;
      break;

    case "background_change":
      specificInstructions = `Your task is to change ONLY the background while keeping all people/subjects EXACTLY identical.

CRITICAL REQUIREMENTS:
- Keep ALL people/subjects EXACTLY as described: same faces, same clothing, same poses, same expressions
- Preserve all facial features, hair, skin tones, and clothing details PRECISELY
- Maintain the same lighting on the people
- Change ONLY the background according to the user's request
- Keep the same image composition and framing

Original analysis: ${analysisResult}

Background change request: ${userInstruction}

Create a photorealistic image with the exact same subjects but new background.`;
      break;

    case "object_modification":
      specificInstructions = `Your task is to modify objects in the image according to the user's request.

REQUIREMENTS:
- Follow the user's object modification request precisely
- Maintain photorealistic quality and consistency
- Ensure proper lighting, shadows, and spatial relationships
- Keep the overall composition balanced
- Preserve the image's original style and quality

Original image analysis: ${analysisResult}

Modification request: ${userInstruction}

Create a photorealistic image with the requested object modifications.`;
      break;

    case "style_change":
      specificInstructions = `Your task is to transform the image style while preserving the main subjects and composition.

REQUIREMENTS:
- Apply the requested style transformation
- Maintain the identity and positioning of main subjects
- Ensure the new style is consistent throughout the image
- Preserve important details while adapting to the new style
- Create a cohesive artistic vision

Original image analysis: ${analysisResult}

Style change request: ${userInstruction}

Create an image with the requested style transformation.`;
      break;

    case "lighting_color":
      specificInstructions = `Your task is to modify the lighting and/or colors while preserving all other elements.

REQUIREMENTS:
- Apply the requested lighting/color changes
- Maintain all subjects and objects in their original positions
- Ensure realistic lighting physics and color relationships
- Preserve the overall composition and style
- Create natural-looking results

Original image analysis: ${analysisResult}

Lighting/color modification request: ${userInstruction}

Create a photorealistic image with the requested lighting/color changes.`;
      break;

    default:
      specificInstructions = `Your task is to create a new image based on the analysis and user's creative instruction.

REQUIREMENTS:
- Follow the user's instruction precisely and creatively
- Maintain professional, high-quality output
- Apply your expertise to enhance the creative vision
- Ensure photorealistic quality unless another style is specifically requested

Original image analysis: ${analysisResult}

Creative instruction: ${userInstruction}

Create a professional, high-quality image following the user's instruction.`;
  }

  return basePrompt + specificInstructions;
}

export const ImaginationImage = async (req, res) => {
  try {
    const apiKey = await getOpenAIKey();
    if (!apiKey) {
      return res.status(500).json({ error: "API key not found" });
    }

    const openai = new OpenAI({ apiKey });
    const { inputMessage } = req.body;
    const { email } = req.headers;

    // Validate user and package
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: "User not found" });
    }

    const userPackage = await packageModel.aggregate([
      {
        $match: {
          packageType: user.plan,
          packageDuration: user.packageTime,
        },
      },
    ]);

    if (!userPackage || userPackage.length === 0) {
      return res
        .status(500)
        .json({ error: "User package information not found" });
    }

    const selectedPackage = userPackage[0];
    if (user.apiUseImagination >= selectedPackage.imagination) {
      return res
        .status(402)
        .json({ error: "Access limit exceeded for image generation" });
    }

    // Get the latest image
    const files = await fs.readdir(CaptionImagesFolder);
    if (!files.length) {
      return res.status(400).json({ error: "No images found in folder" });
    }

    const latestFile = getLastFileNumber(files);
    if (!latestFile) {
      return res.status(400).json({ error: "No valid image file found" });
    }

    const imagePath = path.join(CaptionImagesFolder, latestFile);
    const rawImageData = await fs.readFile(imagePath);
    const base64Image = base64.fromByteArray(rawImageData);

    const ext = path.extname(imagePath).toLowerCase().replace(".", "");
    const mimeType = `image/${ext === "jpg" ? "jpeg" : ext}`;

    const timestamp = new Date().toISOString();

    // Save user instruction
    await imaginationModel.create({
      email,
      sender: "user",
      timestamp,
      originalImage: latestFile,
      instructionText: inputMessage,
    });

    // Analyze the instruction to determine the best approach
    const instructionAnalysis = analyzeInstruction(inputMessage);

    // Analyze the image with context
    const imageAnalysis = await analyzeImageWithContext(
      openai,
      base64Image,
      mimeType,
      inputMessage,
      instructionAnalysis
    );

    // Generate specialized DALL-E prompt
    const dallePrompt = generateSpecializedPrompt(
      imageAnalysis,
      inputMessage,
      instructionAnalysis
    );

    // Estimate token usage
    const gptTokenUsed = Math.ceil(imageAnalysis.split(" ").length * 1.3);
    const dalleTokenEstimate = Math.ceil(dallePrompt.split(" ").length * 1.3);
    const totalTokenUsed = gptTokenUsed + dalleTokenEstimate;

    // Generate the image with DALL-E
    const responseImage = await openai.images.generate({
      model: "dall-e-3",
      prompt: dallePrompt,
      size: "1024x1024",
      quality: "hd",
    });

    const imageUrl = responseImage.data[0].url;
    const imagePathSaved = `${Date.now()}.jpg`;
    const filePath = path.join(CaptionImagesFolder, imagePathSaved);

    // Download and save the generated image
    const imageFile = await axios({
      url: imageUrl,
      method: "GET",
      responseType: "stream",
    });

    await new Promise((resolve, reject) => {
      const writer = require("fs").createWriteStream(filePath);
      imageFile.data.pipe(writer);
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    const imageUrlSaved = `/ImaginationFile/${imagePathSaved}`;

    // Save the generated result
    await imaginationModel.create({
      email,
      sender: "bot",
      generatedImg: imageUrlSaved,
      timestamp,
    });

    // Update user token usage
    await userModel.findOneAndUpdate(
      { email },
      {
        $inc: {
          apiUseImagination: totalTokenUsed,
        },
      }
    );

    res.status(200).json({
      success: true,
      messages: imageAnalysis,
      image: imageUrlSaved,
      instructionType: instructionAnalysis.primaryType,
      confidence: instructionAnalysis.confidence,
      processing_info: {
        detected_intent: instructionAnalysis.primaryType,
        confidence_score: instructionAnalysis.confidence,
        tokens_used: totalTokenUsed,
      },
    });
  } catch (error) {
    console.error("Image generation error:", error.message);
    res.status(400).json({
      success: false,
      error: "Failed to generate image. Please try again.",
      details: error.message,
    });
  }
};

export const imaginationImageData = async (req, res) => {
  try {
    const email = req.headers["email"];
    const aggregationResult = await imaginationModel.aggregate([
      { $match: { email: email } },
      {
        $addFields: {
          timestamp: { $toDate: "$timestamp" },
        },
      },
      { $sort: { timestamp: -1 } },
      {
        $facet: {
          data: [],
          total: [{ $count: "total" }],
        },
      },
    ]);

    const data = aggregationResult[0]?.data || [];
    const totalCount = aggregationResult[0]?.total?.[0]?.total || 0;

    res.status(200).json({
      status: "success",
      data: { data, totalCount },
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ status: "failed", error: error.message, data: null });
  }
};

export default {
  ImaginationImage,
  imaginationImageData,
};
