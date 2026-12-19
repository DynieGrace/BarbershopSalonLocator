# Mati Groom & Glow Setup Guide

1. Install Node.js and MySQL.
2. In MySQL, run `database/schema.sql`. For an existing database created before the locator update, apply `database/migrations/001_add_shop_locator_fields.sql` once instead.
3. Copy `.env.example` to `.env`.
4. Set `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `SESSION_SECRET`.
5. Run `npm install`.
6. Run `npm run seed`.
7. Run `npm run dev`.
8. Open `http://localhost:3000`.

The seed data is synthetic and must not be presented as verified local businesses.

Shop owners can pin their location on the map, set opening and closing times, list services and prices, and keep available chair counts current. Administrators approve or reject shop submissions before public display. The interactive map requires internet access; the text directory remains usable without it.
