/**
 * Promo / discount engine (prototype).
 *
 * Server-authoritative: discounts are always validated on the server (here and
 * in the checkout route) — the client never decides its own discount. A real
 * implementation would look codes up in Postgres with date ranges / usage caps;
 * this uses a small in-memory table.
 */

interface PromoDef {
  code: string;
  label: string;
  kind: "percent" | "amount";
  value: number; // percent (0–100) or amount in cents
}

const PROMOS: Record<string, PromoDef> = {
  SAVE10: { code: "SAVE10", label: "10% off", kind: "percent", value: 10 },
  WELCOME15: { code: "WELCOME15", label: "15% off", kind: "percent", value: 15 },
  TAKE25: { code: "TAKE25", label: "$25 off", kind: "amount", value: 2500 },
};

export interface PromoResult {
  valid: boolean;
  code?: string;
  label?: string;
  discountCents: number;
  message?: string;
}

export function validatePromo(
  rawCode: string,
  subtotalCents: number,
): PromoResult {
  const code = (rawCode || "").trim().toUpperCase();
  if (!code) return { valid: false, discountCents: 0, message: "Enter a code" };

  const promo = PROMOS[code];
  if (!promo) {
    return { valid: false, discountCents: 0, message: "Invalid or expired code" };
  }

  const raw =
    promo.kind === "percent"
      ? Math.round((subtotalCents * promo.value) / 100)
      : promo.value;
  // Never discount below zero.
  const discountCents = Math.max(0, Math.min(raw, subtotalCents));

  return { valid: true, code: promo.code, label: promo.label, discountCents };
}
