import Image from "next/image";
import type { ReactNode } from "react";

/** Narrow centered card shared by the signed-out pages (reset password, second factor). */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-foreground shadow-sm">
        <Image src="/ico.png" alt="" width={64} height={64} className="mx-auto mb-4 rounded-2xl" priority />
        <h1 className="text-center text-xl font-semibold">{title}</h1>
        <p className="mt-1 mb-6 text-center text-sm text-muted">{subtitle}</p>
        {children}
      </div>
    </main>
  );
}
