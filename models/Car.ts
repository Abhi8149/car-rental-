import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICar extends Document {
  _id: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  carName: string;
  carModel: string;
  photos: string[];
  videos: string[];
  pricePerKm: number;
  isAC: boolean;
  additionalDetails?: string;
  averageRating: number;
  totalRatings: number;
  isAvailable: boolean;
  createdAt: Date;
}

const CarSchema = new Schema<ICar>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    carName: { type: String, required: true },
    carModel: { type: String, required: true },
    photos: [{ type: String }],
    videos: [{ type: String }],
    pricePerKm: { type: Number, required: true },
    isAC: { type: Boolean, default: false },
    additionalDetails: { type: String },
    averageRating: { type: Number, default: 0 },
    totalRatings: { type: Number, default: 0 },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

CarSchema.index({ ownerId: 1 });
CarSchema.index({ ownerId: 1, createdAt: -1 });
CarSchema.index({ isAvailable: 1, createdAt: -1 });
CarSchema.index({ averageRating: -1, totalRatings: -1 });

const Car: Model<ICar> =
  mongoose.models.Car || mongoose.model<ICar>("Car", CarSchema);

export default Car;
