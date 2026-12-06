import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { objects } from "@/data/objects";
import { sessionStore } from "@/lib/activity-session";
import { resultsService } from "@/lib/services/resultsService";

const { navigate } = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => navigate,
  Link: ({ children }: { children: ReactNode }) => <a>{children}</a>,
}));
vi.mock("@/lib/services/authService", () => ({
  authService: { currentUserId: async () => "memory-flow-test-user" },
}));
import { Route as StudyRoute } from "@/routes/_authenticated.activities.memory.index";
import { Route as ActivitiesRoute } from "@/routes/_authenticated.activities.index";
import { Route as RecallRoute } from "@/routes/_authenticated.activities.memory.recall";
import { Route as SpeechRoute } from "@/routes/_authenticated.activities.speech";
import { Route as DelayedRoute } from "@/routes/_authenticated.activities.delayed-recall";
import { Route as ResultsRoute } from "@/routes/_authenticated.activities.results";

const Study = StudyRoute.options.component as ComponentType;
const Activities = ActivitiesRoute.options.component as ComponentType;
const Recall = RecallRoute.options.component as ComponentType;
const Speech = SpeechRoute.options.component as ComponentType;
const Delayed = DelayedRoute.options.component as ComponentType;
const Results = ResultsRoute.options.component as ComponentType;

