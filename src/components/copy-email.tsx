"use client";

import { useEffect, useState } from "react";

export function CopyEmail({ email }: { email: string }) {
  const [result, setResult] = useState<string | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2500);
    return () => clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setResult("Email copied");
    } catch {
      setResult("Couldn’t copy, select it instead");
    }
  };

  return (
    <button className="button outline" type="button" onClick={copy} aria-live="polite">
      {result ?? "Copy email"}
    </button>
  );
}
