import { useState, type FormEvent } from "react";
import { supabase, supabaseConfiguration } from "./supabase";
import type { SignupPlan } from "./SignupPlans";
import { IdentityFields } from "./PlayerIdentity";
import { aliasFormatError } from "./playerIdentityRules";
import "./emailAuth.css";

export function EmailAuth({ termsAccepted, plan, recovery = false, onComplete }: {
  termsAccepted: boolean;
  plan: SignupPlan;
  recovery?: boolean;
  onComplete: () => void;
}) {
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [alias, setAlias] = useState("");
  const [nationality, setNationality] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function changeMode(next: typeof mode) {
    setMode(next);
    setPassword("");
    setConfirmation("");
    setShowPassword(false);
    setMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!recovery && mode !== "reset" && !termsAccepted) {
      setMessage("Please read and accept the terms of use before continuing.");
      return;
    }
    if (!supabase) { setMessage(supabaseConfiguration.error); return; }
    if ((recovery || mode === "signup") && password !== confirmation) {
      setMessage("Your passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (recovery) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword("");
        onComplete();
      } else if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}${window.location.pathname}` });
        if (error) throw error;
        setMessage("If an account exists for this email, you will receive a password reset link.");
      } else if (mode === "signup") {
        const invalid = aliasFormatError(alias);
        if (invalid) { setMessage(invalid); return; }
        const localPart = email.trim().split("@")[0].toLowerCase().replace(/[^a-z0-9]/g, "");
        const chosen = alias.trim();
        if (localPart.length >= 3 && chosen.toLowerCase().replace(/[^a-z0-9]/g, "").includes(localPart)) {
          setMessage("Choose an alias that does not include your email.");
          return;
        }
        const { error: aliasError } = await supabase.rpc("check_player_alias", { p_alias: chosen, p_nationality: nationality });
        if (aliasError) { setMessage(["23505", "22023"].includes(aliasError.code) ? aliasError.message : "Could not check that alias. Please try again."); return; }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { emailRedirectTo: window.location.origin, data: { arcade_plan: plan, arcade_alias: chosen, arcade_nationality: nationality } },
        });
        if (error) throw error;
        setPassword("");
        if (data.session) onComplete();
        else setMessage("Check your email for a confirmation link. You’ll finalize your public profile after confirming.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setPassword("");
        onComplete();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to connect. Please try again.");
    } finally { setBusy(false); }
  }

  return <form className="email-auth" onSubmit={(event) => void submit(event)}>
    <h3>{recovery ? "Choose a new password" : mode === "signup" ? "Create an account with email" : mode === "reset" ? "Reset your password" : "Sign in with email"}</h3>
    <fieldset disabled={busy}>
      {!recovery && mode === "signup" && <IdentityFields alias={alias} nationality={nationality} onAlias={setAlias} onNationality={setNationality} />}
      {!recovery && <label htmlFor="auth-email">Email
        <input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      </label>}
      {(recovery || mode !== "reset") && <label htmlFor="auth-password">{recovery ? "New password" : "Password"}
        <input id="auth-password" type={showPassword ? "text" : "password"} autoComplete={recovery || mode === "signup" ? "new-password" : "current-password"} minLength={recovery || mode === "signup" ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} required />
      </label>}
      {(recovery || mode === "signup") && <label htmlFor="auth-confirm">Confirm password
        <input id="auth-confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} aria-describedby="auth-password-hint" required />
      </label>}
      {(recovery || mode === "signup") && <small id="auth-password-hint">Use at least 8 characters.</small>}
      {(recovery || mode !== "reset") && <label className="email-auth-show-password">
        <input type="checkbox" checked={showPassword} onChange={event => setShowPassword(event.target.checked)} /> Show password
      </label>}
      <button className="social-button" type="submit" disabled={!recovery && mode !== "reset" && !termsAccepted}>
        {busy ? "PLEASE WAIT…" : recovery ? "SAVE NEW PASSWORD" : mode === "signup" ? "CREATE ACCOUNT" : mode === "reset" ? "SEND RESET LINK" : "SIGN IN WITH EMAIL"}
      </button>
      {!recovery && <div className="email-auth-links">
        <button type="button" onClick={() => changeMode(mode === "login" ? "signup" : "login")}>{mode === "login" ? "Create an account" : "Back to sign in"}</button>
        {mode !== "reset" && <button type="button" onClick={() => changeMode("reset")}>Forgot password?</button>}
      </div>}
    </fieldset>
    {message && <p className="auth-message" role="status">{message}</p>}
  </form>;
}
