import type { CSSProperties } from 'react';
import type { SoundId } from '../../lib/sounds';

// Coordinates are percentages of the supplied artwork. Each ellipse isolates one moving subject.
type Actor = readonly [
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  travelX: number,
  travelY: number,
  turn: number,
];
const actors = {
  'engine-rev': [[61, 53, 34, 18, -42, 5, -8]],
  turbo: [[50, 26, 14, 14, 0, 34, 0]],
  'tire-screech': [[58, 51, 34, 22, -31, -8, -24]],
  'clown-horn': [
    [27, 57, 23, 16, -17, 0, -5],
    [76, 57, 22, 16, 18, 0, 5],
  ],
  crash: [
    [68, 40, 21, 14, 23, -21, 21],
    [31, 64, 23, 15, -20, 15, -15],
  ],
  kick: [[64, 48, 20, 21, -47, 12, -115]],
  crossbar: [[65, 51, 12, 12, -24, 28, 72]],
  bounce: [
    [45, 53, 27, 19, -25, 27, -21],
    [57, 28, 14, 14, 12, -15, 60],
  ],
  boing: [[50, 50, 18, 19, 0, 0, -150]],
  glass: [[24, 50, 14, 15, 38, 8, 95]],
  'air-horn': [[50, 28, 12, 13, 0, 34, -35]],
  whistle: [[50, 52, 28, 31, 0, 0, -33]],
  buzzer: [[65, 57, 14, 15, -48, 9, -85]],
  countdown: [[50, 60, 17, 17, 0, -18, 65]],
  fireworks: [[50, 41, 31, 23, 0, 14, 8]],
  'crowd-cheer': [
    [44, 57, 24, 14, -18, 20, -18],
    [75, 41, 10, 10, 9, -15, 45],
  ],
  applause: [[50, 53, 32, 22, 0, -9, -14]],
  laughter: [[50, 53, 31, 20, -5, -15, 142]],
  wow: [[50, 52, 19, 24, 0, 12, 16]],
  rimshot: [[76, 31, 10, 10, -40, -6, -80]],
  boo: [[55, 32, 17, 18, -12, 2, -22]],
  donkey: [[66, 62, 12, 13, 16, -12, 63]],
  chicken: [
    [47, 48, 23, 30, -17, 5, -12],
    [77, 66, 10, 11, 10, -12, 42],
  ],
  'sad-trombone': [[50, 52, 29, 29, -3, 0, -8]],
  duck: [[52, 61, 20, 21, 0, 7, -23]],
  'boxing-bell': [
    [39, 56, 23, 20, -22, 11, -24],
    [65, 42, 15, 16, 13, -10, 55],
  ],
  'slide-whistle': [[50, 58, 24, 16, -29, -2, -21]],
  siren: [[58, 45, 15, 16, -33, 29, -60]],
  thunder: [[53, 32, 16, 17, 0, -24, 42]],
  'cork-pop': [[56, 32, 14, 14, -13, -25, -53]],
  'cash-register': [[50, 57, 31, 18, -24, 2, -5]],
  'drum-roll': [[50, 36, 27, 13, 0, 15, -15]],
  cymbal: [[54, 36, 22, 20, 0, 20, 24]],
  bugle: [[48, 50, 32, 20, -14, 15, -30]],
  gong: [[60, 40, 19, 11, -37, 34, -6]],
  explosion: [[64, 31, 11, 14, 18, -19, 130]],
  'rocket-launch': [
    [51, 34, 20, 12, -16, -8, -120],
    [51, 62, 17, 17, 3, 18, 60],
  ],
  goat: [[54, 26, 14, 10, 0, -19, 14]],
  rooster: [[58, 40, 23, 12, -36, 27, -15]],
  'victory-shout': [[50, 47, 25, 31, 0, 13, -16]],
} satisfies Record<SoundId, Actor[]>;

