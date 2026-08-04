/** Small banner reminding everyone this is the Phase-1 prototype on test data. */
export function PrototypeBanner({ stripeEnabled }: { stripeEnabled: boolean }) {
  return (
    <div className="flex items-center justify-center gap-2 bg-[#080b10] px-4 py-1.5 text-center text-[11px] text-white/55">
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400" />
      <span className="font-semibold text-amber-300">Prototype</span>
      <span>· Stripe {stripeEnabled ? "TEST mode" : "mock checkout"} · no real charges</span>
    </div>
  );
}
