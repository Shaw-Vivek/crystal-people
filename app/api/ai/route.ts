type CoachRequest = { mode: "coach"; scores: { outputQuality: number; attendance: number; teamwork: number }; comment: string };
type TrendRequest = { mode: "trend"; reviews: Array<{ review_month: string; output_quality: number; attendance: number; teamwork: number; comment: string }> };

const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const apiKey = process.env.GEMINI_API_KEY;

function jsonFromText(text: string): unknown {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

async function generate(prompt: string): Promise<unknown> {
  if (!apiKey) throw new Error("Gemini is not configured. Add GEMINI_API_KEY to .env.local.");
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.35 },
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(detail?.error?.message || `Gemini request failed (${response.status}).`);
  }
  const payload = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("");
  if (!text) throw new Error("Gemini returned an empty response. Please try again.");
  return jsonFromText(text);
}

function validCoach(value: unknown): value is { flags: string[]; rewrittenComment: string; tips: string[] } {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  return Array.isArray(result.flags) && result.flags.every((item) => typeof item === "string")
    && typeof result.rewrittenComment === "string" && Array.isArray(result.tips)
    && result.tips.every((item) => typeof item === "string");
}

function validTrend(value: unknown): value is { narrative: string; strengths: string[]; watchouts: string[]; actions: string[] } {
  if (!value || typeof value !== "object") return false;
  const result = value as Record<string, unknown>;
  return typeof result.narrative === "string"
    && [result.strengths, result.watchouts, result.actions].every((items) => Array.isArray(items) && items.length <= 3 && items.every((item) => typeof item === "string"));
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as CoachRequest | TrendRequest;
    if (body.mode === "coach") {
      if (!body.scores || [body.scores.outputQuality, body.scores.attendance, body.scores.teamwork].some((score) => !Number.isInteger(score) || score < 1 || score > 5) || typeof body.comment !== "string" || body.comment.trim().length < 3 || body.comment.length > 1200) {
        return Response.json({ error: "Add a short feedback comment and valid scores from 1 to 5." }, { status: 400 });
      }
      const result = await generate(`You are a private, constructive writing coach helping a manager improve monthly employee feedback. Do not invent examples or infer protected traits. Compare the ratings with the manager's comment, flag mismatches gently, then rewrite the comment to be specific, kind, actionable, and faithful to the original facts. Return JSON only in this exact shape: {"flags":["..."],"rewrittenComment":"...","tips":["...","...","..."]}. Scores are out of 5: Output Quality ${body.scores.outputQuality}, Attendance ${body.scores.attendance}, Teamwork ${body.scores.teamwork}. Manager comment: ${JSON.stringify(body.comment.trim())}`);
      if (!validCoach(result)) return Response.json({ error: "The coach returned an unexpected result. Please try again." }, { status: 502 });
      return Response.json(result);
    }
    if (body.mode === "trend") {
      if (!Array.isArray(body.reviews) || body.reviews.length < 1 || body.reviews.length > 3 || body.reviews.some((review) => typeof review.comment !== "string" || [review.output_quality, review.attendance, review.teamwork].some((score) => !Number.isInteger(score) || score < 1 || score > 5))) {
        return Response.json({ error: "At least one valid monthly check-in is needed for a reflection." }, { status: 400 });
      }
      const result = await generate(`Summarize these monthly performance check-ins for the employee in plain, supportive English. Be honest about mixed trends; don't invent facts or diagnoses. Return JSON only: {"narrative":"...","strengths":["..."],"watchouts":["..."],"actions":["..."]}. Keep each list to at most three concise items, with concrete, doable actions. Data: ${JSON.stringify(body.reviews)}`);
      if (!validTrend(result)) return Response.json({ error: "The trend summary returned an unexpected result. Please try again." }, { status: 502 });
      return Response.json(result);
    }
    return Response.json({ error: "Choose a supported AI action." }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The AI service is temporarily unavailable.";
    return Response.json({ error: message }, { status: 502 });
  }
}
