import {
  type AdventProgress,
  adventPosterSaved,
  adventProgress,
  type ClubNameInput,
  type ComparedProInput,
  done,
  type Invitation,
  type MemberChange,
  type MemberToRemove,
  type PlaySession,
  type ProfileInput,
  pairingCodeCreated,
  playSessionAnswer,
  type ReminderDevice,
  type ReminderInput,
  type RuleChange,
  reminderDevice,
  type SoundDrawn,
  signInCodeShown,
  soundDrawn,
} from '../lib/contract';
import type { ExerciseType } from '../lib/domain';
import { api, dataOf, errorOf, guestApi, sent } from './api';

// Every write to the API, run by the pages as TanStack Query mutations. None is retried by the cache:
// a write is sent once per action of the member, and the pages decide what a failure means.

/** The settings page's writes, by method and path, each sent through its typed route. */
const jsonWrites = {
  'PUT /api/club': (json: ClubNameInput) => api.club.$put({ json }),
  'PUT /api/club/rules': (json: RuleChange) => api.club.rules.$put({ json }),
  'POST /api/members': (json: Invitation) => api.members.$post({ json }),
  'PATCH /api/members': (json: MemberChange) => api.members.$patch({ json }),
  'DELETE /api/members': (json: MemberToRemove) => api.members.$delete({ json }),
};
type JsonWrites = typeof jsonWrites;

export type JsonWrite = {
  [Route in keyof JsonWrites]: Route extends `${infer Method} ${infer Path}`
    ? {
        path: Path;
        method: Method;
        body: Parameters<JsonWrites[Route]>[0];
        /** What the member reads when the API refuses without saying why. */
        fallback: string;
      }
    : never;
}[keyof JsonWrites];

/** Sends a JSON body; a refusal becomes the API's own message, or `fallback`. */
export async function sendJson({ path, method, body, fallback }: JsonWrite): Promise<void> {
  // JsonWrite pairs each route with its own body; once destructured, the compiler no longer sees the pairing.
  const route = `${method} ${path}` as keyof JsonWrites;
  const write = jsonWrites[route] as (body: JsonWrite['body']) => ReturnType<JsonWrites[typeof route]>;
  await sent(write(body), fallback);
}

export const saveProfile = (profile: ProfileInput) =>
  sent(api.profile.$put({ json: profile }), 'Enregistrement impossible.');

/** Declares that a match won the club a tournament, or takes it back. */
export const changeTournamentWin = ({ matchGuid, won }: { matchGuid: string; won: boolean }) =>
  won
    ? sent(api['tournament-wins'].$post({ json: { matchGuid } }), 'Tournoi impossible à déclarer.')
    : sent(api['tournament-wins'].$delete({ json: { matchGuid } }), 'Tournoi impossible à annuler.');

/** Whom the member measures against on Stats, on every device. */
export const saveComparedPro = (json: ComparedProInput) =>
  sent(api.profile.pro.$put({ json }), 'Choix du pro impossible à enregistrer.');

export const deleteAccount = (): Promise<void> => sent(api.profile.$delete(), 'Suppression impossible.');

export interface IdentityChange {
  slot: string;
  playerId: string;
  action: 'confirm' | 'remove';
}

export async function changeIdentity(change: IdentityChange): Promise<void> {
  await dataOf(api.identities.$post({ json: change }), done, 'Confirmation impossible.');
}

/** A one-time code that pairs a Windows collector. */
export async function createPairingCode(): Promise<{ code: string; expires: string }> {
  return dataOf(api.collectors.$post(), pairingCodeCreated, 'Code impossible à créer.');
}

export async function revokeCollector(id: string): Promise<void> {
  const response = await api.collectors.$delete({ json: { id } });
  // Already revoked elsewhere: the list read afterwards says so.
  if (!response.ok && response.status !== 404) throw Error(await errorOf(response, 'Révocation impossible.'));
}

