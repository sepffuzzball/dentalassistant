import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { signupSchema } from "@/lib/validation";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", details: parsed.error.issues }, { status: 400 });
    }

    const { practiceName, name, email: rawEmail, password } = parsed.data;
    const email = rawEmail.toLowerCase().trim();
    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.$transaction(async (tx) => {
      const practice = await tx.practice.create({ data: { name: practiceName } });
      await tx.user.create({
        data: {
          practiceId: practice.id,
          name,
          email,
          passwordHash,
          role: "OWNER",
        },
      });
      await tx.subscription.create({ data: { practiceId: practice.id, status: "inactive" } });
    });

    // Fetch the created user for response
    const user = await prisma.user.findUnique({ where: { email } });

    return NextResponse.json({ user: { id: user?.id, email: user?.email, practiceId: user?.practiceId, role: user?.role } }, { status: 201 });
  } catch (e: any) {
    if (e.code === "P2002") {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
