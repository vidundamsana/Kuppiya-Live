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

## Deploy the secure backend

1. Install Firebase CLI: `npm install -g firebase-tools`.
2. Run `firebase login` and `firebase use --add` to select the Firebase project used by your six `VITE_FIREBASE_*` values.
3. Run `cd functions && npm install && cd ..`.
4. Deploy trusted session actions and Firestore rules: `firebase deploy --only functions,firestore:rules`.
5. Test tutor acceptance, student-only session completion, and review creation using two test accounts before opening the app to real users.

Cloud Functions deployment requires the Firebase project to be on the Blaze (pay-as-you-go) plan. Set a budget alert in Google Cloud Billing first. The functions are deployed to `asia-south1`.

## Production limitations
The classroom currently uses public `meet.jit.si`; random room IDs are not access-control tokens. Do not use it for confidential sessions. Configure a secured Jitsi deployment with JWT-based room authorization before production. Priority sessions display Rs. 200 and credit Rs. 180 net on completion, but no payment gateway is connected. Do not collect payments until checkout and trusted server-side webhooks exist. Tutor acceptance, session completion, reviews, and tutor metrics are now handled by trusted Cloud Functions; deploy them and the Firestore rules before launch. Add App Check, moderation, abuse protection, monitoring, privacy terms and retention controls. Seed data is synthetic.