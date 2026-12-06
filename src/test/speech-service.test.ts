import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({ auth: { getSession } }),
}));

import { speechService } from "@/lib/services/speechService";

const validResult = {
  transcript: "Hello there",
  feedback: "Speech sounded steady.",
  score: 88,
  word_count: 2,
  unique_words: 2,
  markers: {
    speech_rate: 120,
    long_pauses: 0,
    repetitions: 0,
    filler_words: 0,
    avg_pause: 0,
    total_pauses: 0,
  },
};

beforeEach(() => {
  getSession.mockResolvedValue({ data: { session: { access_token: "current-token" } }, error: null });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("speech service audio analysis", () => {
  it("sends supported audio with the current token and validates the result shape", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(validResult));
    vi.stubGlobal("fetch", fetchMock);
    const result = await speechService.analyze(new Blob(["audio"], { type: "audio/webm;codecs=opus" }));

    expect(result).toEqual(validResult);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/speech");
    expect(request.headers).toEqual({ Authorization: "Bearer current-token" });
    expect((request.body as FormData).get("audio")).toBeInstanceOf(File);
    expect(((request.body as FormData).get("audio") as File).name).toBe("recording.webm");
  });

  it("rejects missing, empty and unsupported audio before making a request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(speechService.analyze(new Blob([], { type: "audio/webm" }))).rejects.toThrow(/No audio/);
    await expect(speechService.analyze(new Blob(["x"], { type: "audio/aac" }))).rejects.toThrow(/format isn't supported/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports missing or expired authentication clearly", async () => {
    vi.stubGlobal("fetch", vi.fn());
    getSession.mockResolvedValueOnce({ data: { session: null }, error: null });
    await expect(speechService.analyze(new Blob(["x"], { type: "audio/webm" }))).rejects.toThrow(/sign in again/);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "Unauthorized" }, { status: 401 })));
    await expect(speechService.analyze(new Blob(["x"], { type: "audio/webm" }))).rejects.toThrow(/session expired/i);
  });

  it("maps server validation, no-speech, size, rate-limit and network errors", async () => {
    const audio = new Blob(["x"], { type: "audio/webm" });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ error: "No speech detected" }, { status: 422 }))
      .mockResolvedValueOnce(Response.json({ error: "Audio file is too large" }, { status: 413 }))
      .mockResolvedValueOnce(Response.json({ error: "Rate limit exceeded" }, { status: 429 }))
      .mockRejectedValueOnce(new TypeError("offline"));
    vi.stubGlobal("fetch", fetchMock);

    await expect(speechService.analyze(audio)).rejects.toThrow(/No speech detected/);
    await expect(speechService.analyze(audio)).rejects.toThrow(/too large/);
    await expect(speechService.analyze(audio)).rejects.toThrow(/recording limit/);
    await expect(speechService.analyze(audio)).rejects.toThrow(/could not be reached/);
  });

  it("rejects malformed successful responses rather than returning invalid data", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ transcript: "Only a transcript" })));
    await expect(speechService.analyze(new Blob(["x"], { type: "audio/webm" }))).rejects.toThrow(/incomplete speech analysis/);
  });
});
