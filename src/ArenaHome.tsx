import { ArrowRight, BookOpen, ChevronRight, Gamepad2, History, RefreshCw, Settings, Sparkles, Swords, Trophy, Users, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { GraduationCap } from "lucide-react";
import type { PlayMode } from "./chess";
import type { Progress } from "./progress";
import { OnlineQuickStart } from "./OnlineQuickStart";
import { OnlineHomeCard } from "./OnlineHomeCard";
import "./arenaHome.css";

type NextBoss = { name: string; elo: number; image?: string };
export function ArenaHome({ userId, onlineReady, playerName, avatar, rating, progress, bosses, refreshToken, refreshing, onRefresh, navigate, onBoss, onHuman, resume, onHelp, administrator }: {
  userId?: string; onlineReady: boolean; playerName: string; avatar: ReactNode; rating: ReactNode; progress: Progress;
  bosses: Record<PlayMode, NextBoss>; refreshToken: number; refreshing: boolean; onRefresh: () => void;
  navigate: (route: string) => void; onBoss: (mode: PlayMode) => void; onHuman: (minutes: number, mode: PlayMode) => void;
  resume?: { name: string; onClick: () => void }; onHelp: () => void; administrator: boolean;
}) {
  return <div className="arena-home home-launchpad">
    <header className="arena-heading"><div><p className="home-eyebrow"><Sparkles size={15} /> YOUR NEXT GREAT MOVE</p><h1>Play chess</h1><p>Find a rival. Challenge a boss. Learn a new way to win.</p></div><span className="home-hero-piece" aria-hidden="true">♞</span></header>
    <div className="home-play-layout">
      <section className="human-arena" aria-labelledby="human-play-title">
        <div className="arena-card-heading"><span className="arena-card-icon"><Users size={25} /></span><div><small className="home-card-kicker">PLAY A REAL OPPONENT</small><h2 id="human-play-title">Play against human</h2></div></div>
        <p className="home-human-intro">Classic chess or a shuffled back rank. Pick your style and your clock.</p>
        {userId && onlineReady ? <OnlineHomeCard userId={userId} refreshToken={refreshToken} navigate={navigate} /> : <OnlineQuickStart onStart={onHuman} />}
        <div className="arena-fair-play"><span><Zap size={14} /> Matched by rating</span><span>Standard & Chess960</span><span>Bot practice if no player is found in 20 seconds</span></div>
      </section>
      <nav className="home-mode-grid" aria-label="Play and learn">
        {(["standard", "freestyle"] as const).map(mode => {
          const boss = bosses[mode];
          const cleared = mode === "standard" ? progress.bossesDefeated : progress.freestyleBossesDefeated;
          const title = mode === "standard" ? "Standard boss ladder" : "Freestyle boss ladder";
          return <button className={`mode-portal portal-${mode}`} key={mode} onClick={() => onBoss(mode)} aria-label={title}>
            <span className="portal-topline"><Trophy size={19} /><small>{mode === "standard" ? "THE CLASSIC CHALLENGE" : "CHESS960 · EXPECT THE UNEXPECTED"}</small></span>
            <strong>{title}</strong><span className="portal-description">{mode === "standard" ? "Take on 59 personalities. Climb to the top." : "A shuffled back rank. A fresh challenge every game."}</span>
            <span className="portal-opponent">{boss.image && <img src={boss.image} alt="" width={64} height={64} />}<span><small>Next opponent</small><b>{boss.name}</b><small>{boss.elo} Elo · {cleared} / 59 cleared</small></span></span>
            <span className="portal-action">Enter the ladder <ArrowRight size={18} /></span>
          </button>;
        })}
        <button className="mode-portal portal-lessons" onClick={() => navigate("lessons")} aria-label="Chess Lessons">
          <span className="portal-topline"><GraduationCap size={22} aria-hidden="true" /></span>
          <strong>Chess Lessons</strong>
          <span className="portal-description">Learn how to play, then work through tactics, endgames, and advanced strategy on the board.</span>
          <span className="portal-action">Browse lessons <ArrowRight size={18} /></span>
        </button>
        <button className="mode-portal portal-openings" onClick={() => navigate("openings")} aria-label="Learn openings">
          <span className="portal-topline"><BookOpen size={20} /><small>PLAY THE FIRST MOVES WITH PURPOSE</small></span><strong>Learn openings</strong><span className="portal-description">Choose an opening or defence. Play five guided moves from a historic game and learn the idea behind each one.</span><span className="portal-detail"><span aria-hidden="true">♝</span> Easy to hard · Track your progress</span><span className="portal-action">Explore openings <ArrowRight size={18} /></span>
        </button>
        <button className="mode-portal portal-gambits" onClick={() => navigate("gambits")} aria-label="Gambit Academy">
          <span className="portal-topline"><Swords size={20} /><small>GIVE A PAWN. TAKE THE INITIATIVE.</small></span><strong>Gambit Academy</strong><span className="portal-description">Learn when a sacrifice buys an attack. Try bold openings and sharpen your instincts.</span><span className="portal-detail"><span aria-hidden="true">♟</span> Opening plans · Attacking practice</span><span className="portal-action">Train your attack <ArrowRight size={18} /></span>
        </button>
      </nav>
    </div>
    {resume && <button className="arena-resume" onClick={resume.onClick}>Resume vs. {resume.name}<ChevronRight size={17} /></button>}
    <div className="arena-bottom-row">
      <section className="arena-player" aria-label="Your progress"><span className="arena-avatar">{avatar}</span><div><strong>{userId ? playerName : "Guest player"}</strong>{rating}</div><span className="arena-record"><b>{progress.wins}</b> WINS</span><span className="arena-record"><b>{progress.streak}</b> STREAK</span>{userId && <button className="arena-refresh" disabled={refreshing} onClick={onRefresh} aria-label="Refresh saved data"><RefreshCw size={14} className={refreshing ? "is-spinning" : ""} /></button>}</section>
      <nav className="arena-tools" aria-label="Game options"><button onClick={() => navigate("history")}><History size={17} /><span>Your games</span></button><button onClick={() => navigate("settings")}><Settings size={17} /><span>Settings</span></button><button onClick={onHelp}><Gamepad2 size={17} /><span>How to play</span></button>{administrator && <button onClick={() => navigate("administration")}>Admin</button>}</nav>
    </div>
  </div>;
}