beforeEach(() => {
  localStorage.clear();
  sessionStore.reset();
  navigate.mockClear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function pick(ids: string[]) {
  for (const id of ids) {
    const object = objects.find((item) => item.id === id);
    if (!object) throw new Error(`Missing object ${id}`);
    fireEvent.click(screen.getByRole("button", { name: object.label }));
  }
}

describe("connected visual memory flow", () => {
  it("runs study, recall, speaking, delayed recall and saves the averaged score once", async () => {
    vi.useFakeTimers();
    const study = render(<Study />);
    expect(sessionStore.get().memoryTargets).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    study.unmount();
    render(<Study />);
    expect(screen.getByRole("timer")).toHaveAttribute("aria-label", "20 seconds remaining");
    for (let second = 0; second < 20; second += 1)
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/activities/memory/recall" });
    cleanup();
    vi.useRealTimers();

    render(<Recall />);
    pick(sessionStore.get().memoryTargets);
    const distractor = sessionStore
      .get()
      .recallOptions.find((id) => !sessionStore.get().memoryTargets.includes(id));
    if (!distractor) throw new Error("Missing distractor");
    pick([distractor]);
    expect(sessionStore.get().recallSelection).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(sessionStore.get().recallScore).toBe(100);
    expect(sessionStore.get().delayedOptions).toHaveLength(10);
    expect(navigate).toHaveBeenLastCalledWith({ to: "/activities/speech" });
    cleanup();

    render(<Speech />);
    const typeInstead = screen.queryByRole("button", { name: "Type instead" });
    if (typeInstead) fireEvent.click(typeInstead);
    const input = screen.getByRole("textbox", { name: "Your answer" });
    fireEvent.change(input, { target: { value: "I spoke about my day in detail" } });
    fireEvent.click(screen.getByRole("button", { name: "Analyse" }));
    await waitFor(
      () =>
        expect(sessionStore.get().speechResult?.transcript).toBe("I spoke about my day in detail"),
      { timeout: 2000 },
    );
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/activities/delayed-recall" });
    cleanup();

    render(<Delayed />);
    pick(sessionStore.get().memoryTargets.slice(0, 3));
    fireEvent.click(screen.getByRole("button", { name: "Check my choices" }));
    expect(sessionStore.get().delayedScore).toBe(60);
    expect(sessionStore.get().scores.memory).toBe(80);
    const persisted = JSON.parse(localStorage.getItem("cogniscreen-activity-session") ?? "{}");
    expect(persisted.delayedSubmitted).toBe(true);
    expect(persisted.scores.memory).toBe(80);
    fireEvent.click(screen.getByRole("button", { name: "See my results" }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/activities/results" });
    cleanup();

    render(<Results />);
    await waitFor(() => expect(sessionStore.get().savedResultId).not.toBeNull());
    expect(screen.getAllByText("Speaking").length).toBeGreaterThan(0);
    expect(screen.getByText("I spoke about my day in detail")).toBeInTheDocument();
    let saved = await resultsService.list();
    expect(saved).toHaveLength(1);
    expect(saved[0]?.memory_score).toBe(80);
    expect(saved[0]?.speech_score).toBeGreaterThan(0);
    expect(saved[0]?.user_id).toBe("memory-flow-test-user");
    expect(saved[0]?.transcript).toBe("I spoke about my day in detail");
    expect(saved[0]?.details["recallScore"]).toBe(100);
    expect(saved[0]?.details["delayedScore"]).toBe(60);
    cleanup();
    render(<Results />);
    saved = await resultsService.list();
    expect(saved).toHaveLength(1);
  });

  it("saves one result and shows the skipped-speaking state", async () => {
    sessionStore.set({
      scores: { cognitive: 72, memory: 80, speech: null },
      speechResult: null,
      speechSkipped: true,
      startedAt: new Date().toISOString(),
      delayedSubmitted: true,
    });

    render(<Results />);
    await waitFor(() => expect(screen.getByText("Speaking activity skipped")).toBeInTheDocument());
    const saved = await resultsService.list();
    expect(saved).toHaveLength(1);
    expect(saved[0]?.cognitive_score).toBe(72);
    expect(saved[0]?.memory_score).toBe(80);
    expect(saved[0]?.details["speechSkipped"]).toBe(true);
    expect(saved[0]?.user_id).toBe("memory-flow-test-user");
  });

  it("resumes at Speaking when thinking and visual memory are complete", () => {
    sessionStore.set({
      scores: { cognitive: 80, memory: null, speech: null },
      memoryTargets: ["apple", "book", "cup", "key", "umbrella"],
      recallSubmitted: true,
      speechResult: null,
      speechSkipped: false,
    });

    render(<Activities />);
    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/activities/speech" });
  });

  it("shows a completed Speaking result even when a stale skip flag is present", async () => {
    sessionStore.set({
      scores: { cognitive: 80, memory: 80, speech: 72 },
      speechResult: {
        transcript: "A completed response",
        score: 72,
        feedback: "A good response.",
        word_count: 3,
        unique_words: 3,
        markers: null,
      },
      speechSkipped: true,
      startedAt: new Date().toISOString(),
      delayedSubmitted: true,
    });

    render(<Results />);
    await waitFor(() => expect(sessionStore.get().savedResultId).not.toBeNull());
    expect(screen.getAllByText("Speaking").length).toBeGreaterThan(0);
    expect(screen.getByText("A completed response")).toBeInTheDocument();
    expect(screen.queryByText("Speaking activity skipped")).not.toBeInTheDocument();
  });

  it("shows Speaking activity skipped only when there is no Speaking result", () => {
    sessionStore.set({
      scores: { cognitive: 80, memory: 80, speech: null },
      speechResult: null,
      speechSkipped: true,
      startedAt: new Date().toISOString(),
      delayedSubmitted: true,
    });

    render(<Results />);
    expect(screen.getByText("Speaking activity skipped")).toBeInTheDocument();
    expect(screen.queryByText("View speech transcript")).not.toBeInTheDocument();
  });

  it("resets a completed session when Begin is pressed", () => {
    sessionStore.set({
      scores: { cognitive: 80, memory: 80, speech: 72 },
      memoryTargets: ["apple", "book", "cup", "key", "umbrella"],
      recallSubmitted: true,
      speechResult: {
        transcript: "A completed response",
        score: 72,
        feedback: "A good response.",
        word_count: 3,
        unique_words: 3,
        markers: null,
      },
      delayedSubmitted: true,
      startedAt: new Date().toISOString(),
    });

    render(<Activities />);
    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    expect(navigate).toHaveBeenLastCalledWith({ to: "/activities/cognitive" });
    expect(sessionStore.get().scores).toEqual({ cognitive: null, memory: null, speech: null });
    expect(sessionStore.get().speechResult).toBeNull();
  });
});
