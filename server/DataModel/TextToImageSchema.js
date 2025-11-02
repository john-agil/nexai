import mongoose from "mongoose";

const imageSchema = new mongoose.Schema({
    email: { type: String, required: true },

    imagePrompt: { type: String, },
    imgsQuality: { type: String },
    imageSize: { type: String },
    imageStyle: { type: String },
    imageMode: { type: String },
    selectedTemplate: { type: String },
    selectedImageModel: { type: String },

    url: { type: String, },

    numberOfImages: { type: Number, default: 1 },

    timestamp: { type: Date, default: Date.now },
});


const TextToImageModel = mongoose.model("TextToImageData", imageSchema);

export default TextToImageModel;
