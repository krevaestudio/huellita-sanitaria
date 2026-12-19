import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Heart } from "lucide-react";
import { t } from "@/lib/i18n";
import { LICENSE_URL, ORIGINAL_REPO_URL, donationsEnabled, resolveSourceUrl } from "@/lib/project";

const a = t.about;

export const metadata: Metadata = {
  title: a.title,
};

// Literal reference so Next.js inlines the value at build time.
const sourceUrl = resolveSourceUrl(process.env.NEXT_PUBLIC_SOURCE_URL);
const donationsOn = donationsEnabled(process.env.NEXT_PUBLIC_DONATE_CVU, process.env.NEXT_PUBLIC_DONATE_URL);

const projectLinks = [
  { href: ORIGINAL_REPO_URL, label: a.links.original },
  { href: sourceUrl, label: a.links.source },
  { href: LICENSE_URL, label: a.links.license },
];

/** Public page with the project's story. Open to everyone, signed in or not. */
export default function AboutPage() {
  return (
    <main className="flex flex-1 items-start justify-center px-4 py-8 sm:py-12">
      <article className="w-full max-w-content rounded-2xl border border-border bg-surface p-6 text-foreground shadow-sm sm:p-10">
        <Link
          href="/"
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft aria-hidden focusable="false" size={16} />
          {a.back}
        </Link>
        <Image src="/ico.png" alt="" width={88} height={88} className="mx-auto mt-2 mb-4 rounded-2xl" priority />
        <h1 className="text-center text-2xl font-semibold text-balance">{a.title}</h1>

        <div className="mt-8 space-y-8">
          {a.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-lg font-semibold">{section.heading}</h2>
              <p className="mt-2 text-base leading-relaxed text-muted">{section.body}</p>
            </section>
          ))}
        </div>

        <nav aria-label={a.links.label} className="mt-8">
          <ul className="space-y-1">
            {projectLinks.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {link.label}
                  <ExternalLink aria-hidden focusable="false" size={14} />
                  <span className="sr-only">{a.links.newTab}</span>
                </a>
              </li>
            ))}
          </ul>
          {/* The donations page explains where the money goes; it exists only with a CVU or a donate link. */}
          {donationsOn && (
            <Link
              href="/donar"
              className="-ml-2 mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Heart aria-hidden focusable="false" size={14} />
              {a.links.donate}
            </Link>
          )}
        </nav>

        <footer className="mt-10 border-t border-border pt-8 text-center">
          <Image
            src="/duque.webp"
            alt={a.photoAlt}
            width={800}
            height={800}
            sizes="(min-width: 640px) 16rem, 12rem"
            className="mx-auto mb-5 size-48 rounded-2xl object-cover shadow-sm sm:size-64"
          />
          <p className="mx-auto max-w-[28rem] text-base leading-relaxed text-pretty text-foreground/80 italic">
            {a.dedication}
          </p>
        </footer>
      </article>
    </main>
  );
}
