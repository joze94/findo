import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, password, gender, age, lookingFor, bio, location } = body;

    if (!name || !email || !password || !gender || !age || !lookingFor || !bio || !location) {
      return Response.json({ error: "All fields are required" }, { status: 400 });
    }

    // Check if user already exists
    const existing = await db.select().from(users).where(eq(users.email, email));
    if (existing.length > 0) {
      return Response.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    // Use a nice placeholder photo based on gender
    const defaultPhoto = gender === "female"
      ? "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop"
      : "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop";

    const [newUser] = await db.insert(users).values({
      name,
      email,
      password,
      gender,
      age: parseInt(age),
      lookingFor,
      bio,
      location,
      profilePhoto: defaultPhoto,
      isPremium: false,
    }).returning();

    return Response.json({ success: true, user: newUser });
  } catch (error) {
    console.error("Signup error:", error);
    return Response.json({ error: "Failed to create account" }, { status: 500 });
  }
}
