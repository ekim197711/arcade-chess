import { useEffect, useState } from "react";
import { readHomeOnce } from "./homeDataCache";
import type { PlayerIdentity } from "./playerIdentityRules";
import { supabase } from "./supabase";

type Loaded = { userId: string; identity: PlayerIdentity | null; rating: number | null; failed: boolean };

export function usePlayerIdentity(userId?: string, refreshToken = 0) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useEffect(() => {
    const client = supabase;
    if (!client || !userId) return;
    let current = true;
    const owner = userId;
    const load = async () => {
      try {
        const { data, error } = await readHomeOnce(owner, "rating", () => client
          .from("online_players").select("alias,nationality,avatar,rating").eq("user_id", owner).maybeSingle());
        if (error) throw error;
        if (current) setLoaded({ userId: owner, identity: data?.alias && data.nationality
          ? { alias: data.alias, nationality: data.nationality, avatar: data.avatar } : null, rating: data?.rating ?? 1200, failed: false });
      } catch {
        if (current) setLoaded(previous => previous?.userId === owner ? { ...previous, failed: true }
          : { userId: owner, identity: null, rating: null, failed: true });
      }
    };
    void load();
    return () => { current = false; };
  }, [userId, refreshToken]);

  const profile = loaded?.userId === userId ? loaded : null;
  return {
    identity: profile?.identity,
    rating: profile?.rating ?? null,
    failed: profile?.failed ?? false,
    saveIdentity(identity: PlayerIdentity) {
      if (userId) setLoaded({ userId, identity, rating: profile?.rating ?? 1200, failed: false });
    },
  };
}
