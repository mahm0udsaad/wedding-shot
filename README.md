# Wedding Drop

A camera-first wedding photo collector. Guests scan one QR code, take a photo,
and upload it directly to a private Supabase Storage bucket. The public planner
page displays the gallery and provides the QR code.

## Local setup

1. Rotate the service-role key that was shared in chat.
2. Copy the new key into `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.
3. In the Supabase SQL editor, run the files in `supabase/migrations/` in
   filename order. Existing installations must include
   `202607240002_wedding_customization.sql`.
4. Start the app:

```bash
npm run dev
```

Open `http://localhost:3000/planner` to create the wedding. The generated QR
points guests to `/w/[public-token]`. `/demo` previews the guest camera without
uploading to Supabase. The planner can edit the wedding name and date, choose
separate gallery and camera themes, preview the guest page, and download the QR
code as a PNG.

## Environment variables

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_SITE_URL
```

The service-role key is only read by server routes. Never prefix it with
`NEXT_PUBLIC_` and never commit `.env.local`.

## Public access

There is no login. The planner page, gallery controls, upload controls, and
delete actions are publicly reachable. Supabase tables and the storage bucket
remain private; browser requests go through the app's server routes.
# wedding-shot
