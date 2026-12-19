import type { ReactNode } from "react";
import { MapPin, MessageCircle } from "lucide-react";
import { Eyebrow, Heading } from "@/app/ui/section";
import { t } from "@/lib/i18n";
import { instagramUrl, whatsappUrl } from "@/lib/organizations/profile";
import type { shelterPageContent } from "@/lib/organizations/public-sections";

const s = t.shelterPage;
const external = { target: "_blank", rel: "noopener noreferrer nofollow" };
const cardClass = "block rounded-xl border p-6 no-underline";

// lucide-react no longer ships brand icons.
function InstagramIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function Tile({ children, ghost }: { children: ReactNode; ghost?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`tile flex h-12 w-12 items-center justify-center rounded-[10px] ${ghost ? "bg-surface-muted text-muted opacity-60" : "bg-accent/12 text-accent"}`}
    >
      {children}
    </span>
  );
}

/** A contact field the shelter filled in. */
function ContactCard({ icon, label, value, href }: { icon: ReactNode; label: string; value: string; href?: string }) {
  const body = (
    <>
      <Tile>{icon}</Tile>
      <span className="mt-4 block text-sm font-semibold text-muted">{label}</span>
      <span className="mt-0.5 block text-xl font-semibold break-words text-foreground">{value}</span>
    </>
  );
  const className = `${cardClass} card border-border bg-surface/85`;
  return href ? (
    <a href={href} {...external} className={className}>
      {body}
      <span className="sr-only">{t.about.links.newTab}</span>
    </a>
  ) : (
    <div className={className}>{body}</div>
  );
}

/** A contact field the shelter has not filled in: its label, a message, and the shape of what will go there. */
function GhostContactCard({ icon, label, message }: { icon: ReactNode; label: string; message: string }) {
  return (
    <div className={`${cardClass} border-dashed border-[#334155] bg-surface/40`}>
      <Tile ghost>{icon}</Tile>
      <span className="mt-4 block text-sm font-semibold text-muted">{label}</span>
      <span aria-hidden="true" className="mt-2.5 block h-5 w-2/3 rounded bg-surface-muted" />
      <span className="mt-3 block text-sm text-muted">{message}</span>
    </div>
  );
}

type Props = {
  whatsapp: string | null;
  instagram: string | null;
  address: string | null;
  content: ReturnType<typeof shelterPageContent>["contact"];
};

/** WhatsApp, Instagram and address: a card for each, real or ghost. */
export function ContactSection({ whatsapp, instagram, address, content }: Props) {
  return (
    <section id="contacto" aria-labelledby="contact-title" className="mx-auto w-full max-w-content px-4 py-20 sm:px-6 sm:py-26">
      <Eyebrow>{s.contactTitle}</Eyebrow>
      <h2 id="contact-title" className="mt-3.5 text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-[2.625rem]">
        <Heading start={s.contactHeadingStart} accent={s.contactHeadingAccent} />
      </h2>
      <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(min(100%,17.5rem),1fr))] gap-5">
        {content.whatsapp === "real" && whatsapp ? (
          <ContactCard icon={<MessageCircle size={24} focusable="false" />} label={s.whatsapp} value={whatsapp} href={whatsappUrl(whatsapp)} />
        ) : (
          <GhostContactCard icon={<MessageCircle size={24} focusable="false" />} label={s.whatsapp} message={s.noContact.whatsapp} />
        )}
        {content.instagram === "real" && instagram ? (
          <ContactCard icon={<InstagramIcon />} label={s.instagram} value={`@${instagram}`} href={instagramUrl(instagram)} />
        ) : (
          <GhostContactCard icon={<InstagramIcon />} label={s.instagram} message={s.noContact.instagram} />
        )}
        {content.address === "real" && address ? (
          <ContactCard icon={<MapPin size={24} focusable="false" />} label={s.address} value={address} />
        ) : (
          <GhostContactCard icon={<MapPin size={24} focusable="false" />} label={s.address} message={s.noContact.address} />
        )}
      </div>
    </section>
  );
}
