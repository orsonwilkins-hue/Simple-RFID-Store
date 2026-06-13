"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();

  function fakeLogin(e: React.FormEvent) {
    e.preventDefault();
    // Prototype: no real auth yet. Phase 1 builds a normal email/password login
    // behind a swappable auth layer; SimpleRFID SSO drops in later.
    router.push("/");
  }

  return (
    <div className="mx-auto max-w-sm py-12">
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
          <Zap className="h-6 w-6" />
        </span>
        <h1 className="text-2xl font-bold text-ink">Sign in</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Access your Simple RFID store &amp; account.
        </p>
      </div>

      <form
        onSubmit={fakeLogin}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-card"
      >
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">Email</label>
          <input
            type="email"
            defaultValue="jordan@northgate-hardware.example"
            className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-ink">
            Password
          </label>
          <input
            type="password"
            defaultValue="demo"
            className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <Button type="submit" size="lg" className="w-full">
          Sign in
        </Button>
        <p className="text-center text-xs text-ink-subtle">
          SimpleRFID single sign-on will be added later — this is a placeholder
          login for the prototype.
        </p>
      </form>

      <p className="mt-4 text-center text-sm text-ink-muted">
        <Link href="/" className="text-brand-700 hover:underline">
          ← Back to store
        </Link>
      </p>
    </div>
  );
}
