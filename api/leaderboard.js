import { handler } from '../src/server/vercel.js';

export default { fetch: handler('leaderboard') };
