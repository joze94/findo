import { db } from "@/db";
import { likes, users } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fromUserId, toUserId } = body;

    if (!fromUserId || !toUserId) {
      return Response.json({ error: "Both user IDs are required" }, { status: 400 });
    }

    // Check if already liked
    const existing = await db
      .select()
      .from(likes)
      .where(
        and(
          eq(likes.fromUserId, fromUserId),
          eq(likes.toUserId, toUserId)
        )
      );

    if (existing.length > 0) {
      return Response.json({ success: true, alreadyLiked: true });
    }

    await db.insert(likes).values({
      fromUserId,
      toUserId,
    });

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: "Failed to like profile" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const userId = parseInt(searchParams.get("userId") || "0");

  if (!userId) return Response.json({ likes: [] });

  const myLikes = await db
    .select()
    .from(likes)
    .where(eq(likes.fromUserId, userId));

  return Response.json({ likes: myLikes });
}
