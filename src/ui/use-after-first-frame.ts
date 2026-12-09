// True once the component's first frame has been presented on screen: the effect runs
// after commit, the first animation frame fires just before that frame is drawn, and
// the second fires after it. An entrance gated on this starts from what the user
// actually saw first (React Native 0.88 has no InteractionManager to wait on).
import { useEffect, useState } from 'react';

export function useAfterFirstFrame(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let second: number | undefined;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      cancelAnimationFrame(first);
      if (second !== undefined) cancelAnimationFrame(second);
    };
  }, []);
  return ready;
}
