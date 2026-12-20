import { useState } from "react";
import { ArrowLeft, CheckCircle2, ChevronRight, GraduationCap, Play } from "lucide-react";
import { ALL_CHESS_LESSONS, CHESS_LESSONS, type ChessLesson } from "./chessLessons";
import { LessonExerciseBoard, type LessonBoardAppearance } from "./LessonExerciseBoard";
import { learningProgressKeys } from "./progress";
import "./chessLessons.css";

type Progress = Record<string, number>;

function readProgress(key: string): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "{}");
    const progress: Progress = {};
    for (const lesson of ALL_CHESS_LESSONS) {
      const count = data?.[lesson.id];
      if (Number.isInteger(count) && count > 0) progress[lesson.id] = Math.min(count, lesson.exercises.length);
    }
    return progress;
  } catch {
    return {};
  }
}

export default function ChessLessonsPage({ accountId, lessonId, navigate, ...board }: LessonBoardAppearance & {
  accountId: string;
  lessonId?: string;
  navigate: (route: string) => void;
}) {
  const key = learningProgressKeys.lessons(accountId);
  const [progress, setProgress] = useState(() => readProgress(key));
  const [saveError, setSaveError] = useState(false);
  const [chosenUnit, setChosenUnit] = useState<number>();
  const lesson = ALL_CHESS_LESSONS.find(item => item.id === lessonId);
  const completed = (item: ChessLesson) => (progress[item.id] ?? 0) >= item.exercises.length;
  const total = ALL_CHESS_LESSONS.filter(completed).length;
  const next = ALL_CHESS_LESSONS.find(item => progress[item.id] && !completed(item))
    ?? ALL_CHESS_LESSONS.find(item => !completed(item));
  const unitOf = (item: ChessLesson) => CHESS_LESSONS.findIndex(unit => unit.lessons.includes(item));
  const unitIndex = chosenUnit ?? (next ? unitOf(next) : 0);
  const unit = CHESS_LESSONS[unitIndex];

  function openLesson(item: ChessLesson) {
    setChosenUnit(unitOf(item));
    navigate("lessons/" + item.id);
  }

  function recordExercise(item: ChessLesson, count: number) {
    const saved = readProgress(key);
    for (const [id, last] of Object.entries(progress)) saved[id] = Math.max(last, saved[id] ?? 0);
    saved[item.id] = Math.max(saved[item.id] ?? 0, count);
    setProgress(saved);
    try {
      localStorage.setItem(key, JSON.stringify(saved));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }

  if (lesson) {
    const following = ALL_CHESS_LESSONS[ALL_CHESS_LESSONS.indexOf(lesson) + 1];
    const finished = completed(lesson);
    return <LessonSession key={lesson.id} {...board} lesson={lesson}
      start={finished ? 0 : progress[lesson.id] ?? 0} saveError={saveError}
      onBack={() => { setChosenUnit(unitOf(lesson)); navigate("lessons"); }}
      onNextLesson={following && (() => openLesson(following))}
      onSolved={count => recordExercise(lesson, count)} />;
  }

  return <section className="chess-lessons lesson-library" aria-labelledby="lessons-title">
    <header className="lesson-library-heading">
      <div>
        <h1 id="lessons-title"><GraduationCap aria-hidden="true" /> Chess Lessons</h1>
        <p>Learn the rules, practise on the board, and build up to advanced strategy.</p>
      </div>
      <button onClick={() => navigate("home")}><ArrowLeft size={16} /> Back to arcade</button>
    </header>

    <div className="lesson-library-body">
      <aside className="lesson-curriculum">
        <div className="lesson-overall">
          <strong>{total} / {ALL_CHESS_LESSONS.length} lessons completed</strong>
          <progress aria-label="Course progress" value={total} max={ALL_CHESS_LESSONS.length} />
        </div>
        <nav aria-label="Course units">
          {CHESS_LESSONS.map((group, index) => <button key={group.title} aria-pressed={unitIndex === index} onClick={() => setChosenUnit(index)}>
            <span>{group.title}</span>
            <small>{group.lessons.filter(completed).length}/{group.lessons.length}</small>
          </button>)}
        </nav>
        {next && <button className="lesson-primary lesson-resume" onClick={() => openLesson(next)}>
          <Play size={15} aria-hidden="true" /> {total || Object.keys(progress).length ? "Continue course" : "Start course"}
        </button>}
      </aside>

      <section className="lesson-unit" aria-labelledby="lesson-unit-title">
        <h2 id="lesson-unit-title">{unit.title}</h2>
        {saveError && <p role="alert">Browser storage is unavailable. Your latest progress is temporary.</p>}
        <div className="lesson-cards">
          {unit.lessons.map(item => <button className="lesson-card" key={item.id} onClick={() => openLesson(item)}>
            <strong>{item.title}</strong>
            <span className="lesson-card-description">{item.description}</span>
            <span className="lesson-card-progress" data-complete={completed(item)}>
              {completed(item) ? <><CheckCircle2 size={16} /> Completed</> : progress[item.id]
                ? `${progress[item.id]} / ${item.exercises.length} exercises done`
                : `${item.exercises.length} ${item.exercises.length === 1 ? "exercise" : "exercises"}`}
            </span>
            <ChevronRight className="lesson-card-arrow" size={19} aria-hidden="true" />
          </button>)}
        </div>
      </section>
    </div>
  </section>;
}

function LessonSession({ lesson, start, saveError, onBack, onNextLesson, onSolved, ...appearance }: LessonBoardAppearance & {
  lesson: ChessLesson;
  start: number;
  saveError: boolean;
  onBack: () => void;
  onNextLesson?: () => void;
  onSolved: (count: number) => void;
}) {
  const [index, setIndex] = useState(start);
  const [attempt, setAttempt] = useState(0);
  const last = index === lesson.exercises.length - 1;
  return <LessonExerciseBoard key={`${index}:${attempt}`} {...appearance}
    title={lesson.title} description={lesson.description} exercise={lesson.exercises[index]}
    number={index + 1} total={lesson.exercises.length} saveError={saveError} onBack={onBack}
    onRetry={() => setAttempt(value => value + 1)}
    onSolved={() => onSolved(index + 1)}
    nextAction={!last
      ? { label: "Next exercise", run: () => setIndex(index + 1) }
      : onNextLesson && { label: "Next lesson", run: onNextLesson }} />;
}
