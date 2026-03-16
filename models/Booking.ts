import mongoose, { Schema, Document, Model } from "mongoose";

export interface IBooking extends Document {
  _id: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId;
  carId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  pickupLocation: {
    address: string;
    lat?: number;
    lng?: number;
  };
  dropLocation: {
    address: string;
    lat?: number;
    lng?: number;
  };
  numberOfCars: number;
  fromDate: Date;
  toDate: Date;
  customerBudget?: number;
  additionalNote?: string;
  status: "pending" | "confirmed" | "rejected" | "completed";
  estimatedDistance?: number;
  createdAt: Date;
}

const BookingSchema = new Schema<IBooking>(
  {
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    carId: { type: Schema.Types.ObjectId, ref: "Car", required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    pickupLocation: {
      address: { type: String, required: true },
      lat: { type: Number },
      lng: { type: Number },
    },
    dropLocation: {
      address: { type: String, required: true },
      lat: { type: Number },
      lng: { type: Number },
    },
    numberOfCars: { type: Number, required: true, min: 1 },
    fromDate: { type: Date, required: true },
    toDate: { type: Date, required: true },
    customerBudget: { type: Number },
    additionalNote: { type: String },
    status: {
      type: String,
      enum: ["pending", "confirmed", "rejected", "completed"],
      default: "pending",
    },
    estimatedDistance: { type: Number },
  },
  { timestamps: true }
);

BookingSchema.index({ customerId: 1 });
BookingSchema.index({ ownerId: 1 });
BookingSchema.index({ status: 1 });
BookingSchema.index({ customerId: 1, status: 1, createdAt: -1 });
BookingSchema.index({ ownerId: 1, status: 1, createdAt: -1 });
BookingSchema.index({ carId: 1, createdAt: -1 });

const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>("Booking", BookingSchema);

export default Booking;
