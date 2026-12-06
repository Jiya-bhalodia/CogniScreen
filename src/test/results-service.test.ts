import { describe, expect, it, beforeEach } from "vitest";
import { localResultsService } from "@/lib/services/resultsService";

describe("resultsService", () => {
  beforeEach(() => localStorage.clear());
  it("stores scores as 0-100 integers", async () => {
    const r = await localResultsService.save({
      user_id: "u",
      cognitive_score: 140,
      memory_score: -5,
      speech_score: 72.6,
      transcript: "",
      details: {},
    });
    expect([r.cognitive_score, r.memory_score, r.speech_score]).toEqual([100, 0, 73]);
  });
  it("saves, lists, gets and removes", async () => {
    const r = await localResultsService.save({
      user_id: "u",
      cognitive_score: 50,
      memory_score: 50,
      speech_score: 50,
      transcript: "",
      details: {},
    });
    expect((await localResultsService.list()).length).toBe(1);
    expect((await localResultsService.get(r.id))?.id).toBe(r.id);
    await localResultsService.remove(r.id);
    expect(await localResultsService.list()).toEqual([]);
  });
});
