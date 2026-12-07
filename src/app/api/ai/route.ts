import { PROVIDERS, type Provider } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface AiPayload {
  provider: Provider;
  model: string;
  apiKey: string;
  system: string;
  user: string;
}

interface AiResult {
  text?: string;
  error?: string;
}

function isProvider(value: unknown): value is Provider {
  return typeof value === "string" && (PROVIDERS as readonly string[]).includes(value);
}

function providerErrorMessage(status: number, data: unknown): string {
  const record = data as { error?: unknown } | null;
  const raw = record?.error;
  const apiMessage =
    typeof raw === "string"
      ? raw
      : typeof (raw as { message?: unknown } | undefined)?.message === "string"
        ? String((raw as { message: string }).message)
        : "";

  if (status === 401 || status === 403) return "Clé API refusée par le fournisseur. Vérifiez-la dans Réglages.";
  if (status === 404) return "Modèle introuvable chez le fournisseur. Vérifiez son nom dans Réglages.";
  if (status === 429) return "Limite de requêtes ou quota dépassé chez le fournisseur. Réessayez plus tard.";
  if (status === 400) return `Requête refusée par le fournisseur${apiMessage ? ` : ${apiMessage}` : "."}`;
  return `Erreur du fournisseur (${status})${apiMessage ? ` : ${apiMessage}` : "."}`;
}

async function callOpenAiCompatible(
  url: string,
  headers: Record<string, string>,
  payload: AiPayload,
): Promise<AiResult> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify({
      model: payload.model,
      messages: [
        { role: "system", content: payload.system },
        { role: "user", content: payload.user },
      ],
    }),
    signal: AbortSignal.timeout(55_000),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => null)) as
    | { choices?: Array<{ message?: { content?: unknown } }> }
    | null;
  if (!response.ok) return { error: providerErrorMessage(response.status, data) };
  const text = data?.choices?.[0]?.message?.content;
  return typeof text === "string" && text.trim() ? { text } : { error: "Le modèle n'a renvoyé aucun texte." };
}

async function callGemini(payload: AiPayload): Promise<AiResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(payload.model)}:generateContent`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": payload.apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: payload.system }] },
      contents: [{ role: "user", parts: [{ text: payload.user }] }],
      generationConfig: { temperature: 0.7 },
    }),
    signal: AbortSignal.timeout(55_000),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => null)) as
    | {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        promptFeedback?: { blockReason?: string };
      }
    | null;
  if (!response.ok) return { error: providerErrorMessage(response.status, data) };
  const text = (data?.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? "").join("");
  if (text.trim()) return { text };
  if (data?.promptFeedback?.blockReason) {
    return { error: "Requête bloquée par les filtres de sécurité de Gemini. Reformulez votre idée." };
  }
  return { error: "Le modèle n'a renvoyé aucun texte." };
}

async function dispatch(payload: AiPayload): Promise<AiResult> {
  if (payload.provider === "openai") {
    return callOpenAiCompatible(
      "https://api.openai.com/v1/chat/completions",
      { Authorization: `Bearer ${payload.apiKey}` },
      payload,
    );
  }
  if (payload.provider === "openrouter") {
    return callOpenAiCompatible(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        Authorization: `Bearer ${payload.apiKey}`,
        "HTTP-Referer": "https://atelier-prompts.local",
        "X-Title": "Atelier de prompts",
      },
      payload,
    );
  }
  return callGemini(payload);
}

export async function POST(request: Request) {
  let body: Partial<AiPayload>;
  try {
    body = (await request.json()) as Partial<AiPayload>;
  } catch {
    return Response.json({ error: "Requête invalide." }, { status: 400 });
  }

  if (
    !isProvider(body.provider) ||
    typeof body.model !== "string" ||
    !body.model.trim() ||
    typeof body.apiKey !== "string" ||
    !body.apiKey.trim() ||
    typeof body.system !== "string" ||
    typeof body.user !== "string"
  ) {
    return Response.json({ error: "Paramètres de connexion incomplets." }, { status: 400 });
  }

  if (body.user.length > 60_000 || body.system.length > 20_000) {
    return Response.json({ error: "Le texte envoyé est trop long." }, { status: 413 });
  }

  const payload: AiPayload = {
    provider: body.provider,
    model: body.model.trim(),
    apiKey: body.apiKey.trim(),
    system: body.system,
    user: body.user,
  };

  try {
    const result = await dispatch(payload);
    if (result.error) return Response.json({ error: result.error }, { status: 502 });
    return Response.json({ text: result.text });
  } catch (error) {
    const timeout = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    return Response.json(
      {
        error: timeout
          ? "Le fournisseur met trop de temps à répondre. Réessayez ou changez de modèle."
          : "Impossible de contacter le fournisseur d'IA. Vérifiez votre connexion.",
      },
      { status: timeout ? 504 : 502 },
    );
  }
}
