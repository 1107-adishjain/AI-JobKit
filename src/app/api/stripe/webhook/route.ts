import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { PACKS, isPackId } from "@/lib/plans";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/server";

// Credits are added ONLY here, after Stripe confirms the payment. The success
// page is never trusted: anyone can open "/?paid=1".
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    // Verify against the exact raw body, so a forged "paid" event is rejected.
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed") return NextResponse.json({ received: true });

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") return NextResponse.json({ received: true });

  const userId = session.metadata?.userId;
  const packId = session.metadata?.pack;
  if (!userId || !isPackId(packId)) {
    console.error("webhook: session without a valid user/pack", session.id);
    return NextResponse.json({ received: true });
  }

  // Credits come from our own pack table, not from metadata, and the amount must match.
  const pack = PACKS[packId];
  if (session.amount_total !== pack.amount || session.currency !== pack.currency) {
    console.error("webhook: amount mismatch, no credits added", session.id, session.amount_total);
    return NextResponse.json({ received: true });
  }

  // grant_purchase is idempotent on the session id: Stripe's retries add credits once.
  const { error } = await createAdminClient().rpc("grant_purchase", {
    p_session: session.id,
    p_user: userId,
    p_credits: pack.credits,
    p_amount: pack.amount,
    p_currency: pack.currency,
  });
  if (error) {
    console.error("webhook: grant_purchase failed", session.id, error);
    // A 500 makes Stripe retry later, which is safe thanks to the idempotency above.
    return NextResponse.json({ error: "Could not record payment" }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
