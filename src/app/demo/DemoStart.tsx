"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useEffect, useRef, useState } from "react";

export function DemoStart() {
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  async function open() {
    setFailed(false);
    const res = await signIn("demo", { redirect: false });
    if (res?.ok) window.location.href = "/";
    else setFailed(true);
  }

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    open();
  }, []);

  return (
    <div className="mx-auto mt-12 max-w-sm">
      <img src="/icon.svg" alt="" className="mb-4 h-12 w-12" />
      <h1 className="text-3xl font-bold">Watchlist demo</h1>
      {failed ? (
        <>
          <p className="mt-2 text-paper-muted">The demo didn&rsquo;t open. Try again in a moment.</p>
          <button className="btn-primary mt-6 w-full" onClick={open}>
            Try again
          </button>
        </>
      ) : (
        <p className="mt-2 text-paper-muted">Opening the demo…</p>
      )}
      <p className="mt-6 text-sm text-paper-muted">
        <Link href="/login" className="text-marquee underline">
          Sign in instead
        </Link>
      </p>
    </div>
  );
}
