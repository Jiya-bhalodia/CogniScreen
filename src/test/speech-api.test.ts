import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    auth: {
      getUser: async (token: string) => ({
        data: { user: token === "valid-token" ? { id: "speech-test-user" } : null },
      }),
    },
  }),
}));

import { handleSpeechPost } from "@/routes/api.speech";

class TestFormData {
  values = new Map<string, unknown>();
  set(key: string, value: unknown) { this.values.set(key, value); }
  append(key: string, value: unknown) { this.values.set(key, value); }
  get(key: string) { return this.values.get(key) ?? null; }
}

function speechRequest(token = "valid-token", file = new File(["audio"], "recording.webm", { type: "audio/webm" })) {
  const form = new FormData();
  form.set("audio", file);
  form.set("lang", "en");
  return {
    headers: new Headers({ Authorization: `Bearer ${token}` }),
    formData: async () => form,
  } as unknown as Request;
}

beforeEach(() => {
  vi.stubGlobal("FormData", TestFormData);
  vi.stubEnv("SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("SUPABASE_ANON_KEY", "test-anon-key");
  vi.stubEnv("GROQ_API_KEY", "server-only-test-key");
  vi.stubEnv("GROQ_STT_MODEL", "whisper-large-v3-turbo");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("speech analysis endpoint", () => {
  it("authenticates, forwards audio to Groq and returns the established result shape", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({ text: "Hello there today", words: [{ word: "Hello", start: 0, end: 0.4 }] }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const response = await handleSpeechPost(speechRequest());
    const responseText = await response.clone().text();
    const result = await response.json();

    expect(response.status, responseText).toBe(200);
    expect(result).toMatchObject({
      transcript: "Hello there today",
      feedback: expect.any(String),
      score: expect.any(Number),
      word_count: expect.any(Number),
      unique_words: expect.any(Number),
      markers: {
        speech_rate: expect.any(Number),
        long_pauses: expect.any(Number),
        repetitions: expect.any(Number),
        filler_words: expect.any(Number),
        avg_pause: expect.any(Number),
        total_pauses: expect.any(Number),
      },
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0]).toContain("api.groq.com/openai/v1/audio/transcriptions");
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).headers).toEqual({
      Authorization: "Bearer server-only-test-key",
    });
  });

  it("rejects unauthenticated, invalid and empty audio without calling Groq", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await handleSpeechPost(speechRequest("bad-token"))).status).toBe(401);
    expect((await handleSpeechPost(speechRequest("valid-token", new File([], "blank.webm", { type: "audio/webm" })))).status).toBe(400);
    expect((await handleSpeechPost(speechRequest("valid-token", new File(["audio"], "audio.aac", { type: "audio/aac" })))).status).toBe(400);
    expect((await handleSpeechPost(speechRequest("valid-token", new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.webm", { type: "audio/webm" })))).status).toBe(413);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns a specific no-speech response and maps upstream timeouts", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ text: "   ", words: [] }))
      .mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"));
    vi.stubGlobal("fetch", fetchMock);
    expect((await handleSpeechPost(speechRequest())).status).toBe(422);
    const timeout = await handleSpeechPost(speechRequest());
    expect(timeout.status).toBe(504);
    expect(await timeout.json()).toMatchObject({ error: expect.stringMatching(/timed out/i) });
  });
});
