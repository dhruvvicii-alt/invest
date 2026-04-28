import React, { useState, useMemo } from "react";
import { useData } from "@/context/DataContext";
import { ACADEMY, UNITS } from "@/data/academy";
import { getLegend } from "@/data/legends";
import { CheckCircle2, Circle, Flame } from "lucide-react";
import { toast } from "sonner";

export default function Academy() {
  const { state, update } = useData();
  const [unit, setUnit] = useState(1);
  const [openLesson, setOpenLesson] = useState(null);

  const totalDone = useMemo(() => Object.values(state.academy || {}).filter((p) => p?.complete).length, [state.academy]);
  const pct = (totalDone / ACADEMY.length) * 100;
  const lessons = ACADEMY.filter((l) => l.unit === unit);

  const completeLesson = (id, quizCorrect) => {
    update({ academy: { ...(state.academy || {}), [id]: { complete: true, quizCorrect, completedAt: new Date().toISOString() } } });
    toast.success("Lesson complete");
  };

  return (
    <div data-testid="academy-page">
      <div className="page-title">The Academy</div>
      <div className="page-subtitle">30 lessons · 5 units · plain English + Canadian examples.</div>

      <div className="surface" style={{ padding: 18, marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div className="font-heading" style={{ fontSize: 16 }}>Overall Progress</div>
          <div className="font-mono tabular" style={{ fontSize: 16 }}>{totalDone} / {ACADEMY.length} ({pct.toFixed(0)}%)</div>
        </div>
        <div className="progress"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
        <div style={{ display: "flex", gap: 12, marginTop: 14, alignItems: "center" }}>
          <div className="streak"><Flame size={12} /> {state.streak?.count || 0} day streak</div>
          <div className="text-muted-2" style={{ fontSize: 12 }}>Open the app daily to keep it alive.</div>
        </div>
      </div>

      <div className="tabs-row">
        {UNITS.map((u) => (
          <button key={u.num} className={u.num === unit ? "active" : ""} onClick={() => setUnit(u.num)} data-testid={`unit-${u.num}`}>
            Unit {u.num}: {u.name}
          </button>
        ))}
      </div>

      <div className="text-muted-2" style={{ fontSize: 12, marginBottom: 16 }}>{UNITS[unit - 1].desc}</div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
        {lessons.map((l, i) => {
          const done = state.academy?.[l.id]?.complete;
          return (
            <button key={l.id} className="surface" style={{ padding: 16, textAlign: "left", cursor: "pointer", borderColor: openLesson === l.id ? "var(--accent)" : "var(--border)" }} onClick={() => setOpenLesson(openLesson === l.id ? null : l.id)} data-testid={`lesson-${l.id}`}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div className="font-mono" style={{ fontSize: 11, color: "var(--muted-2)" }}>L{i + 1}</div>
                {done ? <CheckCircle2 size={14} color="var(--green)" /> : <Circle size={14} color="var(--muted)" />}
              </div>
              <div className="font-heading" style={{ fontSize: 16, fontWeight: 600, marginTop: 8 }}>{l.title}</div>
            </button>
          );
        })}
      </div>

      {openLesson && (() => {
        const l = ACADEMY.find((x) => x.id === openLesson);
        const legend = l.legend ? getLegend(l.legend) : null;
        return <LessonView lesson={l} legend={legend} onComplete={completeLesson} />;
      })()}
    </div>
  );
}

function LessonView({ lesson, legend, onComplete }) {
  const [picked, setPicked] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    if (picked == null) return toast.error("Pick an answer");
    setSubmitted(true);
    const correct = picked === lesson.quiz.correct;
    onComplete(lesson.id, correct);
  };

  return (
    <div className="surface fade-up" style={{ padding: 28, marginTop: 18 }} data-testid="lesson-view">
      <div className="text-muted-2" style={{ fontSize: 11 }}>UNIT {lesson.unit} · {lesson.unitName}</div>
      <div className="font-heading" style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{lesson.title}</div>

      <Section label="Plain English" txt={lesson.plain} />
      <Section label="Engineer Analogy" txt={lesson.analogy} />
      <Section label="Canadian Example" txt={lesson.canada} />
      {legend && (
        <div className="elevated" style={{ padding: 16, marginTop: 18, borderLeft: "3px solid var(--accent)" }}>
          <div className="kpi-label">From the Legends — {legend.name}</div>
          <div style={{ fontSize: 13, lineHeight: 1.6, marginTop: 6, fontStyle: "italic", fontFamily: "var(--font-heading)" }}>"{legend.quotes[0]}"</div>
        </div>
      )}

      <div style={{ marginTop: 24 }}>
        <div className="kpi-label">Quick Quiz</div>
        <div className="font-heading" style={{ fontSize: 16, marginTop: 6, marginBottom: 12 }}>{lesson.quiz.q}</div>
        {lesson.quiz.opts.map((o, i) => {
          const isCorrect = i === lesson.quiz.correct;
          const isPicked = picked === i;
          let bg = "var(--elevated)";
          if (submitted) {
            if (isCorrect) bg = "rgba(74, 222, 128, 0.15)";
            else if (isPicked) bg = "rgba(248, 113, 113, 0.15)";
          } else if (isPicked) bg = "rgba(251, 191, 36, 0.15)";
          return (
            <button key={i} className="btn" style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 8, background: bg }} onClick={() => !submitted && setPicked(i)} data-testid={`quiz-opt-${i}`}>
              {o}
            </button>
          );
        })}
        {!submitted ? (
          <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={submit} data-testid="submit-quiz">Submit & Mark Complete</button>
        ) : (
          <div className={`alert-banner${picked === lesson.quiz.correct ? "-good" : ""}`} style={{ marginTop: 12 }}>
            {picked === lesson.quiz.correct ? "Correct. Lesson complete." : `Not quite — but lesson is logged. Correct: "${lesson.quiz.opts[lesson.quiz.correct]}"`}
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ label, txt }) {
  return (
    <div style={{ marginTop: 18 }}>
      <div className="kpi-label">{label}</div>
      <div style={{ fontSize: 14, lineHeight: 1.7, marginTop: 6 }}>{txt}</div>
    </div>
  );
}
