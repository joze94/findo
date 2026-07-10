import { db } from "@/db";
import { users, payments } from "@/db/schema";
import { eq } from "drizzle-orm";

const ACCESS_FEE = 2900; // $29.00 in cents

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return Response.json({ error: "User ID is required" }, { status: 400 });
    }

    // Simulate payment processing
    // In a real app, integrate with Stripe, PayPal etc.

    const [updatedUser] = await db
      .update(users)
      .set({ isPremium: true })
      .where(eq(users.id, userId))
      .returning();

    // Record the payment
    await db.insert(payments).values({
      userId,
      amount: ACCESS_FEE,
      status: "completed",
    });

    return Response.json({
      success: true,
      user: updatedUser,
      message: "Full access unlocked! Welcome to Findo Premium.",
    });
  } catch (error) {
    console.error("Payment error:", error);
    return Response.json({ error: "Payment processing failed" }, { status: 500 });
  }
}
