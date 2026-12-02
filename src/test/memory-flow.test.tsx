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
import { Route as RecallRoute } from "@/routes/_authenticated.activities.memory.recall";
import { Route as SpeechRoute } from "@/routes/_authenticated.activities.speech";
import { Route as DelayedRoute } from "@/routes/_authenticated.activities.delayed-recall";
import { Route as ResultsRoute } from "@/routes/_authenticated.activities.results";

const Study = StudyRoute.options.component as ComponentType;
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
    let saved = await resultsService.list();
    expect(saved).toHaveLength(1);
    expect(saved[0]?.memory_score).toBe(80);
    expect(saved[0]?.details["recallScore"]).toBe(100);
    expect(saved[0]?.details["delayedScore"]).toBe(60);
    cleanup();
    render(<Results />);
    saved = await resultsService.list();
    expect(saved).toHaveLength(1);
  });
});
