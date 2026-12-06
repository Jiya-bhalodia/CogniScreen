import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const hits = new Map<string, number[]>();
export function computeSpeechMarkers(
  words: { word: string; start: number; end: number }[],
  text: string,
) {
  const tokens = words.map((w) => w.word.toLowerCase().replace(/[^a-z]/g, ""));
  const gaps = words.slice(1).map((w, i) => Math.max(0, w.start - (words[i]?.end ?? w.start)));
  const pauses = gaps.filter((g) => g > 0.5);
  let repetitions = 0;
  for (let i = 1; i < tokens.length; i++)
    if (tokens[i] === tokens[i - 1] && (gaps[i - 1] ?? 2) < 1) repetitions++;
  const fillers = (
    text
      .toLowerCase()
      .match(
        /\b(uh|um|uhh|umm|hmm|er|erm|ah|ahh)\b|\b(you know|i mean|kind of|sort of|i guess|you see)\b/g,
      ) ?? []
  ).length;
  const span = words.length ? words.at(-1)!.end - words[0]!.start : 0;
  const uniq = new Set(tokens.filter(Boolean));
  let score = 100;
  const rate = span > 0 ? Math.round((words.length / span) * 60) : 0;
  const long = pauses.filter((g) => g > 1.5).length;
  if (rate < 80) score -= 25;
  else if (rate < 110) score -= 12;
  if (long >= 4) score -= 25;
  else if (long >= 2) score -= 15;
  else if (long === 1) score -= 8;
  if (pauses.length >= 6) score -= 10;
  else if (pauses.length >= 3) score -= 5;
  if (repetitions >= 3) score -= 20;
  else if (repetitions) score -= 8;
  if (fillers >= 4 || fillers / Math.max(1, words.length) > 0.1) score -= 20;
  else if (fillers >= 2 || fillers / Math.max(1, words.length) > 0.05) score -= 8;
  const stop = new Set([
    "the",
    "a",
    "an",
    "and",
    "or",
    "but",
    "to",
    "of",
    "in",
    "on",
    "at",
    "for",
    "is",
    "it",
    "i",
    "you",
    "we",
    "they",
    "was",
    "were",
    "am",
    "are",
    "be",
    "this",
    "that",
    "with",
    "as",
    "so",
  ]);
  const counts = new Map<string, number>();
  for (const token of tokens)
    if (token && !stop.has(token)) counts.set(token, (counts.get(token) ?? 0) + 1);
  if ([...counts.values()].some((n) => n >= 3)) score -= 8;
  if (uniq.size / Math.max(1, words.length) < 0.55) score -= 10;
  if (words.length < 15) score -= 10;
  return {
    score: Math.max(0, score),
    word_count: words.length,
    unique_words: uniq.size,
    markers: {
      speech_rate: rate,
      long_pauses: long,
      repetitions,
      filler_words: fillers,
      avg_pause: pauses.length
        ? Number((pauses.reduce((a, b) => a + b, 0) / pauses.length).toFixed(2))
        : 0,
      total_pauses: pauses.length,
    },
  };
}
export async function handleSpeechPost(request: Request) {
  try {
    if (Number(request.headers.get("content-length") || 0) > 11 * 1024 * 1024)
      return Response.json({ error: "Audio file is too large" }, { status: 413 });
    const auth = request.headers.get("authorization") ?? "";
    const token = auth.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const supabaseUrl = process.env["SUPABASE_URL"];
    const supabaseKey = process.env["SUPABASE_ANON_KEY"];
    if (!supabaseUrl || !supabaseKey)
      return Response.json({ error: "Speech analysis is not configured." }, { status: 503 });
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data } = await supabase.auth.getUser(token);
    if (!data.user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const now = Date.now(),
      prev = (hits.get(data.user.id) ?? []).filter((t) => now - t < 3600000);
    if (prev.length >= 20) return Response.json({ error: "Rate limit exceeded" }, { status: 429 });
    hits.set(data.user.id, [...prev, now]);
    const form = await request.formData();
    const uploaded = form.get("audio");
    // Multipart File instances can come from a different runtime realm under
    // Nitro and test runners, so validate the file shape instead of instanceof.
    const audio =
      uploaded &&
      typeof uploaded === "object" &&
      "size" in uploaded &&
      "name" in uploaded &&
      "type" in uploaded
        ? (uploaded as File)
        : null;
    if (
      !audio ||
      audio.size === 0 ||
      !/[.](webm|ogg|mp4|wav)$/i.test(audio.name) ||
      ![
        "audio/webm",
        "audio/ogg",
        "application/ogg",
        "audio/mp4",
        "audio/wav",
        "audio/x-wav",
      ].includes(audio.type.toLowerCase().split(";")[0] ?? "")
    )
      return Response.json({ error: "Invalid audio file" }, { status: 400 });
    if (audio.size > 10 * 1024 * 1024)
      return Response.json({ error: "Audio file is too large" }, { status: 413 });
    const groqKey = process.env["GROQ_API_KEY"];
    if (!groqKey)
      return Response.json({ error: "Speech analysis is not configured." }, { status: 503 });
    const upstream = new FormData();
    upstream.set("file", audio);
    upstream.set("model", process.env["GROQ_STT_MODEL"] || "whisper-large-v3-turbo");
    upstream.set("response_format", "verbose_json");
    upstream.append("timestamp_granularities[]", "word");
    upstream.set("temperature", "0");
    const lang = String(form.get("lang") || "en");
    if (!/^[a-z]{2,3}(-[a-z]{2,8})?$/i.test(lang))
      return Response.json({ error: "Invalid language" }, { status: 400 });
    upstream.set("language", lang);
    upstream.set("prompt", "Umm, uh, so, you know, I was, I was going to the, uh, market.");
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${groqKey}` },
      body: upstream,
      signal: AbortSignal.timeout(30000),
    });
    if (res.status === 429)
      return Response.json({ error: "Speech service is busy. Please try again shortly." }, { status: 429 });
    if (!res.ok)
      return Response.json(
        { error: "Speech service is temporarily unavailable." },
        { status: 502 },
      );
    const result = (await res.json()) as {
      text?: string;
      words?: { word: string; start: number; end: number }[];
    };
    if (!result.text?.trim())
      return Response.json({ error: "No speech detected" }, { status: 422 });
    const metrics = computeSpeechMarkers(result.words ?? [], result.text);
    const feedback = metrics.markers.long_pauses
      ? "A few pauses were noticed. Background noise and the topic can affect these measures."
      : "Speech sounded steady in this recording. Background noise and the topic can affect these measures.";
    return Response.json({ transcript: result.text, feedback, ...metrics });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError")
      return Response.json(
        { error: "Speech service timed out. Please try again." },
        { status: 504 },
      );
    return Response.json(
      { error: "Unable to process the recording. Please try again or type instead." },
      { status: 500 },
    );
  }
}
export const Route = createFileRoute("/api/speech")({
  server: { handlers: { POST: ({ request }) => handleSpeechPost(request) } },
});
