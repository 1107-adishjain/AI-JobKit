import { NextResponse } from "next/server";
import { PACKS, isPackId } from "@/lib/plans";
import { getStripe } from "@/lib/stripe";
import { createUserClient } from "@/lib/supabase/server";

// Creates a Stripe-hosted checkout page for a credit pack.
export async function POST(request: Request) {
  const supabase = await createUserClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!isPackId(body?.pack)) return NextResponse.json({ error: "Unknown pack" }, { status: 400 });
  const pack = PACKS[body.pack as keyof typeof PACKS];

  const origin = new URL(request.url).origin;
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email ?? undefined,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: pack.currency,
        unit_amount: pack.amount,
        product_data: { name: `${pack.name}: ${pack.credits} application kits` },
      },
    }],
    // The webhook trusts only these server-set values, never anything from the browser.
    client_reference_id: user.id,
    metadata: { userId: user.id, pack: pack.id, credits: String(pack.credits) },
    success_url: `${origin}/?paid=1`,
    cancel_url: `${origin}/?canceled=1`,
  });

  return NextResponse.json({ url: session.url });
}
