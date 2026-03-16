import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import { getClientIdentifier } from "@/lib/api-utils";
import { consumeRateLimitToken } from "@/lib/rate-limit";
import { geocodeAddress, normalizeCoordinates } from "@/lib/geocoding";
import User from "@/models/User";

export async function POST(request: Request) {
  try {
    const clientKey = `auth-register:${getClientIdentifier(request)}`;
    if (!consumeRateLimitToken(clientKey, 8, 8 / 60)) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again in a minute." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { name, phone, password, role, address, shopImage, location } = body;

    if (!name || !phone || !password || !role) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (!["owner", "customer"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    await connectToDatabase();

    // Check if user already exists
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return NextResponse.json(
        { error: "Phone number already registered" },
        { status: 400 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    let resolvedLocation = normalizeCoordinates(location);

    if (role === "owner" && !resolvedLocation && address) {
      resolvedLocation = await geocodeAddress(address);
    }

    if (role === "owner" && !resolvedLocation) {
      return NextResponse.json(
        {
          error:
            "Unable to determine shop location. Please enter a valid address or provide latitude/longitude.",
        },
        { status: 400 }
      );
    }

    // Create user
    const user = await User.create({
      name,
      phone,
      password: hashedPassword,
      role,
      address: role === "owner" ? address : undefined,
      shopImage: role === "owner" ? shopImage : undefined,
      location: role === "owner" ? resolvedLocation : undefined,
      locationPoint:
        role === "owner" && resolvedLocation
          ? {
              type: "Point",
              coordinates: [resolvedLocation.lng, resolvedLocation.lat],
            }
          : undefined,
    });

    return NextResponse.json(
      {
        message: "User registered successfully",
        user: {
          id: user._id,
          name: user.name,
          phone: user.phone,
          role: user.role,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Failed to register user" },
      { status: 500 }
    );
  }
}
