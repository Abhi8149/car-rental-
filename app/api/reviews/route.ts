import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { getClientIdentifier, parsePagination } from "@/lib/api-utils";
import { consumeRateLimitToken } from "@/lib/rate-limit";
import Review from "@/models/Review";
import Car from "@/models/Car";
import Booking from "@/models/Booking";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const carId = searchParams.get("carId");
    const { skip, limit, page } = parsePagination(searchParams);

    if (!carId) {
      return NextResponse.json(
        { error: "Car ID is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const [reviews, total] = await Promise.all([
      Review.find({ carId })
        .populate("customerId", "name")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.countDocuments({ carId }),
    ]);

    return NextResponse.json(reviews, {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=120",
        "X-Total-Count": total.toString(),
        "X-Page": page.toString(),
        "X-Limit": limit.toString(),
      },
    });
  } catch (error) {
    console.error("Get reviews error:", error);
    return NextResponse.json(
      { error: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const clientKey = `reviews-create:${getClientIdentifier(request)}`;
    if (!consumeRateLimitToken(clientKey, 10, 0.2)) {
      return NextResponse.json(
        { error: "Too many review submissions. Please try again later." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "customer") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { carId, bookingId, rating, comment } = body;

    if (!carId || !bookingId || !rating) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Verify booking exists and belongs to user
    const booking = await Booking.findById(bookingId);
    if (!booking || booking.customerId.toString() !== session.user.id) {
      return NextResponse.json({ error: "Invalid booking" }, { status: 400 });
    }

    // Check if review already exists for this booking
    const existingReview = await Review.findOne({ bookingId });
    if (existingReview) {
      return NextResponse.json(
        { error: "Review already submitted for this booking" },
        { status: 400 }
      );
    }

    const review = await Review.create({
      carId,
      customerId: session.user.id,
      bookingId,
      rating,
      comment,
    });

    // Update car rating
    const allReviews = await Review.find({ carId });
    const totalRatings = allReviews.length;
    const averageRating =
      allReviews.reduce((sum, r) => sum + r.rating, 0) / totalRatings;

    await Car.findByIdAndUpdate(carId, {
      averageRating: Math.round(averageRating * 10) / 10,
      totalRatings,
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error("Create review error:", error);
    return NextResponse.json(
      { error: "Failed to create review" },
      { status: 500 }
    );
  }
}
