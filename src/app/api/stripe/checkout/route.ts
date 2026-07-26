import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createStripeClient } from "@/lib/stripe-client";
import { getStripePriceId, isStripeConfigured } from "@/lib/stripe";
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

  const priceId = getStripePriceId();
  if (!priceId) return NextResponse.json({ error: "No price ID configured" }, { status: 500 });

  // Load subscription for practice
  const subscription = await prisma.subscription.findFirst({
    where: { practiceId },
  });
  if (!subscription) {
    return NextResponse.json({ error: "No subscription found for practice" }, { status: 404 });
  }

  // If subscription is active or trialing and stripeSubscriptionId exists, return 409
  if ((subscription.status === "active" || subscription.status === "trialing") && subscription.stripeSubscriptionId) {
    return NextResponse.json({ error: "Subscription already active; use portal to manage", status: subscription.status, stripeSubscriptionId: subscription.stripeSubscriptionId }, { status: 409 });
  }

  // Customer creation uses idempotency key practice-customer:{practiceId}
  let customerId: string | null | undefined = subscription.stripeCustomerId;
  if (!customerId) {
    const practice = await prisma.practice.findUnique({ where: { id: practiceId } });
    if (!practice) return NextResponse.json({ error: "Practice not found" }, { status: 404 });

    const idempotencyKey = `practice-customer:${practiceId}`;
    const customer = await stripe.customers.create({
      email: session.user.email ?? undefined,
      name: practice.name,
      metadata: { practiceId },
    }, { idempotencyKey });

    customerId = customer.id;

    // Persist with conditional updateMany where practiceId and stripeCustomerId null
    const updatedCount = await prisma.subscription.updateMany({
      where: { practiceId, stripeCustomerId: null },
      data: { stripeCustomerId: customerId },
    });
    if (updatedCount.count === 0) {
      // Already won: retrieve the winner's stored customer and use it
      const winner = await prisma.subscription.findFirst({
        where: { practiceId, stripeCustomerId: { not: null } },
        orderBy: { createdAt: "asc" },
      });
      if (winner) {
        // Delete the extra customer we just created only if the winner has a nonnull stripeCustomerId AND it differs from the just-created customer.id
        if (winner.stripeCustomerId && winner.stripeCustomerId !== customer.id) {
          await stripe.customers.del(customer.id).catch(() => {}); // best-effort cleanup
        }
        customerId = winner.stripeCustomerId;
      } else {
        // Should not happen, but fall back to the created customer
      }
    }
  }

  // Create checkout session with idempotency key practice-checkout:{practiceId}:{priceId}:{randomUUID}
  const idempotencyKey = `practice-checkout:${practiceId}:${priceId}:${randomUUID()}`;
  const checkout = await stripe.checkout.sessions.create({
    customer: customerId ?? undefined,
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    metadata: { practiceId },
    client_reference_id: practiceId,
    success_url: `${process.env.NEXTAUTH_URL}/app/settings?billing=success`,
    cancel_url: `${process.env.NEXTAUTH_URL}/app/settings?billing=cancelled`,
  }, { idempotencyKey });

  return NextResponse.json({ url: checkout.url });
}
