import mongoose, {
  Document,
  Schema,
} from "mongoose";

export interface IRankingHistory
  extends Document {
  candidateId: string;
  candidateName: string;
  matchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  recommendation: string;
  createdAt: Date;
  updatedAt: Date;
}

const RankingHistorySchema =
  new Schema<IRankingHistory>(
    {
      candidateId: {
        type: String,
        required: true,
      },

      candidateName: {
        type: String,
        required: true,
      },

      matchScore: {
        type: Number,
        required: true,
        default: 0,
      },

      matchedSkills: {
        type: [String],
        default: [],
      },

      missingSkills: {
        type: [String],
        default: [],
      },

      recommendation: {
        type: String,
        default: "",
      },
    },
    {
      timestamps: true,
    }
  );

export default mongoose.model<IRankingHistory>(
  "RankingHistory",
  RankingHistorySchema
);