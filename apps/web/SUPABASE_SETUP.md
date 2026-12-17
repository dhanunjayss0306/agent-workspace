# Supabase setup

1. Create a Supabase project and configure Google as an Auth provider. Add the deployed app URL and `http://localhost:3000/auth/callback` to the provider and Supabase redirect allowlists.
2. Run `supabase/migrations/202612170001_initial_schema.sql` in the Supabase SQL Editor (or apply it with the Supabase CLI). It creates an empty database; no demo tournaments, matches, or registrations are inserted.
3. Copy `.env.example` to `.env.local` and set the project URL and publishable key. Set `NEXT_PUBLIC_VOLUNTEER_FORM_URL` to the existing Google Form URL.
4. Sign in with the Google account that should be Main Admin, then promote that profile in the SQL Editor: `update public.profiles set role = 'main_admin' where email = lower('admin@example.com');` Do this only for the owner's account.
5. Deploy the existing Google Form approval handler to Supabase without changing the Form or Apps Script code:
   - Set Edge Function secrets `VOLUNTEER_FORM_SECRET` (same secret already stored in Apps Script) and `SUPABASE_SERVICE_ROLE_KEY`.
   - Deploy `supabase/functions/approve-volunteer` with JWT verification disabled as configured in `supabase/config.toml`.
   - Change only the Apps Script `APPROVAL_ENDPOINT` property to `https://YOUR_PROJECT.supabase.co/functions/v1/approve-volunteer`. Keep the form, submit trigger, payload (`{ email }`), and bearer-secret header unchanged.
6. Main Admin can assign approved hosts from a tournament's match assignment control. The database rejects assignments to accounts that are not Volunteer Hosts.

New Google accounts receive the Player role. An approved form email is stored until that Google account signs in, when the auth trigger creates the Volunteer Host profile. A pre-existing Player profile is promoted by the Edge Function after the form approval. The function refuses to change a Main Admin role.
