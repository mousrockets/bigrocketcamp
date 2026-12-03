const titles = [
  'Deck the Halls B',
  'Jingle Bells (piano rapide)',
  'Christmas Rap',
  'Oh, Christmas Tree',
  'Dance of the Tuba Plum Fairy',
  'Up on a Housetop',
  'Angels We Have Heard on High',
  'Holiday Weasel',
  'Adeste Fideles Waltz',
  'Sugar Plum Breakdown',
  'Wish Background',
  'Deck the Halls A',
  'Jingle Bells',
  'Dance of the Sugar Plum Fairy',
  'Krampus Workshop',
  "Jesu, Joy of Man's Desiring",
  'Sugar Plum Dark Mix',
  'Dance of the Sugar Plum Fairies',
  'Adeste Fideles (Shorter)',
  'Oh, Little Town of Bethlehem',
  'It Came Upon a Midnight Clear',
  'What Child is This',
  'Oh Holy Night',
  'We Wish you a Merry Christmas',
] as const;

export function carolForDoor(door: number) {
  const title = titles[door - 1];
  return title ? { title, src: `/advent-carols/noel-${door}.mp3` } : undefined;
}
