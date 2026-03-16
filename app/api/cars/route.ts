import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { getClientIdentifier, parsePagination } from "@/lib/api-utils";
import { consumeRateLimitToken } from "@/lib/rate-limit";
import Car from "@/models/Car";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const ownerId = searchParams.get("ownerId");
    const { skip, limit, page } = parsePagination(searchParams);

    await connectToDatabase();

    const query = ownerId ? { ownerId } : {};
    const [cars, total] = await Promise.all([
      Car.find(query)
        .populate("ownerId", "name phone address shopImage")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Car.countDocuments(query),
    ]);

    return NextResponse.json(cars, {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=30, stale-while-revalidate=60",
        "X-Total-Count": total.toString(),
        "X-Page": page.toString(),
        "X-Limit": limit.toString(),
      },
    });
  } catch (error) {
    console.error("Get cars error:", error);
    return NextResponse.json(
      { error: "Failed to fetch cars" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const clientKey = `cars-create:${getClientIdentifier(request)}`;
    if (!consumeRateLimitToken(clientKey, 30, 0.5)) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== "owner") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      carName,
      carModel,
      photos,
      videos,
      pricePerKm,
      isAC,
      additionalDetails,
    } = body;

    if (!carName || !carModel || !pricePerKm) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const car = await Car.create({
      ownerId: session.user.id,
      carName,
      carModel,
      photos: photos || [],
      videos: videos || [],
      pricePerKm,
      isAC: isAC || false,
      additionalDetails,
    });

    return NextResponse.json(car, { status: 201 });
  } catch (error) {
    console.error("Create car error:", error);
    return NextResponse.json(
      { error: "Failed to create car" },
      { status: 500 }
    );
  }
}
