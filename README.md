# Kuppiya Live

Peer-to-peer exam help and 30-minute micro-tutoring for Sri Lankan university and A/L students.

## Stack
React + Vite, Tailwind CSS, React Router, Firebase Authentication, Cloud Firestore and Jitsi Meet.

## Local setup
1. Install Node.js 20+ and npm; clone this repository.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and fill the six Firebase Web App values from Firebase Console → Project settings → Your apps.
4. In Firebase Authentication enable Email/Password and Google providers. Add localhost and deployed hostnames to Authorized domains.
5. Create a Cloud Firestore database. Deploy `firestore.rules` and `firestore.indexes.json` using Firebase CLI: `firebase login`, `firebase init firestore`, then `firebase deploy --only firestore:rules,firestore:indexes`.
6. Run `npm run dev`; build with `npm run build`.

## Seed data
After configuring `.env`, run `npm run seed` to add three sample tutor profiles and five synthetic requests for SLTC, UOM, UOC and A/L students. Seed profiles are not sign-in accounts.

## Deploy
**Vercel:** Import repository, choose Vite, build command `npm run build`, output `dist`; set all six `VITE_FIREBASE_*` variables and authorize your Vercel domain in Firebase Auth.

**Firebase Hosting:** `firebase init hosting`, choose `dist` and configure as a single-page app; run `npm run build && firebase deploy --only hosting`. Authorize the Hosting domain in Firebase Auth.

## Routes
`/` Landing · `/auth` Sign in/register · `/dashboard` Student feed · `/tutor` Tutor dashboard · `/room/:sessionId` Jitsi classroom and review.

## Production limitations
The classroom uses public `meet.jit.si`; unique room names are not access-control tokens. Use secured Jitsi and room authorization for private sessions. Priority sessions display Rs. 200 and credit Rs. 180 net on completion, but no payment gateway is connected. Do not collect payments until checkout and trusted server-side webhooks exist. Rating/earnings writes are client initiated; move these to trusted Cloud Functions and harden rules before launch. Add App Check, moderation, abuse protection, monitoring, privacy terms and retention controls. Seed data is synthetic.