export const uploadClubLogo = (image: Blob): Promise<void> =>
  // The typed client sends JSON or forms only: the image goes as the request's own body.
  sent(
    api.club.logo.$put(undefined, { headers: { 'Content-Type': image.type }, init: { body: image } }),
    'Envoi du logo impossible.',
  );

export const removeClubLogo = (): Promise<void> => sent(api.club.logo.$delete(), 'Retrait du logo impossible.');

export const uploadAdventPoster = (file: File) =>
  dataOf(
    api.advent.posters.import[':name'].$put(
      { param: { name: file.name } },
      { headers: { 'Content-Type': 'image/png' }, init: { body: file } },
    ),
    adventPosterSaved,
    'Import impossible. Réessaie.',
  );

/** An exercise as declared: its id is chosen by the page, so that resending it never counts twice. */
export interface Declaration {
  id: string;
  player: string;
  type: ExerciseType;
  count: number;
  day: string;
}

export async function declareExercise(exercise: Declaration): Promise<void> {
  await dataOf(api.exercise.$post({ json: exercise }), done, 'Impossible d’enregistrer cet exercice.');
}

export async function undoExercise(id: string): Promise<void> {
  await dataOf(api.exercise.$delete({ json: { id } }), done, 'Impossible d’annuler cette série.');
}

/** The sound a series that cleared the member's debt wins; asking again for the same series answers the same. */
export const drawSoundBadge = (exerciseId: string): Promise<SoundDrawn> =>
  dataOf(api.sounds.$post({ json: { exerciseId } }), soundDrawn, 'Tirage impossible.');

/** Subscribes this device to the daily reminder, or changes its hour. */
export const saveReminder = (json: ReminderInput): Promise<ReminderDevice> =>
  dataOf(api.reminders.$put({ json }), reminderDevice, 'Impossible d’activer le rappel.');

/** Turns the daily reminder off on one of the member's devices: the server forgets its subscription. */
export async function stopReminder(id: string): Promise<void> {
  await dataOf(api.reminders.$delete({ json: { id } }), done, 'Impossible de couper le rappel.');
}

/** Sends today's reminder to this device now. */
export async function testReminder(id: string): Promise<void> {
  await dataOf(api.reminders.test.$post({ json: { id } }), done, 'Envoi impossible.');
}

/** Marks a drink as offered, or takes that back. */
export async function settleDrink(body: { action: 'settle' | 'undo'; id: string }): Promise<void> {
  const result = await dataOf(api.monthly.$post({ json: body }), done, 'Action impossible.');
  if (!result.ok) throw Error('Action impossible.');
}

const sessionFailures = {
  start: 'Impossible de lancer la session.',
  stop: 'Impossible d’arrêter la session.',
  matchEnded: 'Impossible de signaler la fin du match.',
} as const;

/**
 * Starts or stops the member's play session, or says a match of theirs ended; answers the session under way, or null
 * once stopped.
 */
export async function playSessionAction(action: keyof typeof sessionFailures): Promise<PlaySession | null> {
  const fallback = sessionFailures[action];
  return (await dataOf(api['play-session'].$post({ json: { action } }), playSessionAnswer, fallback)).session;
}

// Signing in happens before any session: these calls do not watch for a lost session.

/** Asks for a code; on a developer's computer, with no mail service, answers it to show on the page. */
export async function requestSignInCode(email: string): Promise<string | null> {
  const response = await guestApi.auth.code.$post({ json: { email } });
  if (!response.ok) throw new Error(await errorOf(response, 'Impossible d’envoyer le code. Réessaie dans un instant.'));
  if (response.status === 204) return null;
  return signInCodeShown.safeParse(await response.json()).data?.devCode ?? null;
}

export const verifySignInCode = ({ email, code }: { email: string; code: string }) =>
  sent(guestApi.auth.verify.$post({ json: { email, code } }), 'Code incorrect ou expiré.');

export const saveAdventProgress = (json: AdventProgress) =>
  dataOf(api.advent.progress.$put({ json }), adventProgress, 'Progression du calendrier indisponible.');
