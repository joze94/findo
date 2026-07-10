import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, and, gte, lte, or, sql } from "drizzle-orm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  
  const lookingFor = searchParams.get("lookingFor") || "";
  const minAge = parseInt(searchParams.get("minAge") || "18");
  const maxAge = parseInt(searchParams.get("maxAge") || "55");
  const location = searchParams.get("location") || "";

  const conditions = [];

  if (lookingFor) {
    conditions.push(
      or(
        eq(users.lookingFor, lookingFor),
        eq(users.lookingFor, "both")
      )
    );
  }

  conditions.push(gte(users.age, minAge));
  conditions.push(lte(users.age, maxAge));

  if (location) {
    conditions.push(
      sql`${users.location} ILIKE ${"%" + location + "%"}`
    );
  }

  const profiles = await db
    .select()
    .from(users)
    .where(and(...conditions));

  return Response.json({ profiles });
}
