import mongoose from "mongoose";
const editAudio = mongoose.Schema(
  {
    text: { type: String },
    audio: { type: String },
    originalAudio: { type: String },
    email: { type: String },
    model: { type: String },
    voice: { type: String },
    language: { type: String },
    createDate: { type: Date, default: Date.now() },
  },
  { versionKey: false }
);
const editAudioModel = mongoose.model("editAudioFile", editAudio);
export default editAudioModel;
