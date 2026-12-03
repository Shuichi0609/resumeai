// Vercel serverless entry point. vercel.json rewrites every /api/* request here, and the
// original URL (e.g. /api/chat) is kept, so the same Express routes used on Render work unchanged.
// The React build in client/dist is served by Vercel's CDN, not by this function.
import { createApp } from '../server/src/app.js';

const app = createApp({ serveClient: false });

export default app;
