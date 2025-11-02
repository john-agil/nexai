import mongoose from "mongoose";
const textToAudio = mongoose.Schema(
  {
    text: { type: String },
    audio: { type: String },
    email: { type: String },
    model: { type: String },
    voice: { type: String },
    language: { type: String },
    createDate: { type: Date, default: Date.now() },
  },
  { versionKey: false }
);
const textToAudioModel = mongoose.model("AudioFile", textToAudio);
export default textToAudioModel;
