"use client";

import { signOut } from "next-auth/react";
import { useEffect, useState } from "react";

// Shown on every page of the public demo. It also watches for the server
// refusing a change (see src/middleware.ts) and says why, so every button in
// the app explains itself without each one needing demo code.
export function DemoBanner() {
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    const original = window.fetch;
    let timer: ReturnType<typeof setTimeout> | undefined;
    window.fetch = async (...args) => {
      const res = await original(...args);
      if (res.status === 403 && res.headers.get("x-demo")) {
        setRefused(true);
        clearTimeout(timer);
        timer = setTimeout(() => setRefused(false), 6000);
      }
      return res;
    };
    return () => {
      window.fetch = original;
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <div className="border-b border-night-line bg-night-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 text-sm sm:px-6">
          <p className="text-paper-muted">
            <span className="font-semibold text-paper">You&rsquo;re in the demo.</span> Look around freely; nothing here is saved.
          </p>
          <button className="btn-primary px-3 py-1 text-sm" onClick={() => signOut({ callbackUrl: "/register" })}>
            Create your own
          </button>
        </div>
      </div>
      {refused && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-40 mx-auto max-w-md rounded-2xl bg-paper px-4 py-3 text-sm text-night shadow-lg md:bottom-8">
          <span className="font-semibold">The demo is look-only.</span> Create your own account to save lists and get alerts.
        </div>
      )}
    </>
  );
}
