import type { Metadata } from "next";
import Link from "next/link";
import { Packed } from "@/components/packed";

export const metadata: Metadata = { title: "Page not found" };

const TITLE = ["There’s no", "page here"];

export default function NotFound() {
  return (
    <main style={{ display: "grid", alignContent: "center", gap: 32, minHeight: "100svh", padding: "48px var(--edge)" }}>
      <div style={{ width: "min(100%, 820px)" }}>
        <Packed as="h1" lines={TITLE} />
      </div>
      <p className="lead">The address may have changed. Everything on this site lives on one page.</p>
      <div className="row">
        <Link className="button" href="/">
          Go to the portfolio
        </Link>
      </div>
    </main>
  );
}
