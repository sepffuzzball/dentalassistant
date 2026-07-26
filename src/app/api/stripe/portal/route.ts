import { NextResponse } from "next/server";
import { createStripeClient } from "@/lib/stripe-client";
import { isStripeConfigured } from "@/lib/stripe";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { prisma } from "@/lib/db";

export async function POST() {
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { practiceId, role } = session.user;
  if (role !== "OWNER" && role !== "ADMIN") {
    return NextResponse.json({ error: "Only owner/admin can manage billing" }, { status: 403 });
  }

  const stripe = createStripeClient();
  if (!stripe) return NextResponse.json({ error: "Stripe client unavailable" }, { status: 500 });

  // Load subscription and get customer
  const subscription = await prisma.subscription.findFirst({
    where: { practiceId, stripeCustomerId: { not: null } },
  });
  if (!subscription?.stripeCustomerId) {
    return NextResponse.json({ error: "No tenant-owned customer found" }, { status: 400 });
  }

  const portal = await stripe.billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: `${process.env.NEXTAUTH_URL}/app/settings`,
  });

  return NextResponse.json({ url: portal.url });
}
