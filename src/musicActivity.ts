import { createContext, useContext, useLayoutEffect, useMemo } from "react";

/** A mounted practice board can silence the soundtrack until its exercise ends. */
export const MusicActivity = createContext<(key: symbol, active: boolean) => void>(() => {});

export function useMusicPause(active: boolean) {
  const change = useContext(MusicActivity);
  const key = useMemo(() => Symbol("music pause"), []);
  useLayoutEffect(() => {
    if (!active) return;
    change(key, true);
    return () => change(key, false);
  }, [active, change, key]);
}
