import { db } from "@/db";
import { messages, users } from "@/db/schema";
import { eq, or, and } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const fromUserId = parseInt(searchParams.get("fromUserId") || "0");
  const toUserId = parseInt(searchParams.get("toUserId") || "0");

  if (!fromUserId || !toUserId) {
    return Response.json({ messages: [] });
  }

  const conversation = await db
    .select()
    .from(messages)
    .where(
      or(
        and(eq(messages.fromUserId, fromUserId), eq(messages.toUserId, toUserId)),
        and(eq(messages.fromUserId, toUserId), eq(messages.toUserId, fromUserId))
      )
    )
    .orderBy(messages.createdAt);

  return Response.json({ messages: conversation });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fromUserId, toUserId, content } = body;

    if (!fromUserId || !toUserId || !content) {
      return Response.json({ error: "Missing fields" }, { status: 400 });
    }

    const [newMessage] = await db.insert(messages).values({
      fromUserId,
      toUserId,
      content: content.trim(),
    }).returning();

    return Response.json({ success: true, message: newMessage });
  } catch (error) {
    return Response.json({ error: "Failed to send message" }, { status: 500 });
  }
}
