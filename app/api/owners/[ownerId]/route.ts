import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Car from "@/models/Car";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ ownerId: string }> }
) {
  try {
    const { ownerId } = await params;
    await connectToDatabase();

    const owner = await User.findById(ownerId).select("-password").lean();

    if (!owner || owner.role !== "owner") {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 });
    }

    const cars = await Car.find({ ownerId }).sort({ createdAt: -1 }).lean();

    return NextResponse.json(
      {
        owner: {
          _id: owner._id,
          name: owner.name,
          phone: owner.phone,
          address: owner.address,
          shopImage: owner.shopImage,
          location: owner.location,
        },
        cars,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=30, s-maxage=30, stale-while-revalidate=60",
        },
      }
    );
  } catch (error) {
    console.error("Get owner error:", error);
    return NextResponse.json(
      { error: "Failed to fetch owner" },
      { status: 500 }
    );
  }
}
