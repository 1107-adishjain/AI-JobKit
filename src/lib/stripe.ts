import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

export function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  // Refuse live keys: this project only runs Stripe in test mode.
  if (!key.startsWith("sk_test_")) throw new Error("Only Stripe test keys are allowed");
  client ??= new Stripe(key);
  return client;
}
