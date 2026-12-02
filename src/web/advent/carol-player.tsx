import { useEffect, useRef, useState } from 'react';
import { carolForDoor } from './carols';

export function useCarolPlayback(door: number) {
  const carol = carolForDoor(door);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  function stop() {
    const audio = audioRef.current;
    audioRef.current = null;
    audio?.pause();
    setPlaying(false);
  }

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      audioRef.current = null;
      audio?.pause();
    };
  }, []);

  async function toggle() {
    if (audioRef.current) {
      stop();
      return;
    }

    if (!carol) return;
    const audio = new Audio(carol.src);
    audioRef.current = audio;
    setFailed(false);
    setPlaying(true);
    audio.onended = () => {
      if (audioRef.current === audio) stop();
    };

    function reportFailure() {
      if (audioRef.current !== audio) return;
      stop();
      setFailed(true);
    }
    audio.onerror = reportFailure;

    try {
      await audio.play();
    } catch {
      reportFailure();
    }
  }

  return { playing, failed, toggle };
}
