const titles = [
  'Jingle Bells',
  'Douce nuit',
  'Deck the Halls',
  'Joy to the World',
  'God Rest You Merry Gentlemen',
  'Angels We Have Heard on High',
  'What Child is This',
  'Lo, How a Rose Ere Blooming',
  'Sussex Carol',
  'O Come O Come Emmanuel',
  'Child in the Manger',
  'Hark the Herald Angels Sing',
  'In Dulci Jubilo',
  'In The Bleak Midwinter',
  'It Came Upon the Midnight Clear',
  'Ding Dong Merrily on High',
  'Adeste Fideles',
  'Gaudete',
  'Go Tell it on the Mountain',
  'We Three Kings',
  'Away in a Manger',
  'Noche de Paz',
  'Silent Night (chœur)',
  'Minuit, chrétiens',
] as const;

export function carolForDoor(door: number) {
  const title = titles[door - 1];
  return title ? { title, src: `/advent-carols/${door}.mp3` } : undefined;
}
