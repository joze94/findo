import { db } from "@/db";
import { users, payments } from "@/db/schema";
import { eq } from "drizzle-orm";

const DEMO_USERS = [
  {
    name: "Emma Thompson",
    email: "emma.t@example.com",
    password: "demo123",
    gender: "female",
    age: 27,
    lookingFor: "men",
    bio: "Love hiking, cooking, and great conversations. Looking for someone who values kindness and adventure.",
    location: "San Francisco, CA",
    profilePhoto: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Sophia Martinez",
    email: "sophia.m@example.com",
    password: "demo123",
    gender: "female",
    age: 24,
    lookingFor: "men",
    bio: "Yoga instructor and book lover. Seeking an open-minded partner for spontaneous weekend getaways.",
    location: "Austin, TX",
    profilePhoto: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Isabella Chen",
    email: "isabella.c@example.com",
    password: "demo123",
    gender: "female",
    age: 29,
    lookingFor: "men",
    bio: "Tech product manager by day, salsa dancer by night. Want to meet someone who loves trying new restaurants.",
    location: "New York, NY",
    profilePhoto: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Olivia Patel",
    email: "olivia.p@example.com",
    password: "demo123",
    gender: "female",
    age: 26,
    lookingFor: "men",
    bio: "Passionate photographer and nature enthusiast. Looking for a genuine connection with someone adventurous.",
    location: "Seattle, WA",
    profilePhoto: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Mia Rodriguez",
    email: "mia.r@example.com",
    password: "demo123",
    gender: "female",
    age: 31,
    lookingFor: "men",
    bio: "Marketing professional who loves wine tasting and live music. Seeking a partner who can make me laugh.",
    location: "Los Angeles, CA",
    profilePhoto: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Ava Williams",
    email: "ava.w@example.com",
    password: "demo123",
    gender: "female",
    age: 25,
    lookingFor: "women",
    bio: "Creative director & dog mom. Looking for a confident woman to explore the city and share adventures with.",
    location: "Chicago, IL",
    profilePhoto: "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Lily Anderson",
    email: "lily.a@example.com",
    password: "demo123",
    gender: "female",
    age: 28,
    lookingFor: "women",
    bio: "Architect who loves traveling and art galleries. Seeking someone kind, witty, and emotionally intelligent.",
    location: "Portland, OR",
    profilePhoto: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "James Wilson",
    email: "james.w@example.com",
    password: "demo123",
    gender: "male",
    age: 29,
    lookingFor: "women",
    bio: "Software engineer who loves rock climbing and good coffee. Looking for a woman who enjoys the outdoors.",
    location: "Denver, CO",
    profilePhoto: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Lucas Kim",
    email: "lucas.k@example.com",
    password: "demo123",
    gender: "male",
    age: 32,
    lookingFor: "women",
    bio: "Chef and foodie. I love traveling and discovering new cuisines. Looking for someone to share meals with.",
    location: "Miami, FL",
    profilePhoto: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Noah Garcia",
    email: "noah.g@example.com",
    password: "demo123",
    gender: "male",
    age: 27,
    lookingFor: "women",
    bio: "Music producer and fitness enthusiast. Looking for a woman who enjoys concerts and spontaneous road trips.",
    location: "Nashville, TN",
    profilePhoto: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Ethan Brown",
    email: "ethan.b@example.com",
    password: "demo123",
    gender: "male",
    age: 30,
    lookingFor: "women",
    bio: "Entrepreneur and dog lover. Seeking a woman who is ambitious, kind and loves good conversations.",
    location: "Boston, MA",
    profilePhoto: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Liam Davis",
    email: "liam.d@example.com",
    password: "demo123",
    gender: "male",
    age: 26,
    lookingFor: "men",
    bio: "Graphic designer and weekend cyclist. Looking for a caring guy to build a great life together.",
    location: "San Diego, CA",
    profilePhoto: "https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Alexander Lee",
    email: "alexander.l@example.com",
    password: "demo123",
    gender: "male",
    age: 33,
    lookingFor: "men",
    bio: "Financial analyst by day, amateur chef by night. Seeking a confident and compassionate partner.",
    location: "Washington, DC",
    profilePhoto: "https://images.unsplash.com/photo-1463453091185-61582044d556?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Daniel Park",
    email: "daniel.p@example.com",
    password: "demo123",
    gender: "male",
    age: 28,
    lookingFor: "both",
    bio: "Fitness trainer who loves hiking and camping. Looking for someone adventurous and open-minded.",
    location: "Phoenix, AZ",
    profilePhoto: "https://images.unsplash.com/photo-1552058544-f2b08422138a?w=400&h=400&fit=crop",
    isPremium: false,
  },
  {
    name: "Zoe Bennett",
    email: "zoe.b@example.com",
    password: "demo123",
    gender: "female",
    age: 23,
    lookingFor: "both",
    bio: "Illustrator and coffee addict. Looking for a fun, creative person to explore new places together.",
    location: "Brooklyn, NY",
    profilePhoto: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&h=400&fit=crop",
    isPremium: false,
  },
];

export async function POST() {
  try {
    // Clear existing demo data
    await db.delete(payments);
    await db.delete(users);

    // Insert demo users
    const inserted = await db.insert(users).values(DEMO_USERS).returning();

    return Response.json({
      success: true,
      message: `Seeded ${inserted.length} demo singles successfully.`,
      users: inserted.map(u => ({ id: u.id, name: u.name, gender: u.gender, lookingFor: u.lookingFor })),
    });
  } catch (error) {
    console.error("Seed error:", error);
    return Response.json({ success: false, error: "Failed to seed database" }, { status: 500 });
  }
}

export async function GET() {
  const allUsers = await db.select().from(users);
  return Response.json({ count: allUsers.length, users: allUsers });
}
