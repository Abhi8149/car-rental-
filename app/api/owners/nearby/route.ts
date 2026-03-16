import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { parsePagination } from "@/lib/api-utils";
import User from "@/models/User";
import Car from "@/models/Car";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const latParam = searchParams.get("lat");
    const lngParam = searchParams.get("lng");
    const lat = latParam ? parseFloat(latParam) : NaN;
    const lng = lngParam ? parseFloat(lngParam) : NaN;
    const radius = parseFloat(searchParams.get("radius") || "10");
    const search = searchParams.get("search") || "";
    const { skip, limit, page } = parsePagination(searchParams);

    await connectToDatabase();

    const ownerQuery: Record<string, unknown> = { role: "owner" };

    if (search.trim()) {
      ownerQuery.$or = [
        { name: { $regex: search.trim(), $options: "i" } },
        { address: { $regex: search.trim(), $options: "i" } },
      ];
    }

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      ownerQuery.locationPoint = {
        $geoWithin: {
          $centerSphere: [[lng, lat], Math.max(1, radius) / 6371],
        },
      };
    }

    const [owners, total] = await Promise.all([
      User.find(ownerQuery)
        .select("name phone address shopImage location")
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(ownerQuery),
    ]);

    const ownerIds = owners.map((owner) => owner._id);

    const carsPerOwner = await Car.aggregate([
      { $match: { ownerId: { $in: ownerIds } } },
      { $group: { _id: "$ownerId", count: { $sum: 1 } } },
    ]);

    const carCountMap = new Map(
      carsPerOwner.map((entry) => [entry._id.toString(), entry.count])
    );

    const ownersWithCarCount = owners.map((owner) => ({
      ...owner,
      carCount: carCountMap.get(owner._id.toString()) || 0,
    }));

    return NextResponse.json(ownersWithCarCount, {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=30, stale-while-revalidate=60",
        "X-Total-Count": total.toString(),
        "X-Page": page.toString(),
        "X-Limit": limit.toString(),
      },
    });
  } catch (error) {
    console.error("Get nearby owners error:", error);
    return NextResponse.json(
      { error: "Failed to fetch owners" },
      { status: 500 }
    );
  }
}
