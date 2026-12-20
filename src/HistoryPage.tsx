import type { ReactNode } from "react";
import "./historyPage.css";

export function HistoryPage({ children, showingGames, navigate }: {
  children: ReactNode; showingGames: boolean; navigate: (route: string) => void;
}) {
  return <div className="history-library">
    <header className="history-library-heading"><h1>Game history</h1><button onClick={() => navigate(showingGames ? "history" : "home")}>{showingGames ? "All game types" : "Back to home"}</button></header>
    {children}
  </div>;
}
