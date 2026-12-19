<p align="center">
  <img src="public/ico.png" alt="Huellita Sanitaria logo: a poodle" width="96" height="96">
</p>

<h1 align="center">Huellita Sanitaria</h1>

<p align="center">
  A shared health record for your pets: documents, medication, lab results and pending tests in one place.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0--or--later-blue" alt="License: AGPL-3.0-or-later"></a>
</p>

<p align="center"><strong>English</strong> · <a href="README.md">Español</a></p>

---

## Contents

- [About](#about)
- [Editions](#editions)
- [Features](#features)
- [Shelters and rescuers](#shelters-and-rescuers)
- [Stack](#stack)
- [Quick start (local)](#quick-start-local)
- [Environment variables](#environment-variables)
- [Roles](#roles)
- [Signup modes](#signup-modes)
- [Donations](#donations)
- [Deploy (Supabase + Vercel)](#deploy-supabase--vercel)
- [Scripts and tests](#scripts-and-tests)
- [Project structure](#project-structure)
- [Your account](#your-account)
- [Security and privacy](#security-and-privacy)
- [License and forks](#license-and-forks)
- [Contributing](#contributing)
- [Credits](#credits)

## About

Huellita Sanitaria was born to care for Duque, a toy poodle whose health was fragile in his last
years. Two of us looked after him, and lab results, prescriptions and dose changes kept getting
lost in messages, photos and paper. We built a shared notebook to keep his whole history in one
place and know, at every vet visit, what had happened and what came next.

Duque is gone, but what we learned caring for him can help others going through the same. That is
why the code is open: anyone can run their own copy with their own database. No subscriptions, no
required payments, no data collection.

<p align="center">
  <img src="public/duque.webp" alt="Duque, a white toy poodle, sleeping curled up on a blanket" width="240">
</p>

> *For Duque, who taught us the true meaning of pure love and to care with patience.*

## Editions

The code comes in two editions, each on its own branch. Pick the one to copy based on who will use it.

| Edition | Branch | For whom | What it includes |
| --- | --- | --- | --- |
| **Individuals** | `main` | People and families caring for their pets. | Everything in [Features](#features). |
| **Shelters and rescuers** | `shelters` | One installation shared by shelters, rescuers and individuals. | Everything in `main`, plus organizations with their team, a list for many animals, adoptions and each shelter's own donate link ([guide](https://github.com/krevaestudio/huellita-sanitaria/blob/shelters/README.en.md#shelters-and-rescuers)). |

The shelters edition **adds** features and does not replace personal accounts. On the same
installation a shelter can sign up with its whole team, and so can a person who cares for their
poodle with their partner.

To copy an edition, clone its branch:

```bash
git clone --branch main https://github.com/krevaestudio/huellita-sanitaria      # individuals
git clone --branch shelters https://github.com/krevaestudio/huellita-sanitaria  # shelters and rescuers
```

Changes always flow from `main` into `shelters`, never the other way around.

## Features

| Area | What you can do |
| --- | --- |
| **Documents** | Upload PDFs and images (lab reports, prescriptions, imaging) to private storage, with preview, details, edit and delete. |
| **Medications** | Track dose and frequency, with the full regimen history and a status (active, paused, stopped, completed). |
| **Lab results** | See the latest results by panel, with out-of-range values flagged and how far they are from the reference, the change since the previous result, and the history of each analyte over time. |
| **Pending studies** | Keep the tests the vet ordered and mark them completed or cancelled. |
| **Lab PDF reading, no AI** | From a lab report PDF, Huellita reads the text on your own server (value, unit, reference, method and date), fills an editable preview and works out whether each value is low, normal or high. It understands the usual lab tables and "Name: value" lists. It does not read scanned PDFs or photos. |
| **AI extraction, no paid APIs (advanced option)** | For photos, scans or formats the reader does not know: copy a prompt, paste it with the file into the AI chat you already use, paste the answer back, review the same preview and confirm. The app never sends anything to an AI service. |
| **Multiple pets** | Dogs, cats, birds, rabbits, rodents, ferrets, reptiles and other species. |
| **Caregivers** | Invite other people to care for the same pet with an invite link. Whoever creates the pet is its owner (see [Roles](#roles)). |
| **Accounts** | Sign up and sign in with email and password, password reset and change, and optional two-step verification with an authenticator app (see [Your account](#your-account)). |
| **Languages** | Spanish and English, chosen per installation. |

The UI is designed for phones first.

## Shelters and rescuers

What this edition (branch `shelters`) adds. Accounts and personal pets work the same as in the
**Individuals** edition.

### Getting started

1. **Deploy the `shelters` branch** as explained in [Deploy](#deploy-supabase--vercel). If your
   repository also has `main`, Vercel deploys that one by default: change the branch in
   Settings → Environments → Production → *Branch Tracking*.
2. **Create your account and make yourself a platform admin** with the SQL in
   [Donations](#donations).
3. **Open signup** (`open` mode, see [Signup modes](#signup-modes)). New installations start in
   `invite_only`, where neither a new shelter nor its team can create their accounts.
4. **The shelter creates its organization** from the menu: **Organizations → Create an organization**.
   Anyone with an account can do it, and becomes its first admin.
5. **Approve it** in **My account → Review organizations** (`/administracion/organizaciones`). While
   it is pending, the shelter can invite its team but cannot add animals.

### What you can do

| Section | What you can do |
| --- | --- |
| **Team** | Invite people with a role, change it or remove them. Each link works once, expires after 7 days and can be revoked. |
| **Animals** | See every animal of the organization, search by name or microchip and filter by status: available, in foster care or adopted. Each one has its intake date and the same health record as a personal pet. |
| **Adoptions** | Move an animal to the adopter's account with its whole history (see [Adoptions](#adoptions)). |
| **Public page** | Publish a page with the shelter's banner, animals up for adoption and contact details, and another one to share when asking for donations (see [Public page](#public-page)). |
| **Donation link** | Save the shelter's own link or bank alias. The team sees it and, once the public page is published, so does anyone. The platform does not record those donations. |
| **Storage** | Each organization has a limit for its animals' documents and photos: 1 GB by default. Platform admins change it, between 1 MB and 10 TB. Personal pets do not have this limit. |

### Organization roles

| Action | Admin | Vet | Volunteer |
| --- | --- | --- | --- |
| Add animals, see and edit their record and health history | Yes | Yes | Yes |
| Choose which animals the public page shows, with their photo | Yes | Yes | Yes |
| Delete records and documents (with their files) | Yes | Yes | Yes |
| Give an animal in adoption | Yes | No | No |
| Delete an animal (with all its documents and records) | Yes | No | No |
| See an animal's change history | Yes | No | No |
| Manage the team, the invites, the public page and the donation link | Yes | No | No |
| Leave the organization | If another admin remains | Yes | Yes |

- An organization's animals have no personal owner or caregivers: the whole team has access.
- The team list does not show its members' emails. Admins do see, in each animal's change history,
  the email of whoever made each change.
- **In `invite_only`, a team invite does not allow creating an account.** The invited person needs
  to have one. Adoption links do allow it.
- If the last admin's account is deleted, the earliest member becomes the admin.
- When an organization is rejected, its team keeps the animals it already had but cannot add more.

### Public page

Each approved shelter can have its own page, open to people without an account:

| Address | What it shows |
| --- | --- |
| `/refugios/<address>` | Banner, name, description, [animals up for adoption](#animals-up-for-adoption), donations, WhatsApp, Instagram and street address. |
| `/refugios/<address>/donar` | Only how to donate: the one to share. It exists once a donation link is saved. |

1. An admin opens the organization and chooses **Edit the public page**.
2. They save the page address and the details to show. Everything is optional except the page address.
3. They can upload a banner. The app crops it to 1500 × 500 pixels and removes the photo's hidden
   data, such as the place where it was taken. Without one, the page shows the Huellita banner.
4. They choose **Publish the page**. Until then nobody outside sees it, and they can unpublish it at
   any time.

- **People who care for animals at home** can write only the area or leave the address blank: anyone
  can see what is published.
- The page does not show the team or any email.
- If a platform admin rejects the organization, its page is no longer shown.

#### Animals up for adoption

No animal appears by itself: the team chooses which ones are shown.

1. Anyone on the team opens the animal's edit page and goes to **Public page**.
2. They can upload a photo and write a text of up to 300 characters.
3. They check **Show on the public page** and save. It is visible once the page is published.

| Published | Never published |
| --- | --- |
| Name, species, breed, sex, age, weight, status, photo and text | Notes, microchip, intake date, health history and documents |

- **Only an organization's animals can have a photo**, personal pets cannot. There is one per animal:
  the browser shrinks it to 1000 pixels at most before the upload and removes its hidden data, such as
  the place where it was taken. It takes 512 KB at most and counts toward the storage limit.
- Each animal has a button to ask about it, on WhatsApp or, if the shelter did not add one, on
  Instagram.
- An animal marked as adopted is no longer shown. If it is adopted [by link](#adoptions), its photo
  and text are also deleted.
- The page shows the 200 most recent animals.

#### A subdomain for each shelter (optional)

With your own domain, each shelter can have its address, `theshelter.yourdomain.org`, and
`theshelter.yourdomain.org/donar` to ask for donations. The `/refugios/…` ones keep working.

1. **Add the domains in Vercel** (Settings → Domains): `yourdomain.org` and `*.yourdomain.org`. The
   second one needs the domain to use
   [Vercel's nameservers](https://vercel.com/docs/platforms/multi-tenant-platforms/quickstart). If
   you already use it for email, copy its DNS records first.
2. **Set the variables** `NEXT_PUBLIC_SITE_URL=https://yourdomain.org` and
   `NEXT_PUBLIC_SHELTERS_DOMAIN=yourdomain.org`, and deploy the app again.

From then on, each shelter has its subdomain as soon as it publishes its page, with nothing else to
set up. Only those two pages live there: the team always signs in on the main domain.

**To try it without a domain**, on your computer:

```bash
NEXT_PUBLIC_SHELTERS_DOMAIN=localhost:3000 pnpm dev
# then open http://theshelter.localhost:3000
```

### Adoptions

1. An admin opens the animal's edit page and creates a link under **Give in adoption**. It works
   once, expires after 7 days and can be revoked.
2. The adopter opens the link and signs in or creates an account. Before accepting, they see which
   animal it is, which shelter gives it and what that shelter will still be able to see.
3. When they accept, the animal moves to their account with its documents, medication, studies and
   microchip. The app has no way to undo it.

After the adoption:

| Who | What they can do |
| --- | --- |
| **The adopter** | Is the owner, with everything that includes (see [Roles](#roles)). They can end the shelter's access from the edit page; once ended, it cannot be given back. |
| **The shelter's team** | Still sees the record and its history, including what is added later, without being able to change anything. It does not see the adopter's name or email, only their account's internal id. |

In the change history the adopter receives, the shelter's name replaces the team's emails. When
an admin stops being one, their pending adoption links are revoked.

### Privacy between organizations

Each team only reaches its own organization's animals. Platform admins see each organization's name,
status and storage, but not its animals or documents. These rules live in the database (migrations
`0016`, `0017` and `0021` to `0026`), so they cannot be bypassed from the API. Without an
account, an invite or an adoption link, only the [public page](#public-page) the shelter published is visible.

## Stack

| Layer | Technology |
| --- | --- |
| Framework | [Next.js](https://nextjs.org) 16.4 (App Router, Cache Components), React 19.3, TypeScript 5 |
| Styling | Tailwind CSS 4, [lucide-react](https://lucide.dev) icons |
| Backend | [Supabase](https://supabase.com): Postgres with Row Level Security, Auth, Storage |
| Tests | Vitest 5 (unit), pgTAP through `supabase test db` (database and RLS) |
| Tooling | pnpm 11, ESLint 9, Supabase CLI 3.6 |

## Quick start (local)

**Prerequisites:** Node.js 24 (the version the project is developed with), pnpm 11, and Docker
running (for the local Supabase stack).

1. **Install dependencies**

   ```bash
   pnpm install
   ```

2. **Start Supabase locally.** This applies every migration in `supabase/migrations/`.

   ```bash
   pnpm db:start
   ```

3. **Get the local URL and publishable key**

   ```bash
   npx supabase status -o env
   ```

   Use `API_URL` and `PUBLISHABLE_KEY` from the output. Never put `SECRET_KEY` or
   `SERVICE_ROLE_KEY` in the app.

4. **Create `.env.local`** in the repository root (git ignores it) with:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_local_key
   ```

5. **Run the app**

   ```bash
   pnpm dev
   ```

6. **Open <http://localhost:3000>**, choose *Create account*, sign up and add your first pet.
   Email confirmation is on locally too: the message lands in Mailpit
   (<http://127.0.0.1:54324>); open the link, then sign in. Passwords need at least 10
   characters with uppercase and lowercase letters and a number. Supabase Studio runs at
   <http://127.0.0.1:54323>.

Stop the stack with `pnpm db:stop`. `pnpm db:reset` recreates the local database and re-applies
the migrations (local data is deleted).

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase API URL. Local: `API_URL` from `supabase status`. Cloud: the project URL in your Supabase project settings. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key (`sb_publishable_…`), from the project's API keys. |
| `NEXT_PUBLIC_APP_LOCALE` | No | UI language: `es` or `en`. Default: `es`. |
| `NEXT_PUBLIC_SOURCE_URL` | No | Public URL of the source code of *your* installation, linked from the About page. Must start with `http://` or `https://`. Default: the original repository. Set it if you run a modified version. |
| `NEXT_PUBLIC_SITE_URL` | Yes, in production | Public origin of your app, for example `https://your-app.vercel.app`, used to build invite links. Must be a bare `http(s)` origin (no path); a trailing slash is ignored. Unset or invalid: links use the request's `Host`/`X-Forwarded-*` headers. |
| `NEXT_PUBLIC_SHELTERS_DOMAIN` | No | Domain of the shelters' subdomains, without `https://`, for example `yourdomain.org` (see [A subdomain for each shelter](#a-subdomain-for-each-shelter-optional)). Unset or invalid: the pages live only at `/refugios/<address>`. |
| `NEXT_PUBLIC_APP_TIME_ZONE` | No | IANA time zone for "today" (current regimens, dates), for example `Europe/Madrid`. Unset or invalid: `America/Argentina/Buenos_Aires`. |
| `NEXT_PUBLIC_DONATE_URL` | No | Donate link for *your* installation (Cafecito, Mercado Pago, Ko-fi…), which turns on the public donations page (see [Donations](#donations)). Must start with `http://` or `https://`. Unset or invalid: no donations page or link. |
| `NEXT_PUBLIC_DONATE_CVU` | No | CVU of *your* installation (22 digits, spaces allowed). `/donar` shows it with a button to copy it. Either the CVU or `NEXT_PUBLIC_DONATE_URL` turns on the donations page. Unset or invalid: not shown. |
| `NEXT_PUBLIC_DONATE_HOLDER` | No | Name of the CVU holder, which `/donar` shows next to the number. |
| `NEXT_PUBLIC_SHOW_LANDING` | No | Shows a presentation page at `/` to visitors who are not signed in. Only the exact value `true` turns it on. Unset or any other value: installations keep the normal start and `/` leads to sign-in. Signed-in users always see their dashboard. |

`NEXT_PUBLIC_*` values are inlined at build time: rebuild or redeploy after changing them. Both
Supabase values are safe in the browser because Row Level Security controls access. The app never
uses a secret or service-role key; do not add one.

## Roles

Every pet has one **owner** (whoever created it) and can have **caregivers** (invited people). A
shelter's animals follow the [organization roles](#organization-roles).

| Action | Owner | Caregiver |
| --- | --- | --- |
| See and edit the pet and its records (documents, medication, lab results) | Yes | Yes |
| Create, list and revoke invite links | Yes | No |
| Remove caregivers | Yes | No |
| Transfer ownership to a caregiver | Yes | No |
| Delete records and documents (with their files) | Yes | Yes |
| Delete the pet (with all its documents and records) | Yes | No |
| See the change history | Yes | No |
| Leave the pet | Must transfer ownership first | Yes |

Everything is managed from the pet's edit page. The rules live in the database (migration
`0009`): `remove_pet_member`, `leave_pet`, `transfer_pet_ownership` and `revoke_pet_invite` check
the role, so they cannot be skipped through the API. For pets created before `0009`, the earliest
member became the owner. If the owner's account is deleted, the earliest remaining caregiver
becomes the owner.

In the member list, the owner sees each caregiver's account email, to tell them apart before
transferring ownership or removing someone. Caregivers do not see other members' emails
(`list_pet_members` function, migration `0013`).

Note: a caregiver can edit **and delete** any of the pet's records or documents (and their
files). Only invite people you trust.

### Change history

The database records who added, edited or deleted each of the pet's records: its profile,
documents, medications and doses, study orders, lab results, diagnoses and AI analyses. For
example: "Caro deleted the document «March blood test»". The owner sees it from the pet's edit
page, under **View change history** (the latest 200 changes).

- Database triggers write it (migration `0011`): no account, not even the owner's, can add, edit
  or delete entries, and caregivers cannot read them.
- Each entry keeps the name of whoever made the change (their caregiver name or, without one, their
  account email) and the record's name, so it stays readable after either is deleted.
- Rows deleted by a cascade (for example, the results of a deleted document) are covered by the
  main record's entry. Deleting the pet deletes its history too.

## Signup modes

| Mode | Who can create an account |
| --- | --- |
| `open` | Anyone who reaches your URL. |
| `invite_only` | Only people who open a valid invite link (not used, not revoked, not expired) and sign up from it. **Exception:** while the install has no accounts at all, the first person can sign up without an invite (to create your own account). If that sign-up fails (for example, the email could not be sent), wait a minute before trying again: until then it is rejected as if the invite were missing. |

The mode lives in the database (`public.app_settings`, migrations `0007`, `0008`, `0009`, `0018` and
`0019`). New installations start as `invite_only`. Supabase Auth enforces
it with the Postgres auth hook `public.hook_before_user_created` ("before user created"), so
calls straight to the Auth API cannot skip it. Switch it with SQL (Supabase SQL editor, or
`psql` locally):

```sql
update public.app_settings set signup_mode = 'invite_only';
-- back to open:
update public.app_settings set signup_mode = 'open';
```

In `invite_only` the sign-up page shows an "invitation only" notice unless it was opened from an
invite link. The invite is accepted after the new user signs in, as usual.

- **Each invite link allows one new account.** The hook records the link in
  `public.pet_invite_signups` when the account is created, so a second sign-up with the same link
  is rejected (even if the invite was not accepted yet, and even if the account edits its
  metadata). If that sign-up fails and no account is created, the link works again after a minute.
- **A missing settings row closes sign-up** (it behaves as `invite_only`). The row cannot be
  deleted.
- **Users created by an admin** (`auth.admin.createUser`, or "Add user" in the Supabase
  dashboard) also go through the hook: in `invite_only`, put `invite_token` (of a valid invite)
  in the user metadata, or switch the mode to `open` while you create them and back to
  `invite_only` afterwards.
- The related `NEXT_PUBLIC_*` values (`NEXT_PUBLIC_SITE_URL` for invite links,
  `NEXT_PUBLIC_APP_TIME_ZONE`) are applied at build time: rebuild or redeploy after changing them.
  The signup mode itself is read from the database and takes effect immediately.

**Confirmation email.** The email link goes to the app's `/autenticacion/confirmar` route, which shows
a button. Pressing it verifies the code on the server (`verifyOtp` with `token_hash`) and
continues where you were going (for example, the invite). It works from any browser, and opening
the link does not use it up: mail scanners and link previews open links too.

- **Local:** the template is `supabase/templates/confirmation.html`, enabled in
  `supabase/config.jsonc` (`auth.email.template.confirmation`). The app URLs in
  `additional_redirect_urls` must match the port you use. The local email limit is 30 per hour
  (`auth.rate_limit.email_sent`).
- **Supabase cloud:** in Authentication → Emails → *Confirm signup*, replace the link with
  `{{ .SiteURL }}/autenticacion/confirmar?token_hash={{ .TokenHash }}&type=email&next={{ .RedirectTo }}` (or
  copy the template), and add `https://your-domain/**` to the Redirect URLs. The link is built
  from the *Site URL*, so it works even if Supabase rejects the redirect; `next` only says which
  page to open afterwards. Cloud email limits are set in the
  dashboard (with your own SMTP).

**Enable the hook:**

- **Local:** already enabled in `supabase/config.jsonc` (`auth.hook.before_user_created`). Restart
  the stack (`pnpm db:stop && pnpm db:start`) if you started it before pulling this change.
- **Supabase cloud:** after applying the migrations, go to Authentication → Hooks, add a
  *Before User Created* hook, choose *Postgres* and select the function
  `public.hook_before_user_created`. Without the hook, sign-up stays open whatever the mode says.

## Donations

If you set `NEXT_PUBLIC_DONATE_CVU` (with `NEXT_PUBLIC_DONATE_HOLDER` for the holder's name) or
`NEXT_PUBLIC_DONATE_URL`, the installation has a public `/donar` page (linked from About): it
explains where the money goes, shows the CVU and its holder with a copy button, links to the donate
page if there is one and shows who donated. Either the CVU or the URL is enough. Donations reach
*your* account; the split the page shows (70% for a shelter or an animal that needs to raise money,
30% for the development and maintenance of the project) is something you do outside the app.
Without a CVU or a URL, the page does not exist. Donations are entered by hand: there is no public
form and no payment integration.

The donor list is entered by hand. Only **platform admins** write it (migrations `0014` and
`0015`), from **My account → Manage donations** (`/administracion/donaciones`); anyone can read it, even
signed out. Leave the name empty unless the donor agreed to show it: it appears as "Anonymous". The
public list does not show who entered each donation.

There is no screen to name admins: use SQL (Supabase SQL editor, or `psql` locally). If the account
turned on two-step verification, it only acts as an admin after signing in with the code.

```sql
insert into public.platform_admins (user_id)
  select id from auth.users where email = 'you@example.org';
-- to remove the role:
delete from public.platform_admins
  where user_id = (select id from auth.users where email = 'you@example.org');
```

## Deploy (Supabase + Vercel)

### 1. Create the Supabase project

Create a project at [supabase.com](https://supabase.com) and note its URL and publishable key.

### 2. Apply the migrations

Pick one:

| Option | How |
| --- | --- |
| **CLI (recommended)** | `npx supabase link --project-ref <your-project-ref>`, then `npx supabase db push` |
| **SQL editor** | Run each file in `supabase/migrations/` in filename order (some numbers are skipped on purpose). |

The migrations create the tables, the RLS policies, the private `documents` storage bucket, the
public `organization-banners` and `animal-photos` buckets (the banners and photos of the shelters'
pages) and the signup mode setting with its auth hook function.

They also grant the API privileges on each table. Since May 2026, new Supabase projects no longer
grant them automatically, so there is no need to turn on *Automatically expose new tables*. If you
add a table, revoke and grant its privileges in the migration that creates it, like the others do:
the local stack still grants them automatically and would not tell you they are missing.

### 3. Configure Auth

In Authentication → URL Configuration:

- **Site URL:** your production URL, for example `https://your-app.vercel.app`. Confirmation
  emails link back here.
- **Redirect URLs:** add `https://your-domain/**` (and the same for preview URLs, if you use
  them). Also change the *Confirm signup* template (see [Signup modes](#signup-modes)).

**Decide about open sign-up.** In `open` mode, *anyone who reaches your URL can
create an account*. They only see the pets they create or are invited to, but they use your
database and storage. For a private installation, switch to `invite_only` and enable
the hook before creating your account (the first account can sign up without an invite) (see [Signup modes](#signup-modes)): invited caregivers can
still sign up from their invite link. To close sign-up completely, turn off new user sign-ups in
the Supabase Auth settings instead.

Cloud projects require email confirmation by default: new users click the link in the email
before signing in.

**Production Auth security checklist.** `supabase/config.jsonc` only applies to the local stack;
on a cloud project check these by hand (Authentication → Providers → Email, Policies/Attack
Protection and URL Configuration):

- [ ] **Passwords:** at least 10 characters with lowercase, uppercase letters and digits (matches
      the app's signup form).
- [ ] **Secure password change** on: changing the password requires recent authentication.
- [ ] **Require current password when updating** on: the *My account* page always asks for it.
- [ ] **Authenticator app two-step verification** (Authentication → Multi-Factor → *TOTP*)
      enabled for enrollment and verification.
- [ ] **Confirm email** on.
- [ ] **Leaked password protection** (HaveIBeenPwned) on, if your plan includes it.
- [ ] **CAPTCHA: leave it off.** The app does not send the CAPTCHA token yet, so turning it on
      blocks every signup and sign-in. Keep in mind that the app calls Auth from the server:
      Supabase's rate limits *and* the app's own rate limit are counted per server IP, shared by
      every user, so someone abusing the form can exhaust the limit for everyone.
- [ ] **Site URL** and **Redirect URLs** set to your real domain (no `localhost`).
- [ ] **`NEXT_PUBLIC_SITE_URL`** set on Vercel to that same origin (required in production:
      without it, invite and confirmation links depend on request headers).
- [ ] **Signup mode:** new installations start as `invite_only`. If you opened it to create
      accounts, close it in the SQL editor:
      `update public.app_settings set signup_mode = 'invite_only';`
- [ ] **Your own SMTP, before inviting anyone.** Supabase's built-in email only sends to the
      members of your Supabase organization's team, at most 2 per hour. Also, free projects created
      since June 2026 cannot change the email templates without their own SMTP, and the app needs
      its templates.
- [ ] ***Confirm signup* template** uses the `{{ .SiteURL }}`-based link (see
      [Signup modes](#signup-modes)).
- [ ] ***Reset password* template** uses the link
      `{{ .SiteURL }}/autenticacion/confirmar?token_hash={{ .TokenHash }}&type=recovery&next=/nueva-contrasena`
      (or copy `supabase/templates/recovery.html`), and the *Reauthentication* template shows the
      code `{{ .Token }}` (or copy `supabase/templates/reauthentication.html`).
- [ ] Refresh token rotation on (the default).

### 4. Deploy on Vercel

1. Import the repository in [Vercel](https://vercel.com/new). The Next.js defaults work as is.
2. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, plus
   `NEXT_PUBLIC_SITE_URL` (required in production) and the optional `NEXT_PUBLIC_APP_LOCALE`,
   `NEXT_PUBLIC_APP_TIME_ZONE` and `NEXT_PUBLIC_SOURCE_URL`.
3. Deploy.

### 5. First login

Open your URL, sign up, confirm your email, sign in and add your first pet. To share it, open the
pet's edit page and create an invite link.

## Scripts and tests

| Command | What it does |
| --- | --- |
| `pnpm dev` | Development server on <http://localhost:3000>. |
| `pnpm build` | Production build. |
| `pnpm start` | Serve the production build. |
| `pnpm lint` | ESLint. |
| `pnpm test` | Unit tests with Vitest (`src/**/*.test.ts`). |
| `pnpm db:start` | Start the local Supabase stack (Docker). |
| `pnpm db:stop` | Stop the local Supabase stack. |
| `pnpm db:reset` | Recreate the local database and re-apply the migrations. |
| `pnpm db:test` | pgTAP database tests (`supabase/tests/`): RLS isolation, pet creation, invites, signup modes, change history. Needs `pnpm db:start`. |

Before opening a pull request:

```bash
pnpm test && pnpm db:test && pnpm lint && pnpm build
```

## Project structure

```text
src/
  app/
    (app)/          signed-in area: dashboard, documents, medications, studies, pets, organizations
    acerca-de/      public About page (license and source links)
    refugios/       public page of each shelter and its page to donate
    iniciar-sesion/ crear-cuenta/ invitacion/ invitacion-organizacion/ adopcion/
  lib/
    supabase/       browser and server clients, env validation, database types
    i18n/           all UI strings (es, en)
    extraction/     PDF reader (pdf/), AI prompt, tolerant parser, result validation
    medications/ studies/ documents/ pets/ auth/ organizations/
  proxy.ts          refreshes the Supabase session and protects private routes
supabase/
  migrations/       schema, RLS and storage policies (apply in order)
  tests/            pgTAP database tests
  config.jsonc      local Supabase stack
public/             logo (ico.png), Duque's photo (duque.webp) and the shelters' banner (banner-refugio.png)
```

## Your account

From the menu at the top right, **My account** lets you:

- **Change your password.** It asks for the current one. If you signed in more than a day ago, it
  also asks for a code sent by email.
- **Turn on two-step verification.** Scan a QR code with an authenticator app (Google
  Authenticator, Aegis, 1Password…) and confirm with the first code. From then on, signing in asks
  for the password and the app's code. You can turn it off from the same page.

**Forgot your password.** On the sign-in screen, *Forgot your password?* emails a link to choose a
new one. If the account has two-step verification, the code is asked too.

**Lost the authenticator app.** There are no backup codes: whoever runs the installation can remove
the factor in Supabase (Authentication → Users → the person → delete the factor), or in the SQL
editor:

```sql
delete from auth.mfa_factors
where user_id = (select id from auth.users where email = 'person@example.com');
```

## Security and privacy

- **Row Level Security by pet membership.** Every table is scoped to the pets you belong to;
  other users cannot read or change your data.
- **Private storage.** Documents live in a private bucket with the same membership rules. Only the
  banners and photos a shelter uploads for its page are public.
- **Verified files.** On upload, the server reads the first bytes and checks that the content
  matches the declared type (PDF, JPG, PNG, WEBP or HEIC); otherwise it deletes the file. PDF
  previews render in an `iframe` without `sandbox`, because Chrome does not start its PDF viewer
  in a sandboxed frame. It stays separate from the app anyway: it loads a short-lived signed URL
  from the Supabase origin (a different origin, with no access to the page), the content security
  policy only allows that origin in frames, and uploaded files cannot be overwritten.
- **Consistent data across pets.** The database stops a record of one pet from pointing at
  another pet's document, and a document's path, pet and type never change after upload.
- **Two-step verification in the database.** When an account turned on two-step verification,
  the database shows or changes its pets' data only after the code is entered (`aal2` session,
  migration `0012`): a stolen password is not enough, even calling the Supabase API directly.
- **No telemetry.** The app collects no analytics and sends data nowhere except your own Supabase
  project.
- **Local PDF reading.** The PDF text is read on your server with pdf.js; it never leaves for another service.
- **Manual AI extraction.** You copy and paste, so you decide what to share and with which AI, and
  you review everything before it is saved.

**Known limitations**

| Limitation | Detail |
| --- | --- |
| File checks only in the app | The app checks file contents on upload; a member of the pet who calls the Supabase API directly could store a document without that check (its type must still be on the allowlist). |
| One time zone per installation | `NEXT_PUBLIC_APP_TIME_ZONE` applies to every user and pet of the installation. |

## License and forks

Huellita Sanitaria is licensed under the **GNU Affero General Public License v3.0 or later**
([`LICENSE`](LICENSE)). In plain words: you can use, copy, modify and host it, but if you
distribute it or let others use it over a network, you must offer your source code under the
same license.

[`NOTICE.md`](NOTICE.md) adds terms allowed by AGPL section 7:

| Term | Meaning |
| --- | --- |
| 7(b) Attribution | Keep the notice "Based on Huellita Sanitaria — https://github.com/krevaestudio/huellita-sanitaria" and the dedication to Duque in the About page and in the README. |
| 7(c) Changes marked | Mark modified versions as changed; do not present them as the original. |
| 7(e) Name and logo | Do not use the name "Huellita Sanitaria" or the poodle logo as the name or brand of a modified version, except to state its origin. |

### If you fork or host your own version

- [ ] Keep the attribution and the link to the original project in the About page and the README.
- [ ] Publish your source code and set `NEXT_PUBLIC_SOURCE_URL` to it.
- [ ] Use a different name and logo.
- [ ] Mark your version as modified (for example, in the README and the About page).
- [ ] Keep the `LICENSE` and `NOTICE.md` files.

*This is a plain-language summary, not legal advice. `LICENSE` and `NOTICE.md` prevail.*

## Contributing

Issues and pull requests are welcome.

1. For larger changes, open an issue first to discuss them.
2. Keep UI strings in `src/lib/i18n/`, in both `es` and `en`.
3. Run `pnpm test`, `pnpm db:test`, `pnpm lint` and `pnpm build`.
4. Use [Conventional Commits](https://www.conventionalcommits.org) (`feat:`, `fix:`, `docs:` …).

Contributions are accepted under AGPL-3.0-or-later.

## Credits

- Made by [krevaestudio](https://github.com/krevaestudio), in memory of Duque.
- Built with [Next.js](https://nextjs.org), [Supabase](https://supabase.com),
  [Tailwind CSS](https://tailwindcss.com) and [Lucide](https://lucide.dev).
