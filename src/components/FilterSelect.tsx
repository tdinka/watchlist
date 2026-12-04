"use client";

import { useRouter } from "next/navigation";

// A drop-down where each choice is a page address: picking one goes there.
export function FilterSelect({ label, value, options }: { label: string; value: string; options: { href: string; label: string }[] }) {
  const router = useRouter();
  return (
    <select className="select" aria-label={label} value={value} onChange={(e) => router.push(e.target.value)}>
      {options.map((o) => (
        <option key={o.href} value={o.href}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
