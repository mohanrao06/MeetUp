# MeetUp

MeetUp runs small browser video meetings with WebRTC, React, Socket.IO, Express and MongoDB. Hosts can create rooms, copy invites and find rooms in their personal history. Guests join by code or link. Anyone with the link can enter, so share it privately.

## Local setup

Use Node 22.13 or later and a running MongoDB database. Run `npm ci` in both `backend` and `frontend`.

Create `backend/.env` with these local settings.

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27017/meetup
PORT=3000
FRONTEND_URL=http://localhost:5173
```

Create `frontend/.env.local` with `VITE_BACKEND_URL=http://localhost:3000`. Run `npm start` in backend and `npm run dev` in frontend. Open http://localhost:5173.

## Google sign-in

This project includes the MeetUp public Web client ID in both services. In Google Cloud, open the corresponding OAuth client. Add the exact frontend origins including the development port and production HTTPS domain to Authorized JavaScript origins. Configure the consent screen and test users if needed.

To override the default, set `GOOGLE_CLIENT_ID` in the backend and `VITE_GOOGLE_CLIENT_ID` in the frontend to the same public client ID ending in `.apps.googleusercontent.com`. Restart both services and rebuild the deployed frontend. No client secret is needed. The button stays hidden when the frontend ID is explicitly set to an empty string. The server verifies Google ID tokens. Existing password accounts must keep using their original sign-in method.

## Verification

Run `npm test` in backend, then `npm run lint` and `npm run build` in frontend.

For the two-browser regression test, install Chrome, put mongod on PATH and run `npm install --prefix tests --no-save playwright-core` followed by `node tests/call.mjs` at the repository root. The test uses a separate local database, a simulated camera and microphone, and ports 27942, 3198 and 5198. It checks that audio and video appear in one remote tile per person before and after rejoining.

## Deployment notes

Use HTTPS for both origins and forward Socket.IO traffic including WebSocket upgrades. Set the deployed URLs before building. Run one backend instance because chat and room membership are held in memory. The last 100 messages remain available until the last participant leaves. History contains one entry per account and room. Sessions expire after seven days and signing in again replaces the previous session.

Calls currently use STUN. Some restrictive networks need a TURN relay. Test real devices and networks before public rollout. Use rate limiting at the reverse proxy and keep MongoDB credentials private.

## Room lifecycle

The landing page, authentication, home, settings, history and calls are separate HTML entry points. Vercel maps the friendly paths to those pages. Device preferences stay in the current browser.

Only the server issues room IDs. Unused invites expire after 30 minutes. Active rooms renew while people are connected. When the last connection drops, there is a two-minute reconnect window. The host can end the meeting immediately for everyone from the call or History. Ending retires the invite permanently. Start new reuses the title and issues a fresh ID. History from before host tracking is read-only. Reactions are ephemeral and scoped to the call.
