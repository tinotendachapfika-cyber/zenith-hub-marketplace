# Zenith Hub Marketplace — MVP starter

A responsive React/Vite web MVP for the Zimbabwean marketplace. It is designed as an installable/mobile-friendly web foundation for Android, iPhone and desktop. It uses Supabase for authentication, PostgreSQL, row-level security and storage-ready backend architecture.

## Confirmed commercial rules

- Buyer plan: USD $1 per 30-day membership period.
- Seller plan: USD $5 per 30-day membership period.
- Seller advertisement limit: unlimited.
- Optional owner-controlled 30-day promotional membership (disabled by default; one redemption per account).
- Payment methods: EcoCash and bank transfer.
- Manual payment review by the owner; automatic verification can be added only through an official provider integration.
- Owner dashboard includes a Promotions tab to enable or disable the 30-day advertising campaign.
- Eligible members can claim one 30-day buyer or approved-seller promotional membership per account; after expiry, standard $1/$5 renewal applies.
- Only the designated owner account can approve sellers.
- Buyer and seller arrange delivery and sale settlement directly.

## Included in this MVP

- Email/password registration and login (phone/OTP verification can be enabled in Supabase Auth settings).
- Member profile creation.
- Marketplace search and category filtering.
- Product and service advertisement creation.
- Seller application workflow.
- Owner-only seller approval/rejection RPC.
- Payment submission and owner review.
- 30-day subscription activation after payment confirmation.
- Owner dashboard with seller applications, payment queue, members and basic counts.
- Row-level security policies and protected profile fields.

## Important limitations before public launch

This is a working application starter, not yet a live production service. The following require project-specific setup and testing:

1. Create a Supabase project and apply the SQL migration.
2. Apply `supabase/migrations/002_payment_amount_guard.sql` and then `supabase/migrations/003_promotional_membership.sql` in order.
3. Configure the owner account securely.
4. Add real EcoCash merchant integration details and implement the provider's signed callback/status-check protocol. The app must not treat a screenshot or typed reference as automatic confirmation.
5. Add bank account instructions and continue manual bank reconciliation until a trusted bank API is available.
6. Configure image storage/upload (the first UI accepts a photo URL; production should use Supabase Storage with file validation).
7. Configure domain, HTTPS, privacy policy, terms, prohibited-items policy, support contact and backups.
8. Complete security, payment, mobile-browser and accessibility testing before public launch.
9. Configure expiry processing (scheduled Supabase function/cron) so expired memberships and advertisements are restricted automatically. The database checks prevent new publication without an active seller subscription; a production expiry job should also set expired statuses and hide existing published adverts.
10. Add phone OTP, abuse controls, rate limiting, report-handling workflow and full notification delivery.

## Local development

Requirements: Node.js 20+ and npm.

```bash
cp .env.example .env
# Edit .env with the Supabase project URL and anon key
npm install
npm run dev
```

For a production build:

```bash
npm run build
npm run preview
```

Deploy the `dist/` directory to a static host such as Vercel, Netlify or Cloudflare Pages. Set the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` environment variables in the hosting dashboard.

## Supabase setup

1. Create a Supabase project.
2. Open SQL Editor and run `supabase/migrations/001_initial_schema.sql`.
3. Run `supabase/migrations/002_payment_amount_guard.sql`.
4. Run `supabase/migrations/003_promotional_membership.sql`.
5. In Authentication settings, configure email confirmation and your desired phone OTP provider.
6. Add your Supabase URL and anon/public key to `.env`.
7. Register your personal owner account through the app.
8. In the Supabase SQL Editor, promote only that exact account using its Auth user UUID:

```sql
update public.profiles
set role = 'owner'
where id = 'PASTE-YOUR-AUTH-USER-UUID-HERE';
```

Do not expose the service-role key or let users choose their own role. Keep owner access protected with a strong unique password and MFA.

## Promotional membership

The 30-day launch promotion is optional and disabled by default. After applying migration `003_promotional_membership.sql`, sign in with the owner account, open Owner dashboard → Promotions, and turn the campaign on. The homepage displays a launch-offer banner while enabled. A signed-in member can claim one 30-day buyer membership or, after seller approval, one 30-day seller membership. A database uniqueness rule limits the offer to one redemption per account. The promotion cannot replace an active paid subscription. After 30 days, the member must renew at the normal $1/$5 rate.

## Payment verification

The app submits a payment request with plan, amount, method and reference. The owner confirms or rejects it in the owner dashboard. The database RPC `owner_review_payment` validates owner access, records the decision and activates a 30-day subscription only when confirmed. A later EcoCash integration should call a secure server-side verification flow after checking provider signature, transaction status, exact amount, currency, merchant account and duplicate transaction ID. Never put provider secrets in frontend environment variables.

## Owner-only seller approval

The app calls `owner_review_seller`. The function checks the authenticated user's owner role, writes the decision, updates the seller profile, sends an in-app notification and records an audit log. Ordinary members cannot approve sellers or edit protected role/subscription fields.

## Pricing source of truth

The current frontend displays the agreed buyer and seller prices. Before production, enforce plan-specific amounts in a server-side payment-intent function/database trigger so a modified browser cannot submit an incorrect amount. Do not treat client-submitted amounts as authoritative.

## Suggested next build tasks

- Supabase Storage image uploads and moderation.
- In-app enquiry/chat UI and unread counts.
- Favourites and reporting UI.
- Automatic subscription expiry/renewal job.
- EcoCash official merchant API integration.
- Push notifications and email/SMS templates.
- PWA manifest, icons and offline shell.
- App Store / Play Store packaging and review.
