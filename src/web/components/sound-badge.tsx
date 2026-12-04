import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { Lock } from 'lucide-react';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { formatNumber } from '../../lib/format';
import { type SoundId, soundFamilies, soundOf, sounds } from '../../lib/sounds';
import { soundCollectionsQuery } from '../queries';
import { rankRgb } from '../team/stats';
import { BadgeMotion } from './badge-motion';
import { type SoundPlayer, soundPlayer } from './sound-player';
import { Button } from './ui/button';

// The sound badges: a medal glowing in its family's rank colour, and the collection of every player. The movements
// live in styles.css.

export const badgeUrl = (id: SoundId) => `/badges/${id}.png`;

/** A won badge plays its sound at a tap, and pulses while it plays. */
export function usePlayingSound() {
  const player = useRef<SoundPlayer | null>(null);
  useEffect(() => () => player.current?.stop(), []);
  const stop = () => {
    player.current?.stop();
    setPlaying(null);
  };
  const [playing, setPlaying] = useState<SoundId | null>(null);
  const [scene, setScene] = useState<{ sound: SoundId; take: number }>();
  const play = (id: SoundId) => {
    player.current?.stop();
    setScene((last) => ({ sound: id, take: (last?.take ?? 0) + 1 }));
    setPlaying(id);
    player.current = soundPlayer(false);
    player.current.play(id, () => setPlaying((current) => (current === id ? null : current)));
  };
  return [playing, play, scene, stop] as const;
}

export function SoundMedal({
  sound,
  locked = false,
  playing = false,
  take,
  className,
}: {
  sound: SoundId;
  locked?: boolean;
  playing?: boolean;
  take?: number | undefined;
  className?: string;
}) {
  const { tier } = soundFamilies[soundOf(sound).family];
  return (
    <span
      aria-hidden="true"
      data-locked={locked || undefined}
      data-playing={playing || undefined}
      className={cn('badge-medal size-[52px]', className)}
      style={{ '--medal': rankRgb(tier) } as CSSProperties}
    >
      {/* A locked badge shows its silhouette only, under a lock. */}
      <img src={badgeUrl(sound)} alt="" width={112} height={112} loading="eager" decoding="async" />
      {!locked && take !== undefined && <BadgeMotion key={take} sound={sound} url={badgeUrl(sound)} />}
      {locked && <Lock className="absolute inset-0 m-auto size-4 text-t2 drop-shadow-[0_1px_2px_rgba(0,0,0,.8)]" />}
    </span>
  );
}

/** A player's badges, family by family; a tap on a won badge plays its sound. A complete family shines. */
export function SoundCollection({ player }: { player: string }) {
  const { data, isError, isPending, refetch } = useQuery(soundCollectionsQuery);
  const pressedAt = useRef(0);
  const held = useRef(false);
  const [playing, play, scene, stop] = usePlayingSound();
  const won = new Map(
    (data?.find((collection) => collection.player === player)?.badges ?? []).flatMap(({ sound, count }) =>
      sound ? [[sound, count] as const] : [],
    ),
  );
  return (
    <section aria-label="Badges sons" className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <span className="flex flex-col gap-1.5">
          <span className="label-caps">Badges sons</span>
          <span className="text-[14px] text-t2">
            {isError ? 'Badges indisponibles pour l’instant.' : 'Une dette remboursée, un son au hasard.'}
          </span>
        </span>
        <b className="num text-[40px] [line-height:.8]">
          {formatNumber(won.size)}
          <span className="text-[20px] text-t3">/{sounds.length}</span>
        </b>
      </div>
      <p className="text-xs text-t3">Touche un badge pour écouter. Maintiens pour l’animer.</p>
      {isPending && <p role="status">Chargement des badges…</p>}
      {isError && (
        <Button variant="outline" onClick={() => void refetch()}>
          Réessayer
        </Button>
      )}
      <ol className="m-0 flex list-none flex-col gap-1 p-0">
        {soundFamilies.map((family, familyIndex) => {
          const members = sounds.filter((sound) => sound.family === familyIndex);
          const complete = members.every((sound) => won.has(sound.id));
          return (
            <li
              key={family.name}
              data-complete={complete || undefined}
              className="badge-family"
              style={{ '--medal': rankRgb(family.tier) } as CSSProperties}
            >
              {complete && <span className="badge-family-name label-caps">{family.name} · complète</span>}
              <ul
                aria-label={complete ? `${family.name}, famille complète` : family.name}
                className="m-0 grid list-none grid-cols-5 gap-1 p-0"
              >
                {members.map(({ id, name }) => {
                  const count = won.get(id);
                  return (
                    <li key={id} className="flex min-w-0 justify-center">
                      {count ? (
                        <Button
                          variant="medal"
                          size="medal"
                          aria-label={count > 1 ? `${name}, gagné ${formatNumber(count)} fois` : name}
                          className="sound-card"
                          data-active={playing === id || undefined}
                          title="Toucher pour écouter, maintenir pour animer"
                          onPointerDown={(event) => {
                            if (event.button !== 0) return;
                            pressedAt.current = Date.now();
                            held.current = false;
                            event.currentTarget.setPointerCapture(event.pointerId);
                            play(id);
                          }}
                          onPointerUp={() => {
                            held.current = Date.now() - pressedAt.current > 350;
                            if (held.current) stop();
                          }}
                          onPointerCancel={stop}
                          onBlur={stop}
                          onClick={(event) => {
                            if (!held.current || event.detail === 0) play(id);
                          }}
                        >
                          <span className="relative">
                            <SoundMedal
                              sound={id}
                              className="size-[48px] lg:size-[60px]"
                              playing={playing === id}
                              take={scene?.sound === id ? scene.take : undefined}
                            />
                            {count > 1 && (
                              <span className="num absolute -top-1 -right-1.5 rounded-full bg-black/80 px-1.5 py-px text-[10px] text-t1 shadow-[inset_0_0_0_.5px_rgba(255,255,255,.15)]">
                                ×{formatNumber(count)}
                              </span>
                            )}
                          </span>
                          <span className="line-clamp-2 text-center text-[10.5px] leading-tight">{name}</span>
                        </Button>
                      ) : (
                        <span
                          role="img"
                          aria-label="Badge à débloquer"
                          className="flex flex-col items-center gap-1.5 py-1.5"
                        >
                          <SoundMedal sound={id} locked />
                          <span aria-hidden="true" className="text-[10.5px] text-t3 leading-tight">
                            ???
                          </span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
