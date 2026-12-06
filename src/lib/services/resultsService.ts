import { getSupabase } from "@/lib/supabase";
export interface ActivityResult {
  id: string;
  user_id: string;
  cognitive_score: number;
  memory_score: number;
  speech_score: number;
  transcript: string;
  details: Record<string, unknown>;
  timestamp: string;
}
export interface ResultsService {
  save(
    result: Omit<ActivityResult, "id" | "timestamp"> &
      Partial<Pick<ActivityResult, "id" | "timestamp">>,
  ): Promise<ActivityResult>;
  list(): Promise<ActivityResult[]>;
  get(id: string): Promise<ActivityResult | null>;
  remove(id: string): Promise<void>;
}
export const clampScore = (n: number) =>
  Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)));
export function mapActivityResult(row: any): ActivityResult {
  return {
    id: row.id,
    user_id: row.user_id,
    cognitive_score: row.cognitive_score,
    memory_score: row.memory_score,
    speech_score: row.speech_score ?? 0,
    transcript: row.transcript ?? "",
    details: row.details ?? {},
    timestamp: row.created_at,
  };
}
export const resultsService: ResultsService = {
  async save(input) {
    const {
      data: { user },
      error: authError,
    } = await getSupabase().auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error("Please sign in again.");
    const row = {
      user_id: user.id,
      cognitive_score: clampScore(input.cognitive_score),
      memory_score: clampScore(input.memory_score),
      speech_score:
        input.details?.["speechSkipped"] === true ? null : clampScore(input.speech_score),
      transcript: input.transcript ?? "",
      details: input.details ?? {},
      ...(input.id ? { id: input.id } : {}),
      ...(input.timestamp ? { created_at: input.timestamp } : {}),
    };
    const { data, error } = await getSupabase()
      .from("activity_results")
      .insert(row)
      .select("*")
      .single();
    if (error) throw error;
    return mapActivityResult(data);
  },
  async list() {
    const { data, error } = await getSupabase()
      .from("activity_results")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map(mapActivityResult);
  },
  async get(id) {
    const { data, error } = await getSupabase()
      .from("activity_results")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapActivityResult(data) : null;
  },
  async remove(id) {
    const { error } = await getSupabase().from("activity_results").delete().eq("id", id);
    if (error) throw error;
  },
};
export const localResultsService = resultsService;
