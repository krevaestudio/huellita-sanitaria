import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarClock, Check, Code, FileCheck2, Heart, Pill, Quote, Scale, ShieldCheck, Smartphone, Users } from "lucide-react";
import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { cacheLife } from "next/cache";
import { listDonations } from "@/lib/donations/data";
import { formatDonationAmount, formatDonationDate } from "@/lib/donations/donation";
import { locale } from "@/lib/i18n";
import { ORIGINAL_REPO_URL, donationsEnabled, resolveDonateCvu, resolveDonateHolder, resolveDonateUrl } from "@/lib/project";
import { createPublicClient } from "@/lib/supabase/public";
import { CopyCvuButton } from "@/app/donar/copy-cvu-button";
import { MobileMenu } from "./mobile-menu";
import { Paw, PawSprite } from "./paw";

const l = t.landing;
const SIGNUP = "/crear-cuenta";
const LOGIN = "/iniciar-sesion";
const INSTALL_GUIDE_URL = `${ORIGINAL_REPO_URL}#publicación-supabase--vercel`;
const CLONE_URL = `${ORIGINAL_REPO_URL}.git`;
const PAW_COUNT = 14;
const AUTHOR_URL = "https://krevaestudio.com";
const BENEFIT_ICONS = [FileCheck2, Scale, Pill, Users, ShieldCheck, CalendarClock];

// Literal references so Next.js inlines the values at build time. `/donar` exists only with a CVU or a URL.
const donateUrl = resolveDonateUrl(process.env.NEXT_PUBLIC_DONATE_URL);
const donateCvu = resolveDonateCvu(process.env.NEXT_PUBLIC_DONATE_CVU);
const donateHolder = resolveDonateHolder(process.env.NEXT_PUBLIC_DONATE_HOLDER);
const hasDonations = donationsEnabled(process.env.NEXT_PUBLIC_DONATE_CVU, process.env.NEXT_PUBLIC_DONATE_URL);
const LATEST_DONATIONS = 5;

/** Landing page, shown at `/` to visitors without a session (see `src/lib/landing`). */
export default function LandingPage() {
  return (
    <>
      <PawSprite />
      <div className="overflow-x-clip">
        <Header />
        <main id="inicio">
          <Hero />
          <Benefits />
          <Steps />
          <Shelters />
          {hasDonations ? <Donations /> : null}
          <Developers />
          <Story />
          <Faq />
          <FinalCta />
        </main>
        <Footer />
      </div>
    </>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 text-sm font-semibold tracking-widest text-accent uppercase">
      <span aria-hidden="true" className="h-0.5 w-7 bg-accent" />
      {children}
    </p>
  );
}

function Heading({ start, accent }: { start: string; accent: string }) {
  return (
    <>
      {start}
      <span className="text-accent">{accent}</span>
    </>
  );
}

function Header() {
  const n = l.nav;
  const links = [
    { href: "#ventajas", label: n.benefits },
    { href: "#como-funciona", label: n.how },
    { href: "#refugios", label: n.shelters },
    ...(hasDonations ? [{ href: "#donaciones", label: n.donations }] : []),
    { href: "#devs", label: n.devs },
    { href: "#preguntas", label: n.faq },
  ];
  return (
    <header className="sticky top-0 z-20 border-b border-accent/15 bg-background">
      <nav aria-label={n.label} className="mx-auto flex max-w-content items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <a href="#inicio" aria-label={n.home} className="flex min-h-11 items-center gap-2.5 text-lg font-bold text-foreground no-underline">
          <Image src="/ico.png" alt="" width={36} height={36} className="rounded-[9px]" priority />
          <span className="hidden sm:inline">{t.appName}</span>
        </a>
        <div className="flex items-center gap-1 sm:gap-2">
          <div className="mr-3 hidden items-center gap-5 lg:flex">
            {links.map((link) => (
              <a key={link.href} className="navlink" href={link.href}>
                {link.label}
              </a>
            ))}
          </div>
          <Link className="btn btn-sm btn-ghost whitespace-nowrap" href={LOGIN}>
            {n.login}
          </Link>
          <Link className="btn btn-sm btn-primary whitespace-nowrap" href={SIGNUP}>
            {n.signup}
          </Link>
          <MobileMenu links={links} openLabel={n.openMenu} closeLabel={n.closeMenu} />
        </div>
      </nav>
    </header>
  );
}

