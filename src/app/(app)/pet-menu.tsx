import Link from "next/link";
import { Building2, Info, PawPrint } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { t } from "@/lib/i18n";
import { animalListPath } from "@/lib/organizations/animals";
import { getPetChoices } from "@/lib/pet";
import { signOut } from "../actions";
import { MenuDisclosure } from "./menu-disclosure";
import { PetAvatar } from "./pet-avatar";
import { selectPet } from "./mascotas/actions";

const m = t.pets.menu;

const triggerClass =
  "flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-border bg-surface py-1 pr-3 text-sm font-medium text-foreground select-none hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring group-open:bg-surface-muted [&::-webkit-details-marker]:hidden";

// Right-aligned under the trigger; never wider than the phone screen. z-30 sits above the mobile tab bar.
const panelClass =
  "absolute top-full right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-1.5 text-sm text-foreground shadow-lg";

const itemClass =
  "flex min-h-11 w-full items-center gap-3 rounded-lg px-2.5 text-left hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring";

/**
 * Pet and account menu at the right of the header: the current pet opens a list to switch pets,
 * add or edit one, and sign out. Reads cookies and the database, so it streams behind Suspense.
 */
export function PetMenu() {
  return (
    <Suspense fallback={<div aria-hidden className="h-11 w-28 shrink-0 rounded-full border border-border bg-surface-muted" />}>
      <PetMenuContent />
    </Suspense>
  );
}

async function PetMenuContent() {
  // Never redirects: this layout also wraps /mascotas/nueva, where onboarding users have no pet yet.
  const { pets, current, email } = await getPetChoices();

  // While onboarding (or if the lookup failed; the page reports it) only the account part is shown.
  if (!current) {
    return (
      <MenuDisclosure
        triggerClassName={`${triggerClass} pl-3`}
        panelClassName={panelClass}
        trigger={
          <>
            <PersonIcon />
            <span>{m.account}</span>
            <ChevronIcon />
          </>
        }
      >
        <OrganizationsItem />
        <AboutItem />
        <Separator />
        <AccountItem email={email} />
        <SignOutItem />
      </MenuDisclosure>
    );
  }

  return (
    <MenuDisclosure
      triggerClassName={`${triggerClass} pl-1`}
      panelClassName={panelClass}
      trigger={
        <>
          <PetAvatar species={current.species} />
          <span className="max-w-[7rem] truncate sm:max-w-[12rem]">
            <span className="sr-only">{m.currentPet}: </span>
            {current.name}
          </span>
          <ChevronIcon />
        </>
      }
    >
      <p id="pet-menu-switch" className="px-2.5 pt-1.5 pb-1 text-xs text-muted">
        {m.switchPet}
      </p>
      <ul aria-labelledby="pet-menu-switch">
        {pets.map((pet) => {
          const isCurrent = pet.id === current.id;
          return (
            <li key={pet.id}>
              <form action={selectPet}>
                <input type="hidden" name="pet_id" value={pet.id} />
                <button type="submit" aria-current={isCurrent ? "true" : undefined} className={itemClass}>
                  <PetAvatar species={pet.species} />
                  <span className={`min-w-0 flex-1 truncate ${isCurrent ? "font-semibold" : ""}`}>{pet.name}</span>
                  {isCurrent ? <CheckIcon /> : null}
                </button>
              </form>
            </li>
          );
        })}
      </ul>
      <Separator />
      <Link href="/mascotas/nueva" className={itemClass}>
        <IconSlot>
          <PlusIcon />
        </IconSlot>
        {m.add}
      </Link>
      {!current.readOnly && (
        <Link href={`/mascotas/${current.id}/editar`} className={itemClass}>
          <IconSlot>
            <PencilIcon />
          </IconSlot>
          {m.edit}
        </Link>
      )}
      {current.organizationId && (
        <Link href={animalListPath(current.organizationId)} className={itemClass}>
          <IconSlot>
            <PawPrint aria-hidden focusable="false" size={18} strokeWidth={2} />
          </IconSlot>
          {m.animals}
        </Link>
      )}
      <Separator />
      <OrganizationsItem />
      <AboutItem />
      <Separator />
      <AccountItem email={email} />
      <SignOutItem />
    </MenuDisclosure>
  );
}

function OrganizationsItem() {
  return (
    <Link href="/organizaciones" className={itemClass}>
      <IconSlot>
        <Building2 aria-hidden focusable="false" size={18} strokeWidth={2} />
      </IconSlot>
      {m.organizations}
    </Link>
  );
}

function AboutItem() {
  return (
    <Link href="/acerca-de" className={itemClass}>
      <IconSlot>
        <Info aria-hidden focusable="false" size={18} strokeWidth={2} />
      </IconSlot>
      {m.about}
    </Link>
  );
}

/** Who is signed in (so shared devices and multiple accounts are easy to tell apart); opens the account page. */
function AccountItem({ email }: { email: string | null }) {
  if (!email) return null;
  return (
    <Link href="/mi-cuenta" className={`${itemClass} py-1.5`}>
      <IconSlot>
        <PersonIcon />
      </IconSlot>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-xs text-muted">{m.signedInAs}</span>
        <span className="block truncate text-foreground" title={email}>
          {email}
        </span>
        <span className="block text-xs text-accent">{t.account.link}</span>
      </span>
    </Link>
  );
}

function SignOutItem() {
  return (
    <form action={signOut}>
      <button type="submit" className={`${itemClass} text-muted hover:text-foreground`}>
        <IconSlot>
          <SignOutIcon />
        </IconSlot>
        {t.auth.signOut}
      </button>
    </form>
  );
}

/** Same width as the avatar so icon rows line up with the pet rows. */
function IconSlot({ children }: { children: ReactNode }) {
  return <span className="flex size-8 shrink-0 items-center justify-center text-muted">{children}</span>;
}

function Separator() {
  return <hr className="mx-1 my-1.5 border-border" />;
}

const iconProps = {
  "aria-hidden": true,
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function ChevronIcon() {
  return (
    <svg {...iconProps} width={16} height={16} className="shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...iconProps} className="shrink-0 text-accent">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg {...iconProps}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5M21 12H9" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg {...iconProps} className="shrink-0 text-muted">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}
