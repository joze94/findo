import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return Response.json({ error: "Email and password are required" }, { status: 400 });
    }

    const result = await db.select().from(users).where(eq(users.email, email));
    
    if (result.length === 0) {
      return Response.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const user = result[0];

    // Demo password check (in production use bcrypt)
    if (user.password !== password) {
      return Response.json({ error: "Invalid email or password" }, { status: 401 });
    }

    // Don't send password to client
    const { password: _, ...safeUser } = user;

    return Response.json({ success: true, user: safeUser });
  } catch (error) {
    console.error("Login error:", error);
    return Response.json({ error: "Login failed" }, { status: 500 });
  }
}