function Hero() {
  const h = l.hero;
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 [--paw-base:1.75rem] lg:[--paw-base:9%]">
        {Array.from({ length: PAW_COUNT }, (_, i) => (
          <span
            key={i}
            className="pawstep absolute"
            style={{ left: `${3 + 7 * i}%`, bottom: `calc(var(--paw-base) + ${i % 2 === 0 ? -16 : 16}px)`, animationDelay: `${(0.35 * i).toFixed(2)}s` }}
          >
            <Paw size={26} className="block" style={{ transform: `rotate(${i % 2 === 0 ? 98 : 82}deg)` }} />
          </span>
        ))}
      </div>
      <div className="relative mx-auto flex max-w-content flex-wrap items-center gap-14 px-4 pt-16 pb-30 sm:px-6 sm:pt-24 lg:pb-30">
        <div className="rise min-w-0 flex-[1_1_460px]">
          <p className="mb-5 inline-flex items-center gap-2 rounded-md border border-accent/35 bg-accent/10 py-1.5 pr-3.5 pl-2 text-sm font-medium text-accent-hover">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />
            {h.badge}
          </p>
          <h1 className="text-[2.5rem] leading-[1.05] font-extrabold tracking-tight text-balance text-foreground sm:text-6xl">
            {h.titleStart}
            <span className="relative text-accent sm:whitespace-nowrap">
              {h.titleAccent}
              <svg width="100%" height="14" viewBox="0 0 300 14" preserveAspectRatio="none" fill="none" aria-hidden="true" className="absolute -bottom-2.5 left-0">
                <path d="M2 10 C 80 2, 200 2, 298 8" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
              </svg>
            </span>
          </h1>
          <p className="mt-7 max-w-136 text-lg leading-relaxed text-muted sm:text-xl">{h.lead}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href={SIGNUP}>
              {h.primary}
              <ArrowRight aria-hidden="true" focusable="false" size={18} />
            </Link>
            <a className="btn btn-ghost" href="#refugios">
              {h.secondary}
            </a>
          </div>
          <p className="mt-5 flex items-center gap-2 text-sm text-muted">
            <Smartphone aria-hidden="true" focusable="false" size={16} className="shrink-0 text-accent" />
            {h.note}
          </p>
        </div>
        <ExampleCard />
      </div>
    </section>
  );
}

