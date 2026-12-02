import { createRootRoute, createRoute, createRouter, type RouterHistory, redirect } from '@tanstack/react-router';
import { z } from '../lib/validation';
import { App, NotFound } from './app';
import { ChallengesPage } from './challenges/challenges-page';
import { rulesLanguages } from './matches/golden-rules';
import { GoldenRulesPage } from './matches/golden-rules-page';
import { MatchesPage } from './matches/matches-page';
import { AccountSettings } from './settings/account';
import { AdventImport } from './settings/advent-import';
import { ClubSettings } from './settings/club-info';
import { CollectorSettings } from './settings/collector';
import { IdentitiesSettings } from './settings/identities';
import { MembersSettings } from './settings/members';
import { NotificationSettings } from './settings/notifications';
import { SettingsHome } from './settings/settings-home';
import { AppShell } from './shell/app-shell';
import { prosSlugs } from './team/comparison';
import { StatsPage } from './team/stats-page';
import { TeamPage } from './team/team-page';

// The app's pages. The root (app.tsx) stands in front of all of them, the unknown addresses included:
// signing in first, then the club, then a new member's first visit. The tabs share the app shell.

const rootRoute = createRootRoute({ component: App, notFoundComponent: NotFound });

const monthParameter = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .optional()
  .catch(undefined);

// `?declarer=true` opens the declaration sheet over whatever tab is open, `?ranks=true` the ranks' ladder,
// `?regles=true` the club's rules, `?recap=2026-10` the story of a month gone by.
const sheetParameter = z.boolean().optional().catch(undefined);
const shellRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: '_shell',
  component: AppShell,
  validateSearch: z.object({
    declarer: sheetParameter,
    ranks: sheetParameter,
    regles: sheetParameter,
    avent: sheetParameter,
    archiveAvent: sheetParameter,
    caseAvent: z.number().int().min(1).max(24).optional().catch(undefined),
    recap: monthParameter,
  }),
});
// `?fiche=2` opens the sheet of the roster's third player over the team.
const teamRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: '/',
  component: TeamPage,
  validateSearch: z.object({ fiche: z.number().int().min(0).optional().catch(undefined) }),
});
// A past period has its own address: `?semaine=2026-11-02` (its Monday) and `?mois=2026-10` in Défis,
// `?jour=2026-11-07` in Matchs. Without one, or with one that cannot be read, the tab shows the current period.
// `?podium=all-time` turns the week's podium into the one since the first exercise; `?saison=23` shows a past season's
// challenge.
const dayParameter = z.iso.date().optional().catch(undefined);
const challengesRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: '/defis',
  component: ChallengesPage,
  validateSearch: z.object({
    semaine: dayParameter,
    mois: monthParameter,
    podium: z.literal('all-time').optional().catch(undefined),
    saison: z.number().int().positive().optional().catch(undefined),
  }),
});
// `?tournoi=<match>` opens, over Matchs, the sheet that declares a tournament won on its last match.
const matchesRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: '/matchs',
  component: MatchesPage,
  validateSearch: z.object({
    jour: dayParameter,
    tournoi: z.string().min(1).max(128).optional().catch(undefined),
  }),
});
// Squishy's Golden Rules, opened from Matchs; `?langue=en` shows them in English.
const goldenRulesRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: '/matchs/golden-rules',
  component: GoldenRulesPage,
  validateSearch: z.object({ langue: z.enum(rulesLanguages).optional().catch(undefined) }),
});
// Every player's stats side by side, opened from L'équipe. Its filters stay in the address, each a list of choices
// apart from commas: `?saison=24,23&mode=2v2,tournoi-2v2&compte=solo`, `tout` for all of them, `aucun` for none.
const statsFilter = z
  .union([z.number().int().positive().transform(String), z.string().regex(/^[a-z0-9-]+(,[a-z0-9-]+)*$/)])
  .optional()
  .catch(undefined);
const statsRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: '/stats',
  component: StatsPage,
  validateSearch: z.object({
    saison: statsFilter,
    mode: statsFilter,
    compte: statsFilter,
    // A key figure against the pros, in a sheet over the page: `?pros=tirs`.
    pros: z.enum(prosSlugs).optional().catch(undefined),
  }),
});
const settingsRoute = createRoute({ getParentRoute: () => shellRoute, path: '/reglages', component: SettingsHome });
// Réglages opens its screens like iOS Settings, each with the way back to it.
const settingsScreens = (
  [
    ['/reglages/compte', AccountSettings],
    ['/reglages/avent', AdventImport],
    ['/reglages/collecteur', CollectorSettings],
    ['/reglages/identites', IdentitiesSettings],
    ['/reglages/club', ClubSettings],
    ['/reglages/membres', MembersSettings],
    ['/reglages/notifications', NotificationSettings],
  ] as const
).map(([path, component]) => createRoute({ getParentRoute: () => shellRoute, path, component }));

// The former pages' addresses, kept by installed apps and bookmarks, lead to their place in Réglages.
const connectionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/connexions',
  beforeLoad: () => {
    throw redirect({ to: '/reglages/identites', replace: true });
  },
});
const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/profil',
  beforeLoad: () => {
    throw redirect({ to: '/reglages/compte', replace: true });
  },
});

export const routeTree = rootRoute.addChildren([
  shellRoute.addChildren([
    teamRoute,
    challengesRoute,
    matchesRoute,
    goldenRulesRoute,
    statsRoute,
    settingsRoute,
    ...settingsScreens,
  ]),
  connectionsRoute,
  profileRoute,
]);

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    ...(history && { history }),
    // An unknown address shows the root's 404, wherever it starts ("/profil/x" included).
    notFoundMode: 'root',
    // Moving between tabs and back puts the page where it was, as the browser did.
    scrollRestoration: true,
  });
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
