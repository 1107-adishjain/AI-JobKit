// Credit packs, defined in one place. Price in the smallest unit (paise).
export const PACKS = {
  starter: { id: "starter", name: "Job Hunt Pack", credits: 20, amount: 9900, currency: "inr", label: "₹99" },
  pro: { id: "pro", name: "Serious Hunt Pack", credits: 60, amount: 24900, currency: "inr", label: "₹249" },
} as const;

export type PackId = keyof typeof PACKS;
export const isPackId = (v: unknown): v is PackId => typeof v === "string" && v in PACKS;
