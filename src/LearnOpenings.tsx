import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Search, Trophy } from "lucide-react";
import { OpeningPractice, type PracticeProps } from "./OpeningPractice";
import { PagedItems } from "./PagedItems";
import { PieceArtwork } from "./PieceArtwork";
import { learningProgressKeys } from "./progress";
import "./learnOpenings.css";

const lessons = __OPENING_COURSE__;
const filters = { all: "All lessons", w: "Openings", b: "Defences" };

function normalize(value: string) {
  return value.normalize("NFD").toLowerCase().replace(/defense/g, "defence").replace(/[^a-z0-9]/g, "");
}

function readBadges(key: string) {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(data) ? data.filter((id): id is string => typeof id === "string") : [];
  } catch { return []; }
}

function loadProgress(key: string) {
  const saved = new Set(readBadges(key));
  for (const item of lessons) {
    const classic = !saved.has("course-expanded-v2") && item.legacy && saved.has(item.legacy);
    if (classic || item.gameIds.every(id => saved.has(id))) saved.add("opening:" + item.id);
  }
  saved.add("course-expanded-v2");
  return saved;
}

type Props = PracticeProps & {
  accountId: string;
  lessonId?: string;
  navigate: (route: string) => void;
};

export default function LearnOpenings({ accountId, lessonId, navigate, ...board }: Props) {
  const key = learningProgressKeys.openings(accountId);
  const [badges, setBadges] = useState(() => loadProgress(key));
  const [saveError, setSaveError] = useState(false);
  const [filter, setFilter] = useState<keyof typeof filters>("all");
  const [level, setLevel] = useState("");
  const [query, setQuery] = useState("");
  const [last, setLast] = useState(lessonId);
  const [attempt, setAttempt] = useState(0);
  const completed = (id: string) => badges.has("opening:" + id);
  const earned = lessons.filter(item => completed(item.id)).length;
  const lesson = lessons.find(item => item.id === lessonId);

  useEffect(() => {
    try {
      const merged = new Set([...readBadges(key), ...badges]);
      localStorage.setItem(key, JSON.stringify([...merged]));
      setSaveError(false);
    } catch { setSaveError(true); }
  }, [key, badges]);

  const warning = saveError && <p role="alert">Storage unavailable. Progress is temporary.</p>;
  if (lesson) {
    return <OpeningPractice key={lesson.id + attempt} {...board} lesson={lesson} warning={warning}
      onBack={() => navigate("openings")} onRestart={() => setAttempt(value => value + 1)}
      onComplete={() => setBadges(previous => new Set(previous).add("opening:" + lesson.id))} />;
  }

  const search = normalize(query);
  const results = lessons.filter(item =>
    (filter === "all" || item.guide.side === filter) &&
    (!level || item.level === level) &&
    [item.name, ...item.aliases].some(name => normalize(name).includes(search)));

  return <section className="opening-course opening-library">
    <header className="opening-heading">
      <div>
        <h1>Learn openings</h1>
        <p>Choose a lesson and play five guided moves. Your opponent replies automatically.</p>
      </div>
      <div className="opening-total">
        <Trophy aria-hidden="true" size={18} />
        <span>{earned} / {lessons.length} completed</span>
        <progress aria-label="Lessons completed" max={lessons.length} value={earned} />
      </div>
      <button className="opening-exit" onClick={() => navigate("home")}><ArrowLeft size={16} /> Back to arcade</button>
    </header>
    <div className="opening-tools">
      <nav className="arena-segmented" aria-label="Lesson type">
        {(Object.keys(filters) as (keyof typeof filters)[]).map(id =>
          <button key={id} aria-pressed={filter === id} onClick={() => { setFilter(id); setLast(undefined); }}>
            {filters[id]}{id !== "all" && <span>{id === "w" ? "White" : "Black"}</span>}
          </button>)}
      </nav>
      {warning}
      <select aria-label="Difficulty" value={level} onChange={event => { setLevel(event.target.value); setLast(undefined); }}>
        <option value="">All levels</option>
        <option>Easy</option>
        <option>Medium</option>
        <option>Hard</option>
      </select>
      <label className="opening-search"><Search size={17} aria-hidden="true" />
        <input type="search" aria-label="Search lessons" placeholder="Search lessons" value={query}
          onChange={event => { setQuery(event.target.value); setLast(undefined); }} />
      </label>
    </div>
    {results.length ? <PagedItems key={filter + level + query} pageSize={6} mobilePageSize={3} label="Lessons"
      focusIndex={results.findIndex(item => item.id === last)}>
      {results.map(({ name, id, guide, level }) =>
        <button key={id} className="opening-choice" data-level={level}
          onClick={() => { setLast(id); navigate("openings/" + id); }}>
          <span className="opening-meta"><i aria-hidden="true" />{level}<span>Play as {guide.side === "w" ? "White" : "Black"}</span></span>
          <strong>{name}</strong>
          <span className="opening-goal">{guide.goal}</span>
          <span className="opening-art" aria-hidden="true"><PieceArtwork theme={board.theme} color={guide.side} type={guide.piece} /></span>
          {completed(id)
            ? <span className="opening-done"><CheckCircle2 size={16} /> Completed</span>
            : <span className="opening-start">Practise <ArrowRight size={16} /></span>}
        </button>)}
    </PagedItems> : <div className="opening-empty">
      <p>No lessons match your search and filters.</p>
      <button onClick={() => { setQuery(""); setFilter("all"); setLevel(""); }}>Show all lessons</button>
    </div>}
  </section>;
}
