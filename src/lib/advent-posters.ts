/// <reference lib="esnext.typedarrays" />

import { and, asc, eq } from 'drizzle-orm';
import type { Database } from './db';
import { orm, statementOf } from './orm';
import { adventPosterChunks } from './schema';

export async function hasAdventPoster(db: Database, door: number): Promise<boolean> {
  const [poster] = await orm(db)
    .select({ door: adventPosterChunks.door })
    .from(adventPosterChunks)
    .where(and(eq(adventPosterChunks.door, door), eq(adventPosterChunks.part, 0)));
  return Boolean(poster);
}

export async function readAdventPoster(db: Database, door: number): Promise<Blob | null> {
  const chunks = await orm(db)
    .select({ png: adventPosterChunks.png })
    .from(adventPosterChunks)
    .where(eq(adventPosterChunks.door, door))
    .orderBy(asc(adventPosterChunks.part));
  if (!chunks.length) return null;
  return new Blob(
    chunks.map(({ png }) => Uint8Array.fromBase64(png)),
    {
      type: 'image/png',
    },
  );
}

export function isAdventPoster(bytes: Uint8Array): boolean {
  if (bytes.length < 45) return false;
  const png = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (png.getUint32(0) !== 0x89504e47 || png.getUint32(4) !== 0x0d0a1a0a) return false;
  if (png.getUint32(8) !== 13 || png.getUint32(12) !== 0x49484452) return false;
  if (png.getUint32(16) !== 1365 || png.getUint32(20) !== 2048) return false;
  let hasImage = false;
  for (let offset = 33; offset + 12 <= bytes.length; ) {
    const length = png.getUint32(offset);
    const type = png.getUint32(offset + 4);
    offset += length + 12;
    if (type === 0x49444154 && length > 0) hasImage = true;
    if (type === 0x49454e44) return hasImage && length === 0 && offset === bytes.length;
  }
  return false;
}

export async function saveAdventPoster(db: Database, door: number, bytes: Uint8Array) {
  const query = orm(db);
  const chunkSize = 384_000;
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const png = bytes.subarray(offset, offset + chunkSize).toBase64();
    chunks.push({ door, part: chunks.length, png });
  }
  await db.batch([
    statementOf(db, query.delete(adventPosterChunks).where(eq(adventPosterChunks.door, door))),
    statementOf(db, query.insert(adventPosterChunks).values(chunks)),
  ]);
}
