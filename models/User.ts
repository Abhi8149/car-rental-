import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  phone: string;
  password: string;
  role: "owner" | "customer";
  address?: string;
  profileImage?: string;
  shopImage?: string;
  location?: {
    lat: number;
    lng: number;
  };
  locationPoint?: {
    type: "Point";
    coordinates: [number, number];
  };
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["owner", "customer"], required: true },
    address: { type: String },
    profileImage: { type: String },
    shopImage: { type: String },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    locationPoint: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number],
      },
    },
  },
  { timestamps: true }
);

UserSchema.index({ "location.lat": 1, "location.lng": 1 });
UserSchema.index({ locationPoint: "2dsphere" });
UserSchema.index({ role: 1, createdAt: -1 });

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