const traces = {
  'engine-rev': 'M9 68Q27 60 39 55 M37 74C75 108 83 -3 45 17',
  turbo: 'M23 70Q52 80 78 68 M50 65V32',
  'tire-screech': 'M13 63Q90 70 36 83',
  'clown-horn': 'M10 64L47 62l5 -10 2 9 9 -6 M90 65L56 62',
  crash: 'M12 78Q40 66 56 43l7 -9 M86 30L67 40',
  kick: 'M7 74L55 53 M9 61L53 48',
  crossbar: 'M13 45L65 37l6 -8 -2 9 8 -3',
  bounce: 'M12 80Q45 68 55 36Q64 17 79 16',
  boing: 'M26 56A25 25 0 1 1 70 62',
  glass: 'M68 48l9 -12 -2 -14 M68 48l12 5 6 14 M68 48l-6 14',
  'air-horn': 'M48 65Q32 24 18 41 M49 65Q51 13 50 22 M51 65Q78 24 80 41',
  whistle: 'M49 60L49 33 M49 60L70 49',
  buzzer: 'M12 65L73 53Q84 52 89 60',
  countdown: 'M25 25h7 M46 21h7 M68 25h7',
  fireworks: 'M50 55Q26 20 15 29 M50 55Q68 13 81 25 M50 55V17',
  'crowd-cheer': 'M19 76Q42 66 70 46L79 24',
  applause: 'M39 39l-4 -8 M50 35v-8 M61 38l5 -8',
  laughter: 'M34 34Q68 15 68 32T42 37',
  wow: 'M28 33l-6 -7 M48 28V17 M69 32l7 -7',
  rimshot: 'M17 61Q37 21 76 29',
  boo: 'M56 23q7 -7 15 0t13 0',
  donkey: 'M79 69L62 61Q50 56 43 63',
  chicken: 'M10 74q8 -9 14 0t14 0 M66 75l19 -5',
  'sad-trombone': 'M48 20l7 20 -10 10 11 15 -7 15',
  duck: 'M20 28q10 -7 19 0 M63 35l13 -12 M68 41l13 -11',
  'boxing-bell': 'M12 68L48 53l7 -11 1 8 8 -4',
  'slide-whistle': 'M12 66Q54 72 79 54 M15 72Q49 77 68 66',
  siren: 'M12 78Q38 58 62 42 M54 39a9 9 0 1 1 13 12',
  thunder: 'M51 47l-8 12 8 6 -7 15 M47 59l-14 4 -7 9',
  'cork-pop': 'M26 19Q52 4 57 42v23',
  'cash-register': 'M16 63L41 58 M68 33l4 -5 4 5 -4 5z',
  'drum-roll': 'M27 53L19 38 M49 48V23 M63 51l13 -18',
  cymbal: 'M40 56Q69 44 54 36T60 16',
  bugle: 'M29 62L69 36 M58 64l4 -5 4 5 -4 5z',
  gong: 'M11 78Q34 63 74 29 M21 79L68 39',
  explosion: 'M45 53L21 37 M47 60L24 76 M57 52L76 25 M60 60l20 8',
  'rocket-launch': 'M23 21Q47 47 59 28 M50 70Q59 75 72 73',
  goat: 'M35 24l5 -8 5 5 6 -8 6 8 6 -4 -2 10',
  rooster: 'M14 78Q38 63 63 41 M15 69l36 -26',
  'victory-shout': 'M22 59Q49 78 78 55 M28 42Q50 13 74 39',
} satisfies Record<SoundId, string>;

export function BadgeMotion({ sound, url }: { sound: SoundId; url: string }) {
  return (
    <span
      aria-hidden="true"
      className="badge-motion motion-reduce:hidden"
      style={{ '--art': `url("${url}")` } as CSSProperties}
    >
      {actors[sound].map(([x, y, rx, ry, dx, dy, turn]) => (
        <i
          key={x}
          style={
            {
              maskImage: `radial-gradient(ellipse ${rx}% ${ry}% at ${x}% ${y}%, black 78%, transparent)`,
              transformOrigin: `${x}% ${y}%`,
              '--travel-x': `${dx}%`,
              '--travel-y': `${dy}%`,
              '--turn': `${turn}deg`,
            } as CSSProperties
          }
        />
      ))}
      <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <path
          d={traces[sound]}
          pathLength="1"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
