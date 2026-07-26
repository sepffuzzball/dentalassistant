import { NextResponse } from "next/server";
import { createStripeClient } from "@/lib/stripe-client";
import { getStripeWebhookSecret, isStripeConfigured } from "@/lib/stripe";
import { prisma } from "@/lib/db";

export async function POST(request: Request) {
  if (!isStripeConfigured() || !getStripeWebhookSecret()) {
    return NextResponse.json({ error: "Stripe not configured" }, { status: 503 });
  }

  const stripe = createStripeClient();
  if (!stripe) return NextResponse.json({ error: "Stripe client unavailable" }, { status: 500 });

  const secret = getStripeWebhookSecret();
  if (!secret) return NextResponse.json({ error: "No webhook secret" }, { status: 500 });

  const payload = await request.text();
  const signature = request.headers.get("stripe-signature") ?? "";
  if (!signature) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event: any;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const eventId = event.id;
  const type = event.type;
  const data = event.data?.object ?? event.data;

  // Determine practiceId from event
  let practiceId: string | null = null;
  if (type === "checkout.session.completed") {
    const clientRef = data.client_reference_id;
    const metaPracticeId = data.metadata?.practiceId;
    if (!clientRef || !metaPracticeId || clientRef !== metaPracticeId) {
      return NextResponse.json({ error: "Mismatched client reference and metadata" }, { status: 400 });
    }
    practiceId = clientRef;
  } else if (type.startsWith("customer.subscription.")) {
    // Map by unique stripeSubscriptionId
    const subscriptionId = data.id ?? data.subscription;
    if (subscriptionId) {
      const sub = await prisma.subscription.findUnique({
        where: { stripeSubscriptionId: subscriptionId },
      });
      if (sub) {
        practiceId = sub.practiceId;
      }
    }
    // Fallback by customer
    if (!practiceId) {
      const customerId = data.customer ?? data.customer_details?.email;
      if (customerId) {
        const sub = await prisma.subscription.findUnique({
          where: { stripeCustomerId: customerId },
        });
        if (sub) {
          practiceId = sub.practiceId;
        }
      }
    }
    if (!practiceId) {
      return NextResponse.json({ error: "No tenant found for this customer" }, { status: 400 });
    }
  } else {
    // Other events: try to find practice by customer
    const customerId = data.customer ?? data.customer_details?.email;
    if (customerId) {
      const sub = await prisma.subscription.findUnique({
        where: { stripeCustomerId: customerId },
      });
      if (sub) {
        practiceId = sub.practiceId;
      }
    }
  }

  if (!practiceId) {
    return NextResponse.json({ error: "Unmapped event" }, { status: 400 });
  }

  // Claim event and update subscription in transaction
  try {
    await prisma.$transaction(async (tx) => {
      // Insert StripeEvent (duplicate check)
      const existing = await tx.stripeEvent.findUnique({
        where: { stripeEventId: eventId },
      });
      if (existing) {
        return; // Already processed; transaction may still succeed
      }
      await tx.stripeEvent.create({
        data: {
          practiceId,
          stripeEventId: eventId,
          type,
          data: event.data,
        },
      });

      // Handle known event types
      if (type === "checkout.session.completed") {
        const customerId = data.customer;
        if (!customerId) throw new Error("No customer in completed session");
        // Load subscription
        const sub = await tx.subscription.findFirst({
          where: { practiceId },
        });
        if (!sub) throw new Error("No subscription found");
        if (sub.stripeCustomerId && sub.stripeCustomerId !== customerId) {
          throw new Error("Customer mismatch");
        }

        // Retrieve subscription from Stripe
        const stripeSubId = data.subscription;
        if (stripeSubId) {
          const stripeSub = await stripe.subscriptions.retrieve(stripeSubId);
          await tx.subscription.update({
            where: { practiceId },
            data: {
              stripeSubscriptionId: stripeSub.id,
              status: stripeSub.status,
            },
          });
        }
      }

      if (type.startsWith("customer.subscription.")) {
        const customerId = data.customer;
        if (!customerId) throw new Error("No customer in event");

        // Find subscription by unique stripeCustomerId
        const sub = await tx.subscription.findFirst({
          where: { stripeCustomerId: customerId },
        });
        if (!sub) throw new Error("No subscription for this customer");

        await tx.subscription.update({
          where: { practiceId: sub.practiceId },
          data: {
            stripeCustomerId: customerId,
            stripeSubscriptionId: data.id,
            status: data.status,
          },
        });
      }
    });
  } catch (e: any) {
    // On P2002 duplicate, return 200
    if (e?.code === "P2002") {
      return NextResponse.json({ message: "Already processed" }, { status: 200 });
    }
    throw e;
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
