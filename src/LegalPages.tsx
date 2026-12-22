import { useEffect } from "react";
import { SignupDisclaimer } from "./SignupDisclaimer";
import "./legalPages.css";

export function publicDocumentPath(pathname: string) {
  const path = pathname.replace(/\/$/, "");
  if (path === "/privacy") return "privacy";
  if (path === "/terms") return "terms";
}

export function LegalPage({ documentName }: { documentName: "privacy" | "terms" }) {
  const privacy = documentName === "privacy";
  useEffect(() => {
    const previous = document.title;
    document.title = (privacy ? "Privacy Policy" : "Terms of Use") + " | Arcade Gambit";
    return () => { document.title = previous; };
  }, [privacy]);

  return <article className="public-legal-page" aria-labelledby={privacy ? "privacy-title" : "signup-terms-title"}>
    {privacy ? <PrivacyPolicy /> : <SignupDisclaimer standalone />}
  </article>;
}

function PrivacyPolicy() {
  return <>
    <h1 id="privacy-title">Privacy Policy</h1>
    <p>This policy explains how Arcade Gambit uses personal information when you play, sign in or use online features. For privacy questions or requests, contact the Arcade Gambit operator at <a href="mailto:ekim197711@gmail.com">ekim197711@gmail.com</a>.</p>

    <h2>Accounts and Google sign-in</h2>
    <p>You can play as a guest or create an account. If you sign in with Google, Google shares an account identifier, your email address, and the name and profile picture available on your Google profile. Supabase Auth uses this information to create or identify your Arcade Gambit account and maintain your sign-in. Your Google name, profile picture and email address stay private. Google sign-in does not give Arcade Gambit access to your Gmail, Drive or contacts.</p>
    <p>If you sign in by email, we use your email address to identify the account and support account confirmation and recovery. You can review or revoke Arcade Gambit’s Google access in your <a href="https://myaccount.google.com/connections">Google Account connections</a>. Revoking that access does not delete your Arcade Gambit account.</p>

    <h2>Games, progress and interactions</h2>
    <p>We use account and activity information to provide the features you choose. This includes saved matches and moves, ladder progress, ratings, matchmaking, friend requests, chats and reactions. Other players can see your chosen username alias, nationality flag, chess avatar and online ratings. After a completed human match, each participant can browse and replay the other player's completed human games. Match participants can see the messages and reactions you send them. Administrators can review reports filed after completed human matches to address abuse and protect fair play.</p>

    <h2>Browser storage and optional analytics</h2>
    <p>Necessary browser storage remembers guest saves, training progress, preferences and your sign-in session. Some progress, including Chess Lessons, is saved on this browser. Clearing site data removes local copies and preferences.</p>
    <p>If you choose <strong>Allow analytics</strong>, Google Analytics receives usage and device information to help us understand visits and screen usage. The app does not send account names, email addresses, game IDs, chat messages or sign-in tokens as analytics events. Advertising features are disabled. You can withdraw your choice at any time through <strong>Cookies &amp; storage</strong> in the footer. <a href="https://policies.google.com/technologies/partner-sites">How Google uses information</a></p>

    <h2>Service providers and retention</h2>
    <p>Arcade Gambit uses AWS to serve the site, Supabase for authentication and account data, and Google for Google sign-in and optional analytics. These providers process information to deliver those services. Google processes your authentication on its own sign-in pages under its <a href="https://policies.google.com/privacy">Privacy Policy</a>.</p>
    <p>We keep account data and saved progress while you use your account. To delete your account, sign in, open your profile, and choose <strong>Delete my account</strong>. This removes your account and private records and clears account-specific saves in the browser where you confirm deletion. Other players can keep shared match records with your identity replaced by “Deleted user.” Aggregate game statistics can remain.</p>

    <h2>Your privacy choices</h2>
    <p>You can play as a guest, change your analytics choice, or delete your account. Depending on applicable law, you can also ask to access, correct, delete, restrict or receive a copy of your personal information, object to its use, or complain to your data protection authority. Contact <a href="mailto:ekim197711@gmail.com">ekim197711@gmail.com</a> for help with a privacy request.</p>
  </>;
}
