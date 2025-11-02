import mongoose from "mongoose";

const authConfigSchema = new mongoose.Schema({
  id: { type: String },
  toolkitName: { type: String },
  connectedAccountId: { type: String },
  connectionStatus: { type: String },
  token: { type: String },
  authConfigId: { type: String },
  accessStatus: { type: String, default: "active" },
});

const userToolsKitAuthConfigSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  authConfigs: [authConfigSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

userToolsKitAuthConfigSchema.index({
  userId: 1,
  "authConfigs.connectedAccountId": 1,
});

const UserToolsKitAuthConfig = mongoose.model(
  "UserToolsKitAuthConfig",
  userToolsKitAuthConfigSchema
);

export default UserToolsKitAuthConfig;
