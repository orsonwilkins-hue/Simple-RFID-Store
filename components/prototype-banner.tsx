/** Small banner reminding everyone this is the Phase-1 prototype on test data. */
export function PrototypeBanner({ stripeEnabled }: { stripeEnabled: boolean }) {
  return (
    <div className="bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">
      <span className="font-semibold">Prototype</span> · sample data · Stripe{" "}
      {stripeEnabled ? "TEST mode (test cards only)" : "mock checkout (no keys set)"} · no real
      charges
    </div>
  );
}
