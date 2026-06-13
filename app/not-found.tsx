import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-20 text-center">
      <h1 className="text-3xl font-bold text-ink">Page not found</h1>
      <p className="mt-2 text-ink-muted">
        We couldn&apos;t find what you were looking for.
      </p>
      <Link href="/" className="mt-6 inline-block">
        <Button>Back to store</Button>
      </Link>
    </div>
  );
}
