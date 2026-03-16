import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { getClientIdentifier } from "@/lib/api-utils";
import { consumeRateLimitToken } from "@/lib/rate-limit";
import Car from "@/models/Car";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ carId: string }> }
) {
  try {
    const { carId } = await params;
    await connectToDatabase();

    const car = await Car.findById(carId).populate(
      "ownerId",
      "name phone address shopImage"
    ).lean();

    if (!car) {
      return NextResponse.json({ error: "Car not found" }, { status: 404 });
    }

    return NextResponse.json(car, {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("Get car error:", error);
    return NextResponse.json({ error: "Failed to fetch car" }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ carId: string }> }
) {
  try {
    const clientKey = `cars-update:${getClientIdentifier(request)}`;
    if (!consumeRateLimitToken(clientKey, 40, 0.8)) {
      return NextResponse.json(
        { error: "Too many update requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);
    const { carId } = await params;

    if (!session || session.user.role !== "owner") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    await connectToDatabase();

    const car = await Car.findById(carId);

    if (!car) {
      return NextResponse.json({ error: "Car not found" }, { status: 404 });
    }

    if (car.ownerId.toString() !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const updatedCar = await Car.findByIdAndUpdate(
      carId,
      {
        carName: body.carName,
        carModel: body.carModel,
        photos: body.photos,
        videos: body.videos,
        pricePerKm: body.pricePerKm,
        isAC: body.isAC,
        additionalDetails: body.additionalDetails,
        isAvailable: body.isAvailable,
      },
      { new: true }
    );

    return NextResponse.json(updatedCar);
  } catch (error) {
    console.error("Update car error:", error);
    return NextResponse.json(
      { error: "Failed to update car" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ carId: string }> }
) {
  try {
    const clientKey = `cars-delete:${getClientIdentifier(request)}`;
    if (!consumeRateLimitToken(clientKey, 20, 0.5)) {
      return NextResponse.json(
        { error: "Too many delete requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);
    const { carId } = await params;

    if (!session || session.user.role !== "owner") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const car = await Car.findById(carId);

    if (!car) {
      return NextResponse.json({ error: "Car not found" }, { status: 404 });
    }

    if (car.ownerId.toString() !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await Car.findByIdAndDelete(carId);

    return NextResponse.json({ message: "Car deleted successfully" });
  } catch (error) {
    console.error("Delete car error:", error);
    return NextResponse.json(
      { error: "Failed to delete car" },
      { status: 500 }
    );
  }
}
