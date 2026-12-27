import { Schema, model } from "mongoose";
const resultSchema = new Schema(
  {
    score: { type: Number, min: 0, max: 100, required: true },
    rubricVersion: { type: Number, min: 1 },
    summary: { type: String, required: true },
    strengths: [String],
    improvements: [String],
    missingKeywords: [String],
    breakdown: {
      type: [
        new Schema(
          {
            label: String,
            points: Number,
            max: Number,
            detail: String,
          },
          { _id: false },
        ),
      ],
      default: undefined,
    },
  },
  { _id: false },
);
const analysisSchema = new Schema(
  {
    source: String,
    previousScore: Number,
    originalText: { type: String, select: false },
    fingerprint: String,
    documentText: { type: String, select: false },
    edits: {
      type: [
        {
          start: Number,
          end: Number,
          original: String,
          replacement: String,
          reason: String,
        },
      ],
      default: undefined,
    },
    drafts: {
      type: [{ text: String, accepted: [Number], date: Date }],
      default: undefined,
    },
    correctedText: { type: String, maxlength: 40000, select: false },
    correctedScore: Number,
    correctedAt: Date,
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {type:String,trim:true,maxlength:100},
    fileName: { type: String, required: true, maxlength: 255 },
    jobDescription: { type: String, default: "", maxlength: 20000 },
    result: { type: resultSchema, required: true },
  },
  { timestamps: true },
);
analysisSchema.index({ userId: 1, createdAt: -1 });
export default model("Analysis", analysisSchema);
