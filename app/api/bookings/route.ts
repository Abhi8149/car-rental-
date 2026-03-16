import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { getClientIdentifier, parsePagination } from "@/lib/api-utils";
import { consumeRateLimitToken } from "@/lib/rate-limit";
import { geocodeAddress, normalizeCoordinates } from "@/lib/geocoding";
import Booking from "@/models/Booking";
import Notification from "@/models/Notification";
import Car from "@/models/Car";
import Review from "@/models/Review";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const { skip, limit, page } = parsePagination(searchParams);

    await connectToDatabase();

    let query: Record<string, unknown> = {};

    if (session.user.role === "owner") {
      query.ownerId = session.user.id;
    } else {
      query.customerId = session.user.id;
    }

    if (status && status !== "all") {
      query.status = status;
    }

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .populate("carId", "carName carModel photos pricePerKm")
        .populate("customerId", "name phone")
        .populate("ownerId", "name phone address")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Booking.countDocuments(query),
    ]);

    // Attach hasReview flag so the frontend can hide the "Leave a Review" button
    // for bookings that have already been reviewed
    const bookingIds = bookings.map((b) => b._id);
    const reviews = await Review.find({ bookingId: { $in: bookingIds } }).select("bookingId");
    const reviewedSet = new Set(reviews.map((r) => r.bookingId.toString()));

    const bookingsWithReview = bookings.map((b) => ({
      ...b,
      hasReview: reviewedSet.has(b._id.toString()),
    }));

    return NextResponse.json(bookingsWithReview, {
      headers: {
        "Cache-Control": "private, max-age=0, s-maxage=10, stale-while-revalidate=20",
        "X-Total-Count": total.toString(),
        "X-Page": page.toString(),
        "X-Limit": limit.toString(),
      },
    });
  } catch (error) {
    console.error("Get bookings error:", error);
    return NextResponse.json(
      { error: "Failed to fetch bookings" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const clientKey = `bookings-create:${getClientIdentifier(request)}`;
    if (!consumeRateLimitToken(clientKey, 20, 0.4)) {
      return NextResponse.json(
        { error: "Too many booking requests. Please wait and try again." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "customer") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      carId,
      pickupLocation,
      dropLocation,
      numberOfCars,
      fromDate,
      toDate,
      customerBudget,
      additionalNote,
    } = body;

    if (
      !carId ||
      !pickupLocation ||
      !dropLocation ||
      !numberOfCars ||
      !fromDate ||
      !toDate
    ) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Get the car to find the owner
    const car = await Car.findById(carId);
    if (!car) {
      return NextResponse.json({ error: "Car not found" }, { status: 404 });
    }

    const pickupCoords =
      normalizeCoordinates(pickupLocation) ||
      (pickupLocation?.address
        ? await geocodeAddress(pickupLocation.address)
        : undefined);

    const dropCoords =
      normalizeCoordinates(dropLocation) ||
      (dropLocation?.address
        ? await geocodeAddress(dropLocation.address)
        : undefined);

    const booking = await Booking.create({
      customerId: session.user.id,
      carId,
      ownerId: car.ownerId,
      pickupLocation: {
        address: pickupLocation.address,
        lat: pickupCoords?.lat,
        lng: pickupCoords?.lng,
      },
      dropLocation: {
        address: dropLocation.address,
        lat: dropCoords?.lat,
        lng: dropCoords?.lng,
      },
      numberOfCars,
      fromDate: new Date(fromDate),
      toDate: new Date(toDate),
      customerBudget,
      additionalNote,
      status: "pending",
    });

    // Create notification for owner
    await Notification.create({
      userId: car.ownerId,
      message: `New booking request for ${car.carName} from ${session.user.name}`,
      type: "new_request",
      bookingId: booking._id,
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    console.error("Create booking error:", error);
    return NextResponse.json(
      { error: "Failed to create booking" },
      { status: 500 }
    );
  }
}