function ExampleCard() {
  const e = l.example;
  return (
    <div className="rise relative min-w-0 flex-[1_1_400px] [animation-delay:0.15s]" role="group" aria-label={e.label}>
      <div aria-hidden="true" className="absolute inset-[28px_-18px_-18px_28px] rotate-3 rounded-xl border border-accent/25 bg-accent/5" />
      <div className="relative rounded-xl border border-[#2c3d58] bg-surface p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted">
              <Paw size={22} />
            </div>
            <div>
              <p className="font-semibold text-foreground">{e.pet}</p>
              <p className="mt-0.5 text-[13px] text-muted">{e.study}</p>
            </div>
          </div>
          <span className="rounded-md border border-[#1e3a5f] bg-accent/10 px-2.5 py-1 text-xs font-semibold text-accent-hover">{e.badge}</span>
        </div>
        <div className="mt-5 flex flex-col gap-2.5">
          {e.rows.map((row) => {
            const high = row.tone === "high";
            return (
              <div
                key={row.name}
                className={`flex justify-between gap-3 rounded-lg p-3.5 ${high ? "border border-red-400/30 bg-red-400/10" : "bg-[#0f172a]"}`}
              >
                <div>
                  <p className="font-semibold text-foreground">{row.name}</p>
                  {row.detail ? <p className="mt-1 text-[13px] text-muted">{row.detail}</p> : null}
                  <p className="mt-0.5 text-[13px] text-muted">{row.before}</p>
                </div>
                <div className="text-right">
                  <p className={`text-lg font-bold ${high ? "text-red-300" : "text-foreground"}`}>{row.value}</p>
                  <p className={`mt-1.5 text-xs ${high ? "text-red-300" : "text-green-300"}`}>{high ? `↑ ${e.high}` : e.normal}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="absolute -bottom-8 -left-3 flex items-center gap-3 rounded-[10px] border border-[#2c3d58] bg-surface px-4 py-3.5 sm:-left-7">
        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-accent/15 text-accent">
          <Pill aria-hidden="true" focusable="false" size={18} />
        </span>
        <div>
          <p className="text-xs text-muted">{e.medicationLabel}</p>
          <p className="mt-0.5 text-sm font-semibold text-foreground">{e.medication}</p>
        </div>
      </div>
      <div className="absolute -top-6 -right-2 flex items-center gap-2.5 rounded-[10px] border border-[#2c3d58] bg-surface px-3.5 py-3 sm:-right-5">
        <CalendarClock aria-hidden="true" focusable="false" size={18} className="text-amber-300" />
        <p className="text-[13px] font-semibold text-foreground">{e.pending}</p>
      </div>
    </div>
  );
}

function Benefits() {
  const b = l.benefits;
  return (
    <section id="ventajas" className="relative overflow-hidden bg-[#0f172a]">
      <svg width="100%" height="70" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true" className="absolute -top-px left-0 block">
        <path d="M0 0 H1440 V20 C 1100 70, 340 70, 0 20 Z" fill="#0b1120" />
      </svg>
      <Paw size={300} className="absolute -right-16 -bottom-14 rotate-18 opacity-5" />
      <div className="relative mx-auto max-w-content px-4 pt-28 pb-24 sm:px-6 sm:pt-32 sm:pb-28">
        <Eyebrow>{b.eyebrow}</Eyebrow>
        <h2 className="mt-3.5 max-w-160 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
          <Heading start={b.titleStart} accent={b.titleAccent} />
        </h2>
        <ul className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
          {b.items.map((item, i) => {
            const Icon = BENEFIT_ICONS[i] ?? FileCheck2;
            return (
              <li key={item.title} className="card rounded-xl border border-border bg-surface/85 p-7">
                <div className="tile flex h-13 w-13 items-center justify-center rounded-[10px] bg-accent/12 text-accent">
                  <Icon aria-hidden="true" focusable="false" size={26} />
                </div>
                <h3 className="mt-5 mb-2 text-[19px] font-semibold text-foreground">{item.title}</h3>
                <p className="leading-relaxed text-muted">{item.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
      <svg width="100%" height="70" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true" className="absolute -bottom-px left-0 block">
        <path d="M0 70 H1440 V50 C 1100 0, 340 0, 0 50 Z" fill="#0b1120" />
      </svg>
    </section>
  );
}

function Steps() {
  const s = l.steps;
  return (
    <section id="como-funciona" className="relative mx-auto max-w-content px-4 pt-24 pb-24 sm:px-6">
      <Eyebrow>{s.eyebrow}</Eyebrow>
      <h2 className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
        <Heading start={s.titleStart} accent={s.titleAccent} />
      </h2>
      <div className="relative mt-14">
        {/* Runs from the center of circle 1 to the center of circle 3 (3 columns, 32px gap, 64px circles). */}
        <svg
          className="steps-line absolute top-3 left-8 h-10 w-[calc((100%-64px)*2/3+64px)]"
          viewBox="0 0 1000 40"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <path className="dash" d="M0 20 C 160 -6, 340 46, 500 20 S 840 -6, 1000 20" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2" />
        </svg>
        <ol className="relative grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-8 p-0">
          {s.items.map((item, i) => {
            return (
              <li key={item.title} className="flex flex-col gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-accent bg-background text-2xl font-extrabold text-accent"
                >
                  {i + 1}
                </span>
                <h3 className="mt-3 text-xl font-semibold text-foreground">{item.title}</h3>
                <p className="leading-relaxed text-muted">{item.body}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function Shelters() {
  const s = l.shelters;
  return (
    <section id="refugios" className="mx-auto max-w-content px-4 pb-24 sm:px-6">
      <div className="relative overflow-hidden rounded-xl border border-[#2c3d58] bg-surface px-6 py-12 sm:px-12 sm:py-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg width="480" height="480" viewBox="0 0 480 480" fill="none" className="absolute -top-36 -right-36">
            <circle cx="240" cy="240" r="230" stroke="#818cf8" strokeOpacity="0.18" />
            <circle cx="240" cy="240" r="170" stroke="#818cf8" strokeOpacity="0.14" />
            <circle cx="240" cy="240" r="110" stroke="#818cf8" strokeOpacity="0.1" />
          </svg>
          <Paw size={28} fill="#fcd34d" className="absolute right-[9%] bottom-10 rotate-30 opacity-25" />
          <Paw size={22} fill="#fcd34d" className="absolute right-[14%] bottom-20 rotate-15 opacity-20" />
          <Paw size={18} fill="#fcd34d" className="absolute right-[12%] bottom-32 rotate-40 opacity-10" />
        </div>
        <div className="relative flex flex-wrap items-center gap-10">
          <div className="min-w-0 flex-[1_1_420px]">
            <p className="inline-flex items-center gap-2 rounded-md border border-amber-800 bg-amber-300/10 px-3 py-1 text-[13px] font-semibold text-amber-300">
              <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-amber-300" />
              {s.eyebrow}
            </p>
            <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
              {s.titleStart}
              <span className="text-amber-300">{s.titleAccent}</span>
            </h2>
            <p className="mt-4 text-[17px] leading-relaxed text-muted">{s.lead}</p>
            <Link className="btn btn-primary mt-7" href={SIGNUP}>
              {s.cta}
            </Link>
          </div>
          <ul className="flex min-w-0 flex-[1_1_320px] list-none flex-col gap-3 p-0">
            {s.items.map((item) => (
              <li key={item} className="flex items-start gap-3 rounded-[10px] border border-accent/12 bg-background/50 px-4 py-3.5 leading-normal text-foreground">
                <Check aria-hidden="true" focusable="false" size={22} strokeWidth={2.2} className="mt-px shrink-0 text-accent" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** Latest donations, cached and refreshed about every 5 minutes so the landing stays static. */
async function getLatestDonations() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  return listDonations(createPublicClient(), LATEST_DONATIONS);
}

function Donations() {
  const s = l.donations;
  const d = t.donate;
  return (
    <section id="donaciones" className="mx-auto max-w-content px-4 pb-24 sm:px-6">
      <Eyebrow>{s.eyebrow}</Eyebrow>
      <h2 className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
        <Heading start={s.titleStart} accent={s.titleAccent} />
      </h2>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-muted">{s.lead}</p>
      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="min-w-0">
          <ul className="flex list-none flex-col gap-3 p-0">
            {d.split.map((part) => (
              <li key={part.percent} className="flex items-start gap-4 rounded-xl border border-accent/15 bg-surface px-5 py-4">
                <span className="shrink-0 text-2xl font-bold text-accent">{part.percent}</span>
                <span className="leading-normal text-foreground">{part.text}</span>
              </li>
            ))}
          </ul>
          {donateCvu ? (
            <div className="mt-3 rounded-xl border border-accent/15 bg-surface px-5 py-4">
              <p className="text-sm font-semibold text-muted">{d.cvuTitle}</p>
              <p className="mt-2 text-sm text-muted">{d.cvuLabel}</p>
              <p className="font-mono text-lg tracking-wide break-all text-foreground">{donateCvu}</p>
              {donateHolder ? (
                <p className="mt-2 text-foreground">
                  <span className="text-sm text-muted">{d.holderLabel}: </span>
                  {donateHolder}
                </p>
              ) : null}
              <CopyCvuButton cvu={donateCvu} />
            </div>
          ) : null}
          {donateUrl ? (
            <a className="btn btn-primary mt-4" href={donateUrl} target="_blank" rel="noopener noreferrer">
              {d.button}
              <span className="sr-only">{t.about.links.newTab}</span>
            </a>
          ) : null}
        </div>
        <div className="min-w-0 rounded-xl border border-accent/15 bg-surface px-5 py-5">
          <h3 className="text-lg font-semibold text-foreground">{s.listTitle}</h3>
          <p className="mt-1 text-sm text-muted">{s.listNote}</p>
          <DonorList />
          <Link className="navlink mt-4 inline-block" href="/donar">
            {s.seeAll}
          </Link>
        </div>
      </div>
    </section>
  );
}

async function DonorList() {
  const d = t.donate;
  const donations = await getLatestDonations();
  if (!donations) {
    return <p className="mt-4 text-danger">{d.loadError}</p>;
  }
  if (donations.length === 0) return <p className="mt-4 text-muted">{d.donorsEmpty}</p>;
  return (
    <table className="mt-4 w-full text-left text-sm">
      <thead className="text-muted">
        <tr>
          <th scope="col" className="py-2 font-medium">{d.columns.name}</th>
          <th scope="col" className="py-2 text-right font-medium">{d.columns.amount}</th>
          <th scope="col" className="py-2 text-right font-medium">{d.columns.date}</th>
        </tr>
      </thead>
      <tbody>
        {donations.map((donation) => (
          <tr key={donation.id} className="border-t border-surface-muted">
            <td className="py-2 break-words text-foreground">{donation.donor_name ?? d.anonymous}</td>
            <td className="py-2 text-right whitespace-nowrap tabular-nums">
              {formatDonationAmount(donation.amount, donation.currency, locale)}
            </td>
            <td className="py-2 text-right whitespace-nowrap tabular-nums">{formatDonationDate(donation.donated_on, locale)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Developers() {
  const d = l.devs;
  return (
    <section id="devs" className="relative overflow-hidden bg-[#0f172a]">
      <svg width="100%" height="70" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true" className="absolute -top-px left-0 block">
        <path d="M0 0 H1440 V40 L 0 10 Z" fill="#0b1120" />
      </svg>
      <div className="relative mx-auto flex max-w-content flex-wrap items-center gap-12 px-4 pt-28 pb-24 sm:px-6 sm:pt-32 sm:pb-28">
        <div className="min-w-0 flex-[1_1_420px]">
          <Eyebrow>{d.eyebrow}</Eyebrow>
          <h2 className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
            <Heading start={d.titleStart} accent={d.titleAccent} />
          </h2>
          <p className="mt-5 text-[17px] leading-relaxed text-muted">{d.body}</p>
          <ul className="mt-7 flex list-none flex-wrap gap-2.5 p-0">
            {d.tags.map((tag) => (
              <li key={tag} className="rounded-md border border-[#334155] bg-background/60 px-3.5 py-1.5 text-sm text-slate-300">
                {tag}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <a className="btn btn-primary" href={ORIGINAL_REPO_URL}>
              <Code aria-hidden="true" focusable="false" size={18} />
              {d.code}
            </a>
            <a className="btn btn-ghost" href={INSTALL_GUIDE_URL}>
              {d.guide}
            </a>
          </div>
        </div>
        <div className="relative min-w-0 flex-[1_1_400px]">
          <div aria-hidden="true" className="absolute inset-[-18px_18px_18px_-18px] rounded-xl border border-dashed border-accent/35" />
          <div className="relative overflow-hidden rounded-[10px] border border-border bg-[#020617]">
            <div className="flex items-center gap-2 border-b border-surface-muted px-4 py-3.5" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-red-400" />
              <span className="h-3 w-3 rounded-full bg-amber-300" />
              <span className="h-3 w-3 rounded-full bg-green-300" />
              <span className="ml-2.5 font-mono text-[13px] text-slate-500">{d.terminal}</span>
            </div>
            <pre className="m-0 overflow-x-auto p-6 font-mono text-sm leading-[1.8] text-slate-300">
              <span className="text-slate-500">{d.cloneComment}</span>
              {"\n"}
              <span className="text-accent">$</span> git clone {CLONE_URL}
              {"\n"}
              <span className="text-accent">$</span> cd huellita-sanitaria &amp;&amp; pnpm install
              {"\n\n"}
              <span className="text-slate-500">{d.dbComment}</span>
              {"\n"}
              <span className="text-accent">$</span> npx supabase start
              {"\n\n"}
              <span className="text-slate-500">{d.doneComment}</span>
              {"\n"}
              <span className="text-accent">$</span> pnpm dev
              {"\n"}
              <span className="text-green-300">✓ Ready on http://localhost:3000</span>
            </pre>
          </div>
        </div>
      </div>
      <svg width="100%" height="70" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true" className="absolute -bottom-px left-0 block">
        <path d="M0 70 H1440 V60 L 0 30 Z" fill="#0b1120" />
      </svg>
    </section>
  );
}

function Story() {
  const s = l.story;
  return (
    <section aria-labelledby="historia" className="relative mx-auto flex max-w-content flex-wrap items-center gap-16 px-4 py-24 sm:px-6">
      <div className="relative min-w-0 max-w-105 flex-[1_1_320px]">
        <div aria-hidden="true" className="absolute inset-[20px_-20px_-20px_20px] rounded-xl border-2 border-accent/40" />
        <Image
          src="/duque.webp"
          alt={s.photoAlt}
          width={800}
          height={800}
          sizes="(min-width: 640px) 420px, 90vw"
          className="relative block aspect-square w-full rounded-xl object-cover"
        />
        <div className="absolute right-2 bottom-9 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-on-accent sm:-right-6">
          <Heart aria-hidden="true" focusable="false" size={30} fill="currentColor" />
        </div>
      </div>
      <div className="min-w-0 flex-[1_1_420px]">
        <Eyebrow>{s.eyebrow}</Eyebrow>
        <h2 id="historia" className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
          <Heading start={s.titleStart} accent={s.titleAccent} />
        </h2>
        {s.paragraphs.map((paragraph, i) => (
          <p key={paragraph} className={`${i === 0 ? "mt-5" : "mt-4"} text-[17px] leading-[1.7] text-muted`}>
            {paragraph}
          </p>
        ))}
        <blockquote className="mt-7 flex items-start gap-3.5">
          <Quote aria-hidden="true" focusable="false" size={32} fill="currentColor" className="shrink-0 text-accent opacity-60" />
          <p className="accent-serif text-xl leading-normal text-foreground">{s.dedication}</p>
        </blockquote>
      </div>
    </section>
  );
}

function Faq() {
  const f = l.faq;
  return (
    <section id="preguntas" className="relative mx-auto max-w-208 px-4 pb-24 sm:px-6">
      <Paw size={44} className="mx-auto mb-4 block opacity-35" />
      <h2 className="text-center text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
        <Heading start={f.titleStart} accent={f.titleAccent} />
      </h2>
      <div className="mt-11 flex flex-col gap-3">
        {f.items.map((item) => (
          <details key={item.question} className="rounded-[10px] border border-border bg-surface px-5 transition-colors sm:px-5.5">
            <summary className="flex min-h-16 items-center justify-between gap-4 text-[17px] font-semibold text-foreground">
              {item.question}
              <span aria-hidden="true" className="chev flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent/12 text-[22px] font-normal text-accent">
                +
              </span>
            </summary>
            <p className="mb-5 leading-relaxed text-muted">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  const c = l.final;
  return (
    <section id="empezar" className="mx-auto max-w-content px-4 pb-24 sm:px-6">
      <div className="relative overflow-hidden rounded-xl bg-[#38bdf8] px-6 py-16 text-center sm:px-10 sm:py-18">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <svg width="700" height="700" viewBox="0 0 700 700" fill="none" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
            <circle cx="350" cy="350" r="140" stroke="#0b1120" strokeOpacity="0.12" />
            <circle cx="350" cy="350" r="220" stroke="#0b1120" strokeOpacity="0.09" />
            <circle cx="350" cy="350" r="300" stroke="#0b1120" strokeOpacity="0.06" />
            <circle cx="350" cy="350" r="380" stroke="#0b1120" strokeOpacity="0.04" />
          </svg>
          <Paw size={120} fill="#0b1120" className="absolute top-[12%] left-[4%] -rotate-20 opacity-8" />
          <Paw size={90} fill="#0b1120" className="absolute right-[6%] bottom-[10%] rotate-25 opacity-8" />
        </div>
        <div className="relative">
          <Image src="/ico.png" alt="" width={64} height={64} className="mx-auto rounded-[10px]" />
          <h2 className="mx-auto mt-6 max-w-xl text-3xl leading-tight font-bold tracking-tight text-[#0b1120] sm:text-[2.75rem]">
            {c.title}
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-lg leading-relaxed text-[#082f49]">{c.body}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link className="btn bg-[#0b1120] text-slate-50" href={SIGNUP}>
              {c.primary}
            </Link>
            <a className="btn border border-[#0b1120] text-[#0b1120]" href="#refugios">
              {c.secondary}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  const f = l.footer;
  return (
    <footer className="border-t border-surface-muted">
      <div className="mx-auto flex max-w-content flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-muted sm:px-6">
        <p>
          {f.license} · {f.madeBy}{" "}
          <a className="text-accent no-underline hover:text-accent-hover" href={AUTHOR_URL}>
            krevaestudio.com
          </a>
        </p>
        <div className="flex flex-wrap gap-x-5">
          <a className="navlink" href="#devs">
            {f.code}
          </a>
          <a className="navlink" href="#preguntas">
            {f.faq}
          </a>
          {hasDonations ? (
            <Link className="navlink" href="/donar">
              {f.donate}
            </Link>
          ) : null}
          <Link className="navlink" href={LOGIN}>
            {f.login}
          </Link>
        </div>
      </div>
    </footer>
  );
}
