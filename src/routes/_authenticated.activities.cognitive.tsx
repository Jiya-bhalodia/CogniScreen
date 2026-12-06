import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  SpeechInputButton,
  TimerRing,
  WordChipsField,
} from "@/components/activities/activity-controls";
import { sessionStore, useActivitySession, type ActivitySession } from "@/lib/activity-session";
import { scoreCognitiveWithAI } from "@/lib/services/scoringService";
import { pickWords } from "@/data/words";

export const Route = createFileRoute("/_authenticated/activities/cognitive")({
  head: () => ({
    meta: [
      { title: "Thinking activities — Cogniscreen" },
      { name: "description", content: "A set of short thinking activities, one step at a time." },
      { property: "og:title", content: "Thinking activities — Cogniscreen" },
      {
        property: "og:description",
        content: "A set of short thinking activities, one step at a time.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CognitiveActivitiesPage,
});

type ChoiceScreen = {
  kind: "choice";
  id: string;
  section: string;
  question: string;
  options: string[];
};
type TextScreen = {
  kind: "text";
  id: string;
  section: string;
  question: string;
  label: string;
  numeric?: boolean;
};
type Screen =
  | ChoiceScreen
  | TextScreen
  | { kind: "intro"; id: string; section: string; question: string; body: string }
  | { kind: "serial"; id: string; section: string; question: string }
  | { kind: "words"; id: string; section: string; question: string }
  | { kind: "sentence"; id: string; section: string; question: string }
  | { kind: "letter" | "animal"; id: string; section: string; question: string }
  | { kind: "recall"; id: string; section: string; question: string }
  | { kind: "reasoning"; id: string; section: string; question: string }
  | { kind: "complete"; id: string; section: string; question: string };

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const seasons = ["Summer", "Monsoon", "Autumn", "Winter", "Spring"];
const serialKeys = ["serial1", "serial2", "serial3", "serial4", "serial5"];
const proverbs = [
  "All that glitters is not gold",
  "A stitch in time saves nine",
  "Every cloud has a silver lining",
  "Actions speak louder than words",
  "The early bird catches the worm",
  "Look before you leap",
  "Practice makes a man perfect",
  "Slow and steady wins the race",
  "Honesty is the best policy",
  "Better late than never",
  "Too many cooks spoil the broth",
  "Where there is a will there is a way",
];
const letters = "ABCDEFGHIJKLMNOPRSTUW";
const screens: Screen[] = [
  {
    kind: "choice",
    id: "day",
    section: "Orientation",
    question: "What day of the week is it today?",
    options: weekdays.slice(1).concat(weekdays[0] ?? "Sunday"),
  },
  {
    kind: "choice",
    id: "month",
    section: "Orientation",
    question: "What month is it?",
    options: months,
  },
  {
    kind: "text",
    id: "year",
    section: "Orientation",
    question: "What year is it?",
    label: "Year",
    numeric: true,
  },
  {
    kind: "choice",
    id: "season",
    section: "Orientation",
    question: "What season is it right now in India?",
    options: seasons,
  },
  {
    kind: "text",
    id: "city",
    section: "Place",
    question: "What city or town are you in right now?",
    label: "City or town",
  },
  {
    kind: "text",
    id: "state",
    section: "Place",
    question: "What state are you in?",
    label: "State",
  },
  {
    kind: "text",
    id: "country",
    section: "Place",
    question: "What country are you in?",
    label: "Country",
  },
  {
    kind: "intro",
    id: "serial-intro",
    section: "Attention",
    question: "You'll subtract 7 again and again, starting from 100",
    body: "Take away 7 from 100, then take away 7 from that answer, five times in all.",
  },
  {
    kind: "serial",
    id: "serial",
    section: "Attention",
    question: "Keep subtracting 7, starting from 100.",
  },
  {
    kind: "words",
    id: "words",
    section: "Word memory",
    question: "Read and remember these 3 words. We'll ask for them again later.",
  },
  {
    kind: "sentence",
    id: "sentence",
    section: "Language",
    question: "Please type this sentence exactly.",
  },
  { kind: "letter", id: "letter", section: "Language", question: "Letter fluency" },
  { kind: "animal", id: "animal", section: "Language", question: "Animal fluency" },
  {
    kind: "recall",
    id: "recall",
    section: "Recall",
    question: "What were the 3 words we asked you to remember earlier?",
  },
  { kind: "reasoning", id: "reasoning1", section: "Reasoning", question: "Answer this question." },
  { kind: "reasoning", id: "reasoning2", section: "Reasoning", question: "Answer this question." },
  {
    kind: "reasoning",
    id: "reasoning3",
    section: "Reasoning",
    question: "Complete the number pattern.",
  },
  {
    kind: "complete",
    id: "complete",
    section: "Complete",
    question: "Well done, that part is complete",
  },
];

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)] ?? (items[0] as T);
}

function makeReasoningQuestions() {
  const operation = randomItem(["addition", "subtraction", "multiplication", "division"] as const);
  let arithmeticQuestion = "";
  let arithmeticAnswer = 0;
  if (operation === "addition") {
    const left = randomInteger(14, 48);
    const right = randomInteger(11, 39);
    arithmeticQuestion = `What is ${left} + ${right}?`;
    arithmeticAnswer = left + right;
  } else if (operation === "subtraction") {
    const left = randomInteger(30, 80);
    const right = randomInteger(5, left - 1);
    arithmeticQuestion = `What is ${left} − ${right}?`;
    arithmeticAnswer = left - right;
  } else if (operation === "multiplication") {
    const left = randomInteger(2, 12);
    const right = randomInteger(2, 9);
    arithmeticQuestion = `What is ${left} × ${right}?`;
    arithmeticAnswer = left * right;
  } else {
    const divisor = randomInteger(2, 9);
    const quotient = randomInteger(2, 12);
    arithmeticQuestion = `What is ${divisor * quotient} ÷ ${divisor}?`;
    arithmeticAnswer = quotient;
  }

  const fruit = randomItem(["mangoes", "oranges", "bananas", "apples"]);
  const unitPrice = randomInteger(5, 20);
  const quantity = randomInteger(2, 5);
  const fruitQuestion = `One ${fruit.slice(0, -1)} costs ₹${unitPrice}. How much do ${quantity} ${fruit} cost?`;
  const start = randomInteger(2, 12);
  const difference = randomInteger(2, 9);
  const pattern = Array.from({ length: 4 }, (_, index) => start + difference * index);

  return {
    questions: [
      arithmeticQuestion,
      fruitQuestion,
      `What number comes next: ${pattern.join(", ")}, …?`,
    ],
    answers: [
      String(arithmeticAnswer),
      String(unitPrice * quantity),
      String(start + difference * 4),
    ],
  };
}

function randomInteger(minimum: number, maximum: number): number {
  return Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
}

function seasonForMonth(month: number): string {
  if (month >= 3 && month <= 5) return "Summer";
  if (month >= 6 && month <= 9) return "Monsoon";
  if (month >= 10 && month <= 11) return "Autumn";
  if (month === 12 || month === 1) return "Winter";
  return "Spring";
}

function makeScreens(proverb: string, letter: string, reasoningQuestions: string[]): Screen[] {
  return screens.map((screen) => {
    if (screen.kind === "sentence")
      return { ...screen, question: `Please type this sentence exactly: “${proverb}.”` };
    if (screen.kind === "letter")
      return {
        ...screen,
        question: `In 60 seconds, name as many words as you can that start with the letter ${letter}. No names of people or places.`,
      };
    if (screen.kind === "reasoning") {
      return {
        ...screen,
        question: reasoningQuestions[Number(screen.id.slice(-1)) - 1] ?? screen.question,
      };
    }
    return screen;
  });
}

function CognitiveActivitiesPage() {
  const navigate = useNavigate();
  const [session, setSession] = useActivitySession();
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(session.cognitiveScreenIndex ?? 0, screens.length - 1)),
  );
  const [activityScreens, setActivityScreens] = useState(screens);
  const [scoring, setScoring] = useState(false);
  const screen = activityScreens[index] ?? screens[0];
  const answers = session.cognitiveAnswers;

  useEffect(() => {
    const current = sessionStore.get();
    const generated =
      current.reasoningQuestions.length === 3 && current.reasoningAnswers.length === 3
        ? { questions: current.reasoningQuestions, answers: current.reasoningAnswers }
        : makeReasoningQuestions();
    const proverb = current.cognitiveAnswers["sentencePrompt"] || randomItem(proverbs);
    const letter = current.cognitiveAnswers["letter"] || randomItem(Array.from(letters));
    setActivityScreens(makeScreens(proverb, letter, generated.questions));
    setSession({
      cognitiveWords: current.cognitiveWords.length === 3 ? current.cognitiveWords : pickWords(3),
      reasoningAnswers: generated.answers,
      reasoningQuestions: generated.questions,
      cognitiveAnswers: { ...current.cognitiveAnswers, sentencePrompt: proverb, letter },
    });
  }, [setSession]);

  const setAnswer = (key: string, value: string) => {
    setSession((current) => ({ cognitiveAnswers: { ...current.cognitiveAnswers, [key]: value } }));
  };

  if (!screen) return null;

  const isAnswered = (() => {
    if (screen.kind === "choice" || screen.kind === "text" || screen.kind === "reasoning")
      return Boolean(answers[screen.id]?.trim());
    if (screen.kind === "serial") return serialKeys.every((key) => Boolean(answers[key]?.trim()));
    if (screen.kind === "words") return session.cognitiveWords.length === 3;
    if (screen.kind === "letter") return answers["letterDone"] === "true";
    if (screen.kind === "animal") return answers["animalDone"] === "true";
    if (screen.kind === "recall")
      return [1, 2, 3].every((number) => Boolean(answers[`recall${number}`]?.trim()));
    if (screen.kind === "sentence") return Boolean(answers["sentence"]?.trim());
    return true;
  })();

  const advance = async () => {
    if (!isAnswered || scoring) return;
    if (screen.kind === "reasoning" && screen.id === "reasoning3") {
      setScoring(true);
      const scored = await scoreCognitiveWithAI(answers, session);
      const details = scored.details;
      const cognitiveScore = scored.score;
      setScoring(false);
      setSession({
        cognitiveDetails: details,
        cognitive_score: cognitiveScore,
        scores: { ...sessionStore.get().scores, cognitive: cognitiveScore },
      });
    }
    const nextIndex = Math.min(index + 1, activityScreens.length - 1);
    setIndex(nextIndex);
    setSession({ cognitiveScreenIndex: nextIndex });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    const previousIndex = Math.max(0, index - 1);
    setIndex(previousIndex);
    setSession({ cognitiveScreenIndex: previousIndex });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (screen.kind === "complete") {
    return (
      <section className="mx-auto max-w-3xl space-y-6 rounded-lg border border-border bg-card p-6 md:p-10">
        <h1 className="font-display text-2xl font-semibold leading-snug md:text-3xl">
          Well done, that part is complete
        </h1>
        <Button
          size="lg"
          onClick={() => {
            setSession({ cognitiveScreenIndex: 0 });
            navigate({ to: "/activities/memory" });
          }}
        >
          Continue
        </Button>
      </section>
    );
  }

  const progress = ((index + 1) / activityScreens.length) * 100;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="font-medium">Thinking activities</p>
          <p className="text-muted-foreground">{screen.section}</p>
        </div>
        <Progress
          value={progress}
          aria-label={`Activity ${index + 1} of ${activityScreens.length}`}
        />
      </div>
      <section
        className="space-y-6 rounded-lg border border-border bg-card p-6 md:p-10"
        aria-labelledby="activity-question"
      >
        <div>
          <p className="text-sm font-medium text-muted-foreground">{screen.section}</p>
          <h1
            id="activity-question"
            className="mt-2 font-display text-2xl font-semibold leading-snug md:text-3xl"
          >
            {screen.kind === "reasoning"
              ? session.reasoningQuestions[Number(screen.id.slice(-1)) - 1]
              : screen.question}
          </h1>
        </div>
        <ScreenContent screen={screen} session={session} answers={answers} setAnswer={setAnswer} />
        {scoring && (
          <p role="status" className="text-sm text-muted-foreground">
            Scoring your answers…
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="lg" variant="outline" onClick={goBack} disabled={index === 0}>
            <ArrowLeft aria-hidden="true" /> Back
          </Button>
          <Button type="button" size="lg" onClick={advance} disabled={!isAnswered || scoring}>
            {scoring ? "Scoring your answers…" : "Continue"} <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </section>
    </div>
  );
}

function ScreenContent({
  screen,
  session,
  answers,
  setAnswer,
}: {
  screen: Exclude<Screen, { kind: "complete" }>;
  session: ActivitySession;
  answers: Record<string, string>;
  setAnswer: (key: string, value: string) => void;
}) {
  if (screen.kind === "choice") {
    return (
      <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label={screen.section}>
        {screen.options.map((option) => (
          <Button
            key={option}
            type="button"
            size="lg"
            variant={answers[screen.id] === option ? "secondary" : "outline"}
            className="h-auto min-h-12 whitespace-normal py-3"
            onClick={() => setAnswer(screen.id, option)}
          >
            {option}
          </Button>
        ))}
      </div>
    );
  }
  if (screen.kind === "text") {
    return (
      <AnswerField
        label={screen.label}
        value={answers[screen.id] ?? ""}
        onChange={(value) =>
          setAnswer(screen.id, screen.numeric ? value.replace(/[^\d]/g, "").slice(0, 4) : value)
        }
        numeric={screen.numeric ?? false}
      />
    );
  }
  if (screen.kind === "intro")
    return <p className="text-lg text-muted-foreground">{screen.body}</p>;
  if (screen.kind === "serial") {
    return (
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {serialKeys.map((key, position) => (
          <li key={key} className="space-y-2">
            <label htmlFor={key} className="block text-center text-sm text-muted-foreground">
              Answer {position + 1}
            </label>
            <Input
              id={key}
              value={answers[key] ?? ""}
              inputMode="numeric"
              autoComplete="off"
              onChange={(event) =>
                setAnswer(key, event.target.value.replace(/[^\d]/g, "").slice(0, 3))
              }
              className="h-14 text-center text-2xl tabular-nums"
            />
          </li>
        ))}
      </ol>
    );
  }
  if (screen.kind === "words") {
    return (
      <ul className="grid gap-4 sm:grid-cols-3" aria-label="Words to remember">
        {session.cognitiveWords.map((word) => (
          <li
            key={word}
            className="grid min-h-24 place-items-center rounded-lg border border-border bg-muted/50 p-5 font-display text-2xl font-semibold capitalize"
          >
            {word}
          </li>
        ))}
      </ul>
    );
  }
  if (screen.kind === "sentence") {
    return (
      <AnswerField
        label="Your sentence"
        value={answers["sentence"] ?? ""}
        onChange={(value) => setAnswer("sentence", value)}
      />
    );
  }
  if (screen.kind === "letter" || screen.kind === "animal") {
    const letterActivity = screen.kind === "letter";
    const key = letterActivity ? "letterWords" : "animalWords";
    const doneKey = letterActivity ? "letterDone" : "animalDone";
    return (
      <FluencyActivity
        key={screen.id}
        value={answers[key] ?? ""}
        onChange={(value) => setAnswer(key, value)}
        finished={answers[doneKey] === "true"}
        onFinish={() => setAnswer(doneKey, "true")}
        onSkip={() => setAnswer(doneKey, "true")}
      />
    );
  }
  if (screen.kind === "recall") {
    return (
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((number) => (
          <AnswerField
            key={number}
            label={`Word ${number}`}
            value={answers[`recall${number}`] ?? ""}
            onChange={(value) => setAnswer(`recall${number}`, value)}
          />
        ))}
      </div>
    );
  }
  if (screen.kind === "reasoning") {
    const position = Number(screen.id.slice(-1));
    return (
      <AnswerField
        label="Your answer"
        value={answers[screen.id] ?? ""}
        onChange={(value) => setAnswer(screen.id, value)}
        numeric={position === 1 || position === 2 || position === 3}
      />
    );
  }
  return null;
}

