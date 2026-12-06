import { beforeEach, describe, expect, it } from "vitest";
import {
  addLifeMemory,
  deleteLifeMemory,
  lifeStoryQuery,
  saveLifeStory,
  updateLifeMemory,
} from "@/services/care";

const user = { id: "life-story-test-user", name: "Maya", email: "maya@example.com" };

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem(
    "cogniscreen-local-accounts",
    JSON.stringify([
      {
        ...user,
        salt: "salt",
        passwordHash: "hash",
        onboarded: true,
        role: null,
        accountType: null,
        organization: null,
      },
    ]),
  );
  localStorage.setItem(
    "cogniscreen-local-session",
    JSON.stringify({ id: user.id, name: user.name, email: user.email }),
  );
});

describe("life story persistence", () => {
  it("saves, reloads, edits and deletes a memory for the current user", async () => {
    await saveLifeStory({ preferredName: "Mum", routines: "Tea at four" });
    const added = await addLifeMemory({ title: "Cornwall", story: "A summer by the sea" });
    const id = added.memories[0]?.id;
    expect(id).toBeTruthy();

    if (!lifeStoryQuery.queryFn) throw new Error("Life-story query function is missing");
    const reloaded = await lifeStoryQuery.queryFn({ queryKey: lifeStoryQuery.queryKey } as never);
    expect(reloaded.preferredName).toBe("Mum");
    expect(reloaded.memories[0]?.story).toBe("A summer by the sea");

    const edited = await updateLifeMemory(id as string, {
      title: "Cornwall holidays",
      story: "A favourite summer by the sea",
    });
    expect(edited.memories[0]?.title).toBe("Cornwall holidays");
    expect(edited.memories[0]?.story).toBe("A favourite summer by the sea");

    const deleted = await deleteLifeMemory(id as string);
    expect(deleted.memories).toHaveLength(0);
  });
});
