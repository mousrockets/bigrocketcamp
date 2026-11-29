import { useEffect, useRef, useState } from 'react';
import { Button } from '../components/ui/button';
import { carolForDoor, renderCarol } from './carols';

export function CarolPlayer({ door }: { door: number }) {
  return carolForDoor(door) ? <CarolPlayback key={door} door={door} /> : null;
}

function CarolPlayback({ door }: { door: number }) {
  const contextRef = useRef<AudioContext | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(
    () => () => {
      const context = contextRef.current;
      contextRef.current = null;
      if (context) void context.close().catch(() => {});
    },
    [],
  );

  async function toggle() {
    const current = contextRef.current;
    if (current) {
      contextRef.current = null;
      setPlaying(false);
      await current.close().catch(() => {});
      return;
    }

    setFailed(false);
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      contextRef.current = context;
      setPlaying(true);
      await context.resume();
      if (contextRef.current !== context) return;
      const source = context.createBufferSource();
      source.buffer = renderCarol(door, context) ?? null;
      source.connect(context.destination);
      source.onended = () => {
        if (contextRef.current === context) void toggle();
      };
      source.start();
    } catch {
      if (context && contextRef.current !== context) return;
      contextRef.current = null;
      if (context) void context.close().catch(() => {});
      setPlaying(false);
      setFailed(true);
    }
  }

  return (
    <div>
      <Button type="button" variant="outline" onClick={() => void toggle()}>
        {playing ? 'Arrêter la musique' : `Écouter · ${carolForDoor(door)?.title}`}
      </Button>
      {failed && <p role="status">Le son est indisponible. Réessaie.</p>}
    </div>
  );
}
