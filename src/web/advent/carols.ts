type Note = readonly [pitch: number, beats: number];

const carols: readonly { title: string; notes: readonly Note[] }[] = [
  {
    title: 'Jingle Bells',
    notes: [
      [64, 1],
      [64, 1],
      [64, 2],
      [64, 1],
      [64, 1],
      [64, 2],
      [64, 1],
      [67, 1],
      [60, 1],
      [62, 1],
      [64, 3],
    ],
  },
  {
    title: 'Douce nuit',
    notes: [
      [67, 1.5],
      [69, 0.5],
      [67, 1],
      [64, 3],
      [67, 1.5],
      [69, 0.5],
      [67, 1],
      [64, 3],
    ],
  },
  {
    title: 'Mon beau sapin',
    notes: [
      [55, 1],
      [60, 1.5],
      [60, 0.5],
      [60, 1],
      [62, 1],
      [64, 1.5],
      [64, 0.5],
      [64, 2],
      [62, 1],
      [64, 1],
      [65, 1],
      [59, 2],
      [62, 1],
      [60, 2],
    ],
  },
  {
    title: 'Deck the Halls',
    notes: [
      [67, 1.5],
      [65, 0.5],
      [64, 1],
      [62, 1],
      [60, 1],
      [62, 1],
      [64, 1],
      [60, 1],
      [62, 0.5],
      [64, 0.5],
      [65, 0.5],
      [62, 0.5],
      [64, 1.5],
      [62, 0.5],
      [60, 2],
    ],
  },
  {
    title: 'Joy to the World',
    notes: [
      [72, 1.5],
      [71, 0.5],
      [69, 1],
      [67, 1.5],
      [65, 0.5],
      [64, 1.5],
      [62, 0.5],
      [60, 2],
    ],
  },
  {
    title: 'God Rest Ye Merry, Gentlemen',
    notes: [
      [57, 1],
      [57, 1],
      [64, 1],
      [64, 1],
      [62, 1],
      [60, 1],
      [59, 1],
      [57, 1],
      [55, 1],
      [57, 1],
      [59, 1],
      [60, 1],
      [62, 1],
      [64, 2],
    ],
  },
  {
    title: 'The First Nowell',
    notes: [
      [64, 0.5],
      [62, 0.5],
      [60, 1.5],
      [62, 0.5],
      [64, 0.5],
      [65, 0.5],
      [67, 2],
      [69, 0.5],
      [71, 0.5],
      [72, 2],
    ],
  },
  {
    title: 'Good King Wenceslas',
    notes: [
      [67, 1],
      [67, 1],
      [67, 1],
      [69, 1],
      [67, 1],
      [67, 1],
      [62, 2],
      [64, 1],
      [62, 1],
      [64, 1],
      [66, 1],
      [67, 2],
      [67, 2],
    ],
  },
];

const arrangements = [
  { secondsPerBeat: 0.34, transpose: 0, overtone: 2 },
  { secondsPerBeat: 0.39, transpose: 5, overtone: 3 },
  { secondsPerBeat: 0.44, transpose: -2, overtone: 2.75 },
];

export function carolForDoor(door: number) {
  if (!Number.isInteger(door) || door < 1 || door > carols.length * arrangements.length) return;
  const index = door - 1;
  const carol = carols[index % carols.length];
  const arrangement = arrangements[Math.floor(index / carols.length)];
  if (carol && arrangement) return { ...carol, ...arrangement };
}

export function renderCarol(
  door: number,
  context: Pick<BaseAudioContext, 'sampleRate' | 'createBuffer'>,
): AudioBuffer | undefined {
  const carol = carolForDoor(door);
  if (!carol) return;

  const { sampleRate } = context;
  const length = carol.notes.reduce(
    (samples, [, beats]) => samples + Math.round(beats * carol.secondsPerBeat * sampleRate),
    0,
  );
  const buffer = context.createBuffer(1, length, sampleRate);
  const samples = buffer.getChannelData(0);
  let offset = 0;
  for (const [pitch, beats] of carol.notes) {
    const duration = Math.round(beats * carol.secondsPerBeat * sampleRate);
    const frequency = 440 * 2 ** ((pitch + carol.transpose - 69) / 12);
    for (let i = 0; i < duration; i++) {
      const time = i / sampleRate;
      const phase = 2 * Math.PI * frequency * time;
      const envelope = Math.min(1, time / 0.008, (duration - i) / (sampleRate * 0.04));
      samples[offset + i] =
        envelope *
        (0.24 * Math.sin(phase) * Math.exp(-6 * time) + 0.1 * Math.sin(phase * carol.overtone) * Math.exp(-16 * time));
    }
    offset += duration;
  }
  return buffer;
}
