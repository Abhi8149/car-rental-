import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { getClientIdentifier, parsePagination } from "@/lib/api-utils";
import { consumeRateLimitToken } from "@/lib/rate-limit";
import Notification from "@/models/Notification";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const { skip, limit, page } = parsePagination(searchParams);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const [notifications, total] = await Promise.all([
      Notification.find({ userId: session.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Math.min(limit, 50))
        .lean(),
      Notification.countDocuments({ userId: session.user.id }),
    ]);

    return NextResponse.json(notifications, {
      headers: {
        "Cache-Control": "private, max-age=0, s-maxage=10, stale-while-revalidate=20",
        "X-Total-Count": total.toString(),
        "X-Page": page.toString(),
        "X-Limit": Math.min(limit, 50).toString(),
      },
    });
  } catch (error) {
    console.error("Get notifications error:", error);
    return NextResponse.json(
      { error: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const clientKey = `notifications-mark-read:${getClientIdentifier(request)}`;
    if (!consumeRateLimitToken(clientKey, 20, 0.5)) {
      return NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    await Notification.updateMany(
      { userId: session.user.id, isRead: false },
      { isRead: true }
    );

    return NextResponse.json({ message: "All notifications marked as read" });
  } catch (error) {
    console.error("Mark notifications read error:", error);
    return NextResponse.json(
      { error: "Failed to mark notifications as read" },
      { status: 500 }
    );
  }
}
