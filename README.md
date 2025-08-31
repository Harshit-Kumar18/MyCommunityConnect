
# Community Notice Board (Static)

A lightweight, low-maintenance community notice board that you can host anywhere (GitHub Pages, Netlify, campus server).

## How it works
- Public pages show **Announcements**, **Events**, **Buy/Sell/Rent**, and **Contacts**.
- **Admin** page lets authorized users post updates using a simple **PIN** (default `1234`). Change it in Admin → Backup & Settings.
- Data is stored in the visitor's browser via `localStorage`. To share a common dataset, export JSON from Admin and replace `data/seed.json` before publishing.

## Quick start
1. Upload the whole folder to any static host.
2. Open `index.html`.
3. Go to `admin.html`, login with the PIN, and add posts.
4. Export JSON regularly as a backup.

## Notes
- This is designed for educational use. For multi-user or secure deployments, connect to a backend (Firebase/Supabase/WordPress) later.
