import userModel from "../DataModel/AuthDataModel.js";
import articleGenerateModel from "../DataModel/ArticleGenerateModel.js";
import visionModel from "../DataModel/VisionModel.js";
import TextToImageModel from "../DataModel/TextToImageSchema.js";
import textToAudioModel from "../DataModel/textToAudio.js";
import codeModel from "../DataModel/CodeModel.js";
import CaptionImageModel from "../DataModel/CaptionImageModel.js";
import imaginationModel from "../DataModel/ImaginationImageModel.js";

export const getAllUserDataDashboard = async (req, res) => {
  const { email } = req.headers;

  if (!email) return res.status(400).json({ error: "Email is required." });

  try {
    const user = await userModel.findOne({ email });
    if (!user) return res.status(404).json({ error: "User not found." });

    const [
      articles,
      visions,
      textToImages,
      textToAudios,
      codes,
      captionImages,
      imaginations,
    ] = await Promise.all([
      articleGenerateModel.find({ email }),
      visionModel.find({ email }),
      TextToImageModel.find({ email }),
      textToAudioModel.find({ email }),
      codeModel.find({ email }),
      CaptionImageModel.find({ email }),
      imaginationModel.find({ email }),
    ]);

    res.status(200).json({
      email,
      totals: {
        articles: articles.length,
        vision: visions.length,
        textToImage: textToImages.length,
        textToAudio: textToAudios.length,
        code: codes.length,
        captionImage: captionImages.length,
        imagination: imaginations.length,
      },
      data: {
        articles,
        vision: visions,
        textToImage: textToImages,
        textToAudio: textToAudios,
        code: codes,
        captionImage: captionImages,
        imagination: imaginations,
      },
    });
  } catch (err) {
    console.error("Error fetching user data summary:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};

export default { getAllUserDataDashboard };
