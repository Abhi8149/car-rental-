import { NextResponse } from "next/server";
import { reverseGeocodeCoordinates } from "@/lib/geocoding";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get("lat") || "");
    const lng = parseFloat(searchParams.get("lng") || "");

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json(
        { error: "Latitude and longitude are required" },
        { status: 400 }
      );
    }

    console.log(`Latitude of address is ${lat} and longitude ${lng}`)
    const address = await reverseGeocodeCoordinates(lat, lng);

    if (!address) {
      return NextResponse.json(
        { error: "Unable to resolve address for current location" },
        { status: 404 }
      );
    }

    return NextResponse.json({ address });
  } catch (error) {
    console.error("Reverse geocode error:", error);
    return NextResponse.json(
      { error: "Failed to resolve address" },
      { status: 500 }
    );
  }
}
