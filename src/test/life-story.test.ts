import { beforeEach, describe, expect, it, vi } from "vitest";

const mockDb = vi.hoisted(() => {
  const state: Record<string, any[]> = {
    profiles: [],
    tasks: [],
    observations: [],
    handovers: [],
    contacts: [],
    care_documents: [],
    connections: [],
  };
  const user = {
    id: "life-story-test-user",
    email: "maya@example.com",
    user_metadata: { name: "Maya" },
  };
  function from(table: string) {
    let action = "select",
      payload: any;
    const filters: Array<[string, any]> = [];
    let inFilter: [string, any[]] | null = null,
      one = false;
    const builder: any = {
      select() {
        return builder;
      },
      order() {
        return builder;
      },
      eq(key: string, value: any) {
        filters.push([key, value]);
        return builder;
      },
      neq(key: string, value: any) {
        filters.push([key, { neq: value }]);
        return builder;
      },
      in(key: string, values: any[]) {
        inFilter = [key, values];
        return builder;
      },
      maybeSingle() {
        one = true;
        return builder;
      },
      single() {
        one = true;
        return builder;
      },
      insert(value: any) {
        action = "insert";
        payload = value;
        return builder;
      },
      upsert(value: any) {
        action = "upsert";
        payload = value;
        return builder;
      },
      update(value: any) {
        action = "update";
        payload = value;
        return builder;
      },
      delete() {
        action = "delete";
        return builder;
      },
      then(resolve: (value: any) => any, reject: (error: any) => any) {
        try {
          const rows = state[table] ?? (state[table] = []);
          const matches = (row: any) =>
            filters.every(([key, value]) =>
              value && typeof value === "object" && "neq" in value
                ? row[key] !== value.neq
                : row[key] === value,
            ) &&
            (!inFilter || inFilter[1].includes(row[inFilter[0]]));
          let data: any = null;
          if (action === "select") {
            data = rows.filter(matches);
            if (one) data = data[0] ?? null;
          } else if (action === "delete") state[table] = rows.filter((row) => !matches(row));
          else if (action === "insert") {
            data = Array.isArray(payload) ? payload : [payload];
            rows.push(...data);
          } else if (action === "upsert") {
            for (const row of Array.isArray(payload) ? payload : [payload]) {
              const index = rows.findIndex(
                (existing) => existing.user_id === row.user_id && existing.kind === row.kind,
              );
              if (index < 0) rows.push(row);
              else rows[index] = row;
            }
            data = payload;
          } else if (action === "update")
            for (const row of rows.filter(matches)) Object.assign(row, payload);
          return Promise.resolve(resolve({ data, error: null }));
        } catch (error) {
          return Promise.resolve(reject(error));
        }
      },
    };
    return builder;
  }
  return {
    state,
    from,
    auth: {
      getSession: async () => ({ data: { session: { user } }, error: null }),
      getUser: async () => ({ data: { user }, error: null }),
    },
    reset() {
      for (const key of Object.keys(state)) state[key] = [];
    },
  };
});

vi.mock("@/lib/supabase", () => ({ getSupabase: () => mockDb }));
import {
  addLifeMemory,
  deleteLifeMemory,
  lifeStoryQuery,
  saveLifeStory,
  updateLifeMemory,
} from "@/services/care";
beforeEach(() => mockDb.reset());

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
