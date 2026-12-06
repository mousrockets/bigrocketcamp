import { Hono } from 'hono';
import { invalidPlaySession, type PlaySessionAnswer, playSessionAction } from '../../lib/contract';
import { endSessionMatch, startPlaySession, stopPlaySession } from '../../lib/play-session';
import { type AppEnv, sameOriginOnly } from '../auth';
import { failure, noStore } from '../respond';
import { jsonBody } from '../validate';

// The member starts or stops their own play session, and says when a match of theirs ended; the board shows it to the
// club.
export const playSessionRoutes = new Hono<AppEnv>().post(
  '/',
  sameOriginOnly,
  ...jsonBody(playSessionAction, { invalid: invalidPlaySession }),
  async (c) => {
    try {
      const { id } = c.var.member;
      const { action } = c.req.valid('json');
      if (action === 'stop') {
        await stopPlaySession(c.env.DB, id);
        return c.json({ session: null } satisfies PlaySessionAnswer, 200, noStore);
      }
      const session =
        action === 'matchEnded' ? await endSessionMatch(c.env.DB, id) : await startPlaySession(c.env.DB, id);
      return c.json({ session } satisfies PlaySessionAnswer, 200, noStore);
    } catch (error) {
      return failure(c, error, invalidPlaySession);
    }
  },
);
