import fs from "fs";
import path from "path";

export const uploadBlogImage = (req, res) => {
  try {
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "No image uploaded" });
    }

    const imagePath = `/AllFile/Blog_image/${req.file.filename}`;
    console.log(imagePath);
    res.status(200).json({
      success: true,
      message: "Image uploaded successfully",
      imagePath,
    });
  } catch (error) {
    console.error("Image upload error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const removeBlogImageController = (req, res) => {
  try {
    const { imagePath } = req.body;

    if (!imagePath) {
      return res
        .status(400)
        .json({ success: false, message: "No image path provided" });
    }

    const cleanPath = imagePath.startsWith("/")
      ? imagePath.slice(1)
      : imagePath;
    const absolutePath = path.join(__dirname, "../../", cleanPath);

    if (fs.existsSync(absolutePath)) {
      // If the file exists, delete it
      fs.unlinkSync(absolutePath);
      return res.status(200).json({
        success: true,
        message: "Image removed successfully",
      });
    } else {
      return res.status(200).json({
        success: true,
        message: "Image already removed or not found",
      });
    }
  } catch (error) {
    console.error("Image removal error:", error);
    res.status(500).json({ success: false, message: "Error removing image" });
  }
};

export default { uploadBlogImage, removeBlogImageController };
