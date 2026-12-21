import { useId, useState, type FormEvent } from "react";
import { aliasFormatError, nationalities, nationalityName, type PlayerIdentity } from "./playerIdentityRules";
import { supabase } from "./supabase";
import { invalidateHomeData } from "./homeDataCache";
import "flag-icons/css/flag-icons.min.css";
import "./playerIdentity.css";

export function PlayerName({ name, nationality }: { name: string; nationality?: string | null }) {
  const country = nationalityName(nationality);
  return <span className="public-player-name">{country && <span className={`fi fi-${nationality!.toLowerCase()}`}
    role="img" aria-label={country} title={country} />}{name}</span>;
}

export function IdentityFields({ alias, nationality, onAlias, onNationality }: {
  alias: string; nationality: string; onAlias: (value: string) => void; onNationality: (value: string) => void;
}) {
  const hint = useId();
  return <>
    <label>Username alias
      <input autoComplete="nickname" autoCapitalize="none" spellCheck={false} maxLength={20}
        minLength={3} required aria-describedby={hint} value={alias} onChange={event => onAlias(event.target.value)} />
    </label>
    <small id={hint}>Use 3–20 letters, numbers, hyphens or underscores. Choose an alias that doesn’t include your real name or email.</small>
    <label>Nationality
      <select value={nationality} required onChange={event => onNationality(event.target.value)}>
        <option value="">Choose your nationality</option>
        {nationalities.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
      </select>
    </label>
  </>;
}

export function PlayerIdentityForm({ userId, initial, onSave, onCancel }: {
  userId: string;
  initial: PlayerIdentity;
  onSave: (value: PlayerIdentity) => void;
  onCancel?: () => void;
}) {
  const [alias, setAlias] = useState(initial.alias);
  const [nationality, setNationality] = useState(initial.nationality);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || busy) return;
    const invalid = aliasFormatError(alias);
    if (invalid) { setError(invalid); return; }
    setBusy(true);
    setError("");
    try {
      const { data, error } = await supabase.rpc("save_player_identity", { p_alias: alias.trim(), p_nationality: nationality });
      if (error || !data) {
        setError(error?.code === "23505" ? "That alias is already taken." : error?.code === "22023" ? error.message
          : "Your public profile could not be saved. Please try again.");
        return;
      }
      invalidateHomeData(userId);
      onSave(data as PlayerIdentity);
    } catch {
      setError("Your public profile could not be saved. Please try again.");
    } finally { setBusy(false); }
  }

  return <form className="email-auth player-identity-form" onSubmit={event => void save(event)}>
    <p>Other players see your alias and nationality flag.</p>
    <fieldset disabled={busy}>
      <IdentityFields alias={alias} nationality={nationality} onAlias={setAlias} onNationality={setNationality} />
      <button type="submit" className="social-button">{busy ? "Saving…" : "Save public profile"}</button>
      {onCancel && <button type="button" onClick={onCancel}>Cancel</button>}
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </form>;
}
