import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  room: { type: String, required: true, index: true },
  author: { type: String, required: true },
  role: { type: String, enum: ["client", "conseiller"], required: true },
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Message", messageSchema);
