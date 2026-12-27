import mongoose, { Schema } from "mongoose";
const authTokenSchema = new Schema({ userId: { type: Schema.Types.ObjectId, required: true, index: true }, digest: { type: String, required: true, unique: true }, purpose: { type: String, enum: ["session", "verify", "reset"], required: true }, expiresAt: { type: Date, required: true } }, { versionKey: false });
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.model("AuthToken", authTokenSchema);