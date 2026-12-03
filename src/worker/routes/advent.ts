import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { adventPosterDoor, adventSeason, canOpenAdventDoor, maxAdventPosterBytes } from '../../lib/advent-calendar';
import { isAdventPoster, readAdventPoster, saveAdventPoster } from '../../lib/advent-posters';
import { readAdventProgress, saveAdventProgress } from '../../lib/advent-progress';
import {
  type AdventPosterSaved,
  type AdventProgress,
  adventPosterName,
  adventProgress,
} from '../../lib/contract/advent';
import { type AppEnv, requireAdmin, sameOriginOnly } from '../auth';
import { noStore } from '../respond';

import { jsonBody } from '../validate';

const posterHeaders = { ...noStore, 'Content-Type': 'image/png', 'X-Content-Type-Options': 'nosniff' };
const releasePosters = 'https://github.com/mousrockets/bigrocketcamp/releases/download/advent-posters-2026';

export const adventRoutes = new Hono<AppEnv>()
  .get('/progress', async (c) =>
    c.json((await readAdventProgress(c.env.DB, c.var.member.id)) satisfies AdventProgress, 200, noStore),
  )
  .put(
    '/progress',
    sameOriginOnly,
    ...jsonBody(adventProgress, { invalid: 'Progression du calendrier invalide.' }),
    async (c) => {
      const season = adventSeason();
      const { availableThrough } = season;
      const { opened, dismissed } = c.req.valid('json');
      if ([...opened, ...dismissed].some((door) => door > availableThrough)) {
        return c.json({ error: 'Cette case n’est pas encore disponible.' }, 400, noStore);
      }
      return c.json(
        (await saveAdventProgress(c.env.DB, c.var.member.id, { opened, dismissed })) satisfies AdventProgress,
        200,
        noStore,
      );
    },
  )
  .put(
    '/posters/import/:name',
    requireAdmin,
    sameOriginOnly,
    bodyLimit({
      maxSize: maxAdventPosterBytes,
      onError: (c) => c.json({ error: 'Cette affiche dépasse 5 Mo.' }, 413, noStore),
    }),
    async (c) => {
      const name = adventPosterName.safeParse(c.req.param());
      const door = name.success ? adventPosterDoor(name.data.name) : null;
      if (door === null) return c.json({ error: 'Nomme le fichier jour_01.png à jour_24.png.' }, 400, noStore);
      const png = new Uint8Array(await c.req.arrayBuffer());
      if (!isAdventPoster(png)) return c.json({ error: 'Choisis un PNG de 1 365 × 2 048 px valide.' }, 415, noStore);
      await saveAdventPoster(c.env.DB, door, png);
      return c.json({ door } satisfies AdventPosterSaved, 200, noStore);
    },
  )
  .get('/posters/:door', async (c) => {
    const door = Number(c.req.param('door'));
    const now = Date.now();
    const available =
      canOpenAdventDoor(door, now) ||
      (adventSeason(now).archived && (await readAdventProgress(c.env.DB, c.var.member.id)).opened.includes(door));
    if (!available) return c.body(null, 404, noStore);
    const image = await readAdventPoster(c.env.DB, door);
    if (image) return new Response(image, { headers: posterHeaders });

    // Keep the calendar's date and membership checks in front of the public release assets.
    const file = `jour_${String(door).padStart(2, '0')}.webp`;
    const source = await fetch(`${releasePosters}/${file}`, { signal: AbortSignal.timeout(8_000) }).catch(() => null);
    if (!source?.ok || !source.body) return c.body(null, source?.status === 404 ? 404 : 503, noStore);
    return new Response(source.body, { headers: { ...posterHeaders, 'Content-Type': 'image/webp' } });
  });