function AnswerField({
  label,
  value,
  onChange,
  numeric = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
}) {
  const id = `answer-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <div className="space-y-3">
      <label htmlFor={id} className="text-base font-medium">
        {label}
      </label>
      <div className="flex flex-wrap gap-3">
        <Input
          id={id}
          value={value}
          onChange={(event) =>
            onChange(numeric ? event.target.value.replace(/[^\d]/g, "") : event.target.value)
          }
          inputMode={numeric ? "numeric" : "text"}
          autoComplete="off"
          className="h-14 min-w-0 flex-1 text-lg"
        />
        {!numeric && <SpeechInputButton onTranscript={onChange} />}
      </div>
    </div>
  );
}

function FluencyActivity({
  value,
  onChange,
  finished,
  onFinish,
  onSkip,
}: {
  value: string;
  onChange: (value: string) => void;
  finished: boolean;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const [started, setStarted] = useState(false);
  const words = value.split(/[\s,;]+/).filter(Boolean);
  return (
    <div className="space-y-6">
      {!started ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="lg" onClick={() => setStarted(true)}>
            Start
          </Button>
          <Button type="button" variant="ghost" onClick={onSkip}>
            Skip this exercise
          </Button>
        </div>
      ) : (
        <>
          <div className="flex justify-center">
            <TimerRing seconds={60} running={!finished} onDone={onFinish} />
          </div>
          <WordChipsField
            value={words}
            onChange={(next) => onChange(next.join(", "))}
            disabled={finished}
            label="Your words"
          />
          {!finished && (
            <Button type="button" variant="ghost" onClick={onSkip}>
              Skip this exercise
            </Button>
          )}
        </>
      )}
    </div>
  );
}
