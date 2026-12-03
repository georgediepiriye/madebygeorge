# MadeByGeorge

Dark-first AI video portfolio and private Cloudinary-backed studio dashboard.

## Setup

1. Install Node.js 20 or newer, then run `npm install`.
2. Copy `.env.example` to `.env.local` and enter your Cloudinary cloud name, API key, API secret, and a strong `ADMIN_PASSWORD`.
3. In the Cloudinary console, allow unsigned requests only if needed elsewhere; this app uses signed uploads. No unsigned preset is required.
4. Run `npm run dev` and open `http://localhost:3000`. Visit `/admin` to sign in and upload videos.

Uploaded videos receive the `portfolio_video` tag and the `title`, `category`, `description`, and `aspect_ratio` structured context values. The homepage queries Cloudinary and revalidates every 60 seconds; dashboard changes trigger an immediate homepage revalidation.
