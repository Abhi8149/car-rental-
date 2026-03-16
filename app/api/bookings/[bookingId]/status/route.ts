import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { getClientIdentifier } from "@/lib/api-utils";
import { consumeRateLimitToken } from "@/lib/rate-limit";
import Booking from "@/models/Booking";
import Notification from "@/models/Notification";
import Car from "@/models/Car";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  try {
    const clientKey = `booking-status-update:${getClientIdentifier(request)}`;
    if (!consumeRateLimitToken(clientKey, 30, 1)) {
      return NextResponse.json(
        { error: "Too many status updates. Please slow down." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);
    const { bookingId } = await params;

    if (!session || session.user.role !== "owner") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { status } = body;

    if (!["confirmed", "rejected", "completed"].includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    await connectToDatabase();

    const booking = await Booking.findById(bookingId).populate("carId");

    if (!booking) {
      return NextResponse.json(
        { error: "Booking not found" },
        { status: 404 }
      );
    }

    if (booking.ownerId.toString() !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    booking.status = status;
    await booking.save();

    // Create notification for customer
    const car = await Car.findById(booking.carId);
    const notificationType =
      status === "confirmed" ? "booking_confirmed" : "booking_rejected";
    const message =
      status === "confirmed"
        ? `Your booking for ${car?.carName} has been confirmed! Contact the owner to arrange pickup.`
        : `Your booking for ${car?.carName} has been rejected.`;

    await Notification.create({
      userId: booking.customerId,
      message,
      type: notificationType,
      bookingId: booking._id,
    });

    return NextResponse.json(booking);
  } catch (error) {
    console.error("Update booking status error:", error);
    return NextResponse.json(
      { error: "Failed to update booking status" },
      { status: 500 }
    );
  }
}
