# MadeByGeorge

Dark-first AI video portfolio and private Cloudinary-backed studio dashboard.

## Setup

1. Install Node.js 20 or newer, then run `npm install`.
2. Create a MongoDB database (MongoDB Atlas works) and copy its connection string.
3. Copy `.env.example` to `.env.local` and enter your Cloudinary cloud name, API key, API secret, a strong `ADMIN_PASSWORD`, and the MongoDB connection string as `MONGODB_URI`.
4. In the Cloudinary console, allow unsigned requests only if needed elsewhere; this app uses signed uploads. No unsigned preset is required.
5. Run `npm run dev` and open `http://localhost:3000`. Visit `/admin` to sign in and upload videos.

Uploaded videos receive the `portfolio_video` Cloudinary tag. Their title, category, breakdown, aspect ratio, duration, Cloudinary video URL, and poster URL are stored in MongoDB. On first use, existing tagged Cloudinary videos are imported into MongoDB; entries without saved titles can be renamed in `/admin`.

Add the same `MONGODB_URI` value to Netlify under **Project configuration → Environment variables** before deploying. Keep `CLOUDINARY_API_SECRET`, `ADMIN_PASSWORD`, and `MONGODB_URI` private.
