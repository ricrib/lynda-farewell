# For Lynda — farewell website

A static public tribute plus a temporary Supabase-backed contribution and admin workflow.

## Public experience
- `index.html` — the page Lynda will see. It deliberately contains no submission button, deadline, admin link or collection mechanics.
- `messages.js` — static messages rendered on the public page.
- `styles.css` — public design.

## Temporary contribution tools
- `contribute.html` — share this URL privately with colleagues during the collection period.
- `admin.html` — private management page for the organiser.
- `contribute.js` — validates and submits messages and optional photos.
- `admin.js` — Supabase email/password sign-in, list contributions and delete entries.
- `supabase-config.js` — public project URL and anon key placeholders.
- `supabase-schema.sql` — database, RLS and storage setup.

## Configure Supabase
1. Create a Supabase project.
2. Open SQL Editor and run `supabase-schema.sql`.
3. In Authentication, create your own admin user manually. Keep public sign-ups disabled.
4. Copy the Project URL and anon/public key into `supabase-config.js`.
5. Deploy the site over HTTPS (Netlify is convenient for the collection phase).
6. Test a submission, admin sign-in and deletion before sharing the contribution link.

The anon key is intended for browser use. The service-role key is secret and must never be placed in frontend files. RLS policies are essential.

## Important security note before real-world use
This starter provides basic RLS policies and an admin sign-in. It is not yet hardened against spam or automated abuse. Before sharing widely, add a CAPTCHA/Turnstile or equivalent anti-spam control, rate limiting (ideally via an Edge Function), and test Storage policies. The public photo bucket means uploaded image URLs are accessible to anyone who obtains them. Do not collect confidential or sensitive information.

## Collection and moderation
- Share `contribute.html` privately with colleagues.
- Use `admin.html` to sign in and delete unwanted contributions.
- The public `index.html` remains a polished tribute and does not expose the contribution workflow.

## One-month static archive transition
1. Export contributions from Supabase, including image files from Storage.
2. Convert the export into `messages.js` entries. Use local image paths such as `images/<filename>.jpg`.
3. Verify every card, photo and music link in the static public page.
4. Publish the static archive to GitHub Pages.
5. Remove or disable `contribute.html`, `admin.html`, their JavaScript files and Supabase configuration from the public deployment.
6. Disable database access and remove the temporary Supabase project only after verifying the exported archive and keeping at least two backups.

## Local preview
Open `index.html` in a browser. Google Fonts require an internet connection; the page itself is static.
