# Portfolio administrator

The live site loads its published content from `/api/content`. The original renderer and stylesheet are unchanged. The administrator signs in at `/admin/` using the existing Supabase Auth account.

- Edit projects, profile, contact fields, bilingual copy, images and project/gallery order. New projects start hidden. Save publishes only checked projects.
- A single PostgREST upsert updates the private editor document and filtered public document atomically. The API uses the existing owner JWT, not a service-role secret.
- Supabase RLS allows public reads only of the published row; database mutations and private media uploads are restricted to the existing administrator UUID. The storage bucket is private; the media endpoint signs downloads for 60 seconds only where permitted.
- Uploaded source files are retained when detached from a project, to avoid accidental permanent data loss. They are no longer returned to public visitors unless referenced by a published item.
- Existing static assets and Git history were public before this change. Hiding a project removes it from the live listing, but cannot retract previously downloaded or indexed assets.
- The existing Vercel production environment uses SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and ADMIN_UID. Never add a service-role key to the frontend.
- Login sessions last up to one hour; sign in again in a separate tab if a session expires before saving.
- Unit tests: `node --test tests/portfolio.test.cjs`.

## Design editor
The Design tab edits the public background, text and accent colors, independent title/body/caption font families, home/list/navigation/detail layouts, image fit/radius and motion. It uses allow-listed fonts and setting values. The original Cyan theme remains the default. The Preview dialog renders the same portfolio renderer in a same-origin iframe using unsaved editor data, with desktop/mobile width options; it includes only published projects. No database migration is needed because appearance is stored in the existing protected content document.
