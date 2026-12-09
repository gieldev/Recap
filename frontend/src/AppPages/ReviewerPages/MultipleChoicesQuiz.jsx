import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";

const LETTERS = ["1", "2", "3", "4"];

const btnPrimary =
  "px-5 py-2.5 rounded-xl bg-primary text-neutral-bg font-medium cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const btnGhost =
  "px-3 py-2 rounded-lg text-sm text-text-secondary cursor-pointer transition-colors hover:bg-neutral-300/30 disabled:invisible focus-visible:outline-2 focus-visible:outline-primary";

function MultipleChoicesQuiz() {
  const { id } = useParams();

  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0); // bump to retry the fetch

  const [current, setCurrent] = useState(0); // 0-based
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState({}); // index -> { selected, correct, isCorrect }
  const [finished, setFinished] = useState(false);

  // Fetch quiz data from backend
  useEffect(() => {
    const controller = new AbortController();

    // Reset everything so switching quizzes never shows old state
    setQuiz(null);
    setError(null);
    setCurrent(0);
    setSelected(null);
    setAnswers({});
    setFinished(false);

    (async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          `${import.meta.env.VITE_API_URL}data/user/find/${id}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            signal: controller.signal,
          },
        );

        if (!response.ok) throw new Error("Failed to fetch quiz.");

        const data = await response.json();
        setQuiz(data.quiz);
      } catch (err) {
        if (err.name !== "AbortError") setError("Couldn't load this quiz.");
      }
    })();

    return () => controller.abort();
  }, [id, attempt]);

  // Variables for the quiz
  const questions = quiz?.questions ?? [];
  const total = questions.length;
  const question = questions[current];
  const result = answers[current];
  const isAnswered = result != null;
  const isLast = current === total - 1;

  const answeredCount = Object.keys(answers).length;
  const score = Object.values(answers).filter((a) => a.isCorrect).length;

  // Actions
  const goTo = (index) => {
    setCurrent(index);
    setSelected(null);
  };

  const checkAnswer = () => {
    if (selected === null || isAnswered) return;
    const correct = Number(question.answer);
    setAnswers((prev) => ({
      ...prev,
      [current]: { selected, correct, isCorrect: selected === correct },
    }));
  };

  const goNext = () => {
    if (isLast) setFinished(true);
    else goTo(current + 1);
  };

  const goPrevious = () => {
    if (current > 0) goTo(current - 1);
  };

  const restart = () => {
    setAnswers({});
    setFinished(false);
    goTo(0);
  };

  // Keyboard shortcuts 1-4 to select an answer, Enter to confirm or go next.
  // Must stay above the early returns below (hooks can't be conditional).
  useEffect(() => {
    const onKey = (e) => {
      if (!question || finished || e.metaKey || e.ctrlKey || e.altKey) return;

      const index = LETTERS.indexOf(e.key);

      if (index !== -1 && index < question.options.length && !isAnswered) {
        setSelected(index);
      } else if (e.key === "Enter") {
        e.preventDefault(); // stops a focused button from also firing its click
        if (isAnswered) goNext();
        else checkAnswer();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }); // no deps: re-attaches each render so it always sees fresh state

  // Early returns for loading and error states
  if (error) {
    return (
      <div className="w-full max-w-xl mx-auto flex flex-col items-start gap-4 px-6 py-12">
        <p className="text-red-600">{error}</p>
        <button className={btnPrimary} onClick={() => setAttempt((n) => n + 1)}>
          Try again
        </button>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div
        className="w-full max-w-xl mx-auto flex flex-col gap-4 px-6 py-12 animate-pulse"
        aria-busy="true"
        aria-label="Loading quiz"
      >
        <div className="h-4 w-1/3 rounded bg-neutral-300/40" />
        <div className="h-8 w-full rounded bg-neutral-300/40" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-12 w-full rounded-xl bg-neutral-300/30" />
        ))}
      </div>
    );
  }

  if (total === 0) {
    return (
      <p className="px-6 py-12 text-text-secondary">
        This quiz doesn't have any questions yet.
      </p>
    );
  }

  // Results
  if (finished) {
    const review = questions
      .map((q, i) => ({ q, a: answers[i], i }))
      .filter(({ a }) => !a || !a.isCorrect);
    const skipped = total - answeredCount;
    const percent = Math.round((score / total) * 100);

    return (
      <div className="w-full max-w-2xl mx-auto flex flex-col gap-8 px-6 py-12 bg-neutral-bg rounded-xl">
        <header className="flex flex-col gap-3">
          <p className="text-sm text-text-secondary">{quiz.topic}</p>
          <h1 className="text-5xl font-bold">
            {score} / {total}
          </h1>
          <div
            className="h-2 w-full rounded-full bg-neutral-300/40 overflow-hidden"
            role="img"
            aria-label={`${percent}% correct`}
          >
            <div
              className="h-full bg-green-600"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="text-text-secondary">
            {score === total
              ? "Perfect score."
              : `${percent}% correct${skipped ? `, ${skipped} skipped` : ""}.`}
          </p>
        </header>

        {review.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Review ({review.length})</h2>
            <ul className="flex flex-col gap-3">
              {review.map(({ q, a, i }) => (
                <li
                  key={i}
                  className="flex flex-col gap-1.5 p-4 rounded-xl border border-neutral-300/60"
                >
                  <p className="font-medium">
                    <span className="text-text-secondary mr-2">{i + 1}.</span>
                    {q.question}
                  </p>
                  <p className="text-sm text-red-600">
                    {a ? `You chose: ${q.options[a.selected]}` : "Skipped"}
                  </p>
                  <p className="text-sm text-green-600">
                    Answer: {q.options[Number(q.answer)]}
                  </p>
                  <button
                    onClick={() => {
                      setFinished(false);
                      goTo(i);
                    }}
                    className="self-start text-sm text-primary underline-offset-2 hover:underline cursor-pointer"
                  >
                    Go to question
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex gap-3">
          <button onClick={restart} className={btnPrimary}>
            Try again
          </button>
          <button onClick={() => setFinished(false)} className={btnGhost}>
            Back to quiz
          </button>
        </div>
      </div>
    );
  }

  // Questions
  const optionStyle = (index) => {
    const base =
      "w-full flex items-center gap-4 text-left px-4 py-3 rounded-xl border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

    if (isAnswered) {
      if (index === result.correct)
        return `${base} border-green-600 bg-green-500/10`;
      if (index === result.selected)
        return `${base} border-red-600 bg-red-500/10`;
      return `${base} border-transparent opacity-50`;
    }

    return selected === index
      ? `${base} border-primary bg-primary/5 cursor-pointer`
      : `${base} border-neutral-300/60 hover:border-primary/50 cursor-pointer`;
  };

  const navStyle = (index) => {
    const base =
      "w-9 h-9 flex items-center justify-center rounded-lg text-sm cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
    const a = answers[index];
    const ring = current === index ? " ring-2 ring-primary ring-offset-2" : "";

    if (a?.isCorrect) return `${base} bg-green-500/15 text-green-700${ring}`;
    if (a) return `${base} bg-red-500/15 text-red-700${ring}`;
    return `${base} bg-neutral-200 text-text-secondary hover:bg-neutral-300/60${ring}`;
  };

  return (
    <div className="w-full flex flex-col gap-4 lg:flex-row lg:items-start">
      {/* Main card */}
      <div className="w-full flex flex-col gap-8 px-6 py-10 bg-neutral-bg rounded-xl lg:flex-1">
        {/* Progress */}
        <header className="flex flex-col gap-3">
          <div className="flex justify-between gap-4 text-sm text-text-secondary">
            <span className="truncate">{quiz.topic}</span>
            <span className="shrink-0">
              Question {current + 1} of {total}
            </span>
          </div>
          <div
            className="h-1 w-full rounded-full bg-neutral-300/40 overflow-hidden"
            role="progressbar"
            aria-label="Questions answered"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={answeredCount}
          >
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${(answeredCount / total) * 100}%` }}
            />
          </div>
        </header>

        {/* Question + options */}
        <main className="flex flex-col gap-6">
          <h2 className="text-2xl font-semibold leading-snug">
            {question.question}
          </h2>

          <div
            role="radiogroup"
            aria-label="Answer options"
            className="flex flex-col gap-3"
          >
            {question.options.map((option, index) => (
              <button
                key={index}
                role="radio"
                aria-checked={
                  isAnswered ? result.selected === index : selected === index
                }
                className={optionStyle(index)}
                onClick={() => setSelected(index)}
                disabled={isAnswered}
              >
                <span className="w-6 shrink-0 text-sm font-medium text-text-secondary">
                  {LETTERS[index]}
                </span>
                <span className="flex-1">{option}</span>
                {isAnswered && index === result.correct && (
                  <span aria-hidden className="text-green-600">
                    ✓
                  </span>
                )}
                {isAnswered &&
                  index === result.selected &&
                  index !== result.correct && (
                    <span aria-hidden className="text-red-600">
                      ✕
                    </span>
                  )}
              </button>
            ))}
          </div>

          {/* Feedback */}
          <p
            aria-live="polite"
            className={`min-h-6 text-sm font-medium ${
              isAnswered
                ? result.isCorrect
                  ? "text-green-600"
                  : "text-red-600"
                : ""
            }`}
          >
            {isAnswered &&
              (result.isCorrect
                ? "Correct"
                : `Incorrect. The answer is ${
                    question.explanation ?? question.options[result.correct]
                  }`)}
          </p>
        </main>

        {/* Actions */}
        <footer className="flex items-center justify-between">
          <button
            onClick={goPrevious}
            disabled={current === 0}
            className={btnGhost}
          >
            Back
          </button>

          {isAnswered ? (
            <button onClick={goNext} className={btnPrimary}>
              {isLast ? "See results" : "Next question"}
            </button>
          ) : (
            <button
              onClick={checkAnswer}
              disabled={selected === null}
              className={btnPrimary}
            >
              Confirm
            </button>
          )}
        </footer>

        <p className="hidden lg:block text-xs text-text-secondary">
          Tip: press 1–{question.options.length} to choose, Enter to continue.
        </p>
      </div>

      {/* Question navigator */}
      <aside className="w-full flex flex-col gap-4 p-4 bg-neutral-bg rounded-xl lg:w-64 lg:shrink-0 lg:sticky lg:top-4">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-semibold">Questions</h3>
          <span className="text-xs text-text-secondary">
            {answeredCount}/{total} answered
          </span>
        </div>

        <nav aria-label="Jump to question" className="flex flex-wrap gap-2">
          {questions.map((_, index) => (
            <button
              key={index}
              onClick={() => goTo(index)}
              aria-current={current === index ? "step" : undefined}
              aria-label={`Question ${index + 1}${
                answers[index]
                  ? answers[index].isCorrect
                    ? ", correct"
                    : ", incorrect"
                  : ""
              }`}
              className={navStyle(index)}
            >
              {index + 1}
            </button>
          ))}
        </nav>

        <button
          onClick={() => setFinished(true)}
          disabled={answeredCount === 0}
          className="self-start text-sm text-primary underline-offset-2 hover:underline cursor-pointer disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed"
        >
          Finish quiz
          {answeredCount < total && answeredCount > 0
            ? ` (${total - answeredCount} unanswered)`
            : ""}
        </button>
      </aside>
    </div>
  );
}

export default MultipleChoicesQuiz;
