import "server-only";

export function getStripeSecretKey() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return key;
}

export function getStripePriceId() {
  const id = process.env.STRIPE_PRICE_ID;
  if (!id) return null;
  return id;
}

export function getStripeCustomerId() {
  const id = process.env.STRIPE_CUSTOMER_ID;
  if (!id) return null;
  return id;
}

export function getStripeWebhookSecret() {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return null;
  return secret;
}

export function isStripeConfigured() {
  return !!getStripeSecretKey() && !!getStripePriceId();
}
