import { CATEGORIES, type AiConnection, type Category, type ClarifyingQuestion, type Destination, type PromptVariant } from "./types";
import {
  buildGenerationRequest,
  buildImproveRequest,
  buildTestRequest,
  buildTransformRequest,
  buildVariantsRequest,
  type GenerationRequestInput,
  type TransformAction,
} from "./ai-prompts";
import { makeTitle } from "./offline";

export class AiError extends Error {}

async function callAi(connection: AiConnection, system: string, user: string): Promise<string> {
  if (!connection.apiKey.trim()) throw new AiError("Aucune clé API renseignée dans Réglages.");
  if (!connection.model.trim()) throw new AiError("Aucun modèle sélectionné dans Réglages.");

  let response: Response;
  try {
    response = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        provider: connection.provider,
        model: connection.model.trim(),
        apiKey: connection.apiKey.trim(),
        system,
        user,
      }),
    });
  } catch {
    throw new AiError("Impossible de joindre le serveur. Vérifiez votre connexion.");
  }

  const data = (await response.json().catch(() => null)) as { text?: string; error?: string } | null;
  if (!response.ok || !data?.text) {
    throw new AiError(data?.error ?? "La réponse de l'IA est vide. Réessayez.");
  }
  return data.text;
}

export function extractJson<T>(raw: string): T {
  const cleaned = raw.replace(/```(?:json)?/gi, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end <= start) throw new AiError("Réponse de l'IA mal formée. Réessayez.");
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as T;
  } catch {
    throw new AiError("Réponse de l'IA illisible. Réessayez.");
  }
}

function toCategory(value: unknown): Category {
  return (CATEGORIES as readonly string[]).includes(String(value)) ? (value as Category) : "Perso";
}

function toTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((tag) => String(tag).trim().toLowerCase().slice(0, 32))
    .filter(Boolean)
    .slice(0, 4);
}

interface RawGeneration {
  status?: string;
  questions?: Array<{ question?: string; suggestions?: unknown[] }>;
  title?: string;
  category?: string;
  tags?: unknown;
  prompt?: string;
  notes?: string;
}

export type GenerationResult =
  | { kind: "questions"; questions: ClarifyingQuestion[] }
  | { kind: "ready"; title: string; category: Category; tags: string[]; prompt: string; notes: string };

export async function requestPrompt(
  connection: AiConnection,
  input: GenerationRequestInput,
): Promise<GenerationResult> {
  const { system, user } = buildGenerationRequest(input);
  const text = await callAi(connection, system, user);
  const data = extractJson<RawGeneration>(text);

  if (!input.answers && data.status === "questions" && Array.isArray(data.questions) && data.questions.length > 0) {
    const questions = data.questions
      .slice(0, 3)
      .map((item, index) => ({
        id: `q${index}`,
        question: String(item.question ?? "").trim(),
        suggestions: Array.isArray(item.suggestions) ? item.suggestions.slice(0, 3).map((s) => String(s)) : [],
      }))
      .filter((item) => item.question);
    if (questions.length > 0) return { kind: "questions", questions };
  }

  const prompt = String(data.prompt ?? "").trim();
  if (!prompt) throw new AiError("L'IA n'a pas produit de prompt. Réessayez.");

  return {
    kind: "ready",
    title: String(data.title ?? "").trim().slice(0, 80) || makeTitle(input.idea),
    category: toCategory(data.category),
    tags: toTags(data.tags),
    prompt,
    notes: String(data.notes ?? "").trim(),
  };
}

export interface ImprovementResult {
  prompt: string;
  changes: string[];
  title: string;
  category: Category;
  tags: string[];
}

interface RawImprovement {
  prompt?: string;
  changes?: unknown[];
  title?: string;
  category?: string;
  tags?: unknown;
}

export async function improvePrompt(
  connection: AiConnection,
  prompt: string,
  destination: Destination,
): Promise<ImprovementResult> {
  const { system, user } = buildImproveRequest(prompt, destination);
  const data = extractJson<RawImprovement>(await callAi(connection, system, user));
  const improved = String(data.prompt ?? "").trim();
  if (!improved) throw new AiError("L'IA n'a pas produit de version améliorée. Réessayez.");
  return {
    prompt: improved,
    changes: Array.isArray(data.changes) ? data.changes.map((c) => String(c)).slice(0, 6) : [],
    title: String(data.title ?? "").trim().slice(0, 80) || makeTitle(prompt),
    category: toCategory(data.category),
    tags: toTags(data.tags),
  };
}

export async function transformPrompt(
  connection: AiConnection,
  prompt: string,
  action: TransformAction,
): Promise<string> {
  const { system, user } = buildTransformRequest(prompt, action);
  const data = extractJson<{ prompt?: string }>(await callAi(connection, system, user));
  const result = String(data.prompt ?? "").trim();
  if (!result) throw new AiError("L'IA n'a pas renvoyé de texte. Réessayez.");
  return result;
}

export async function generateVariants(connection: AiConnection, prompt: string): Promise<PromptVariant[]> {
  const { system, user } = buildVariantsRequest(prompt);
  const data = extractJson<{ variants?: Array<{ label?: string; prompt?: string }> }>(
    await callAi(connection, system, user),
  );
  const variants = (data.variants ?? [])
    .map((item) => ({ label: String(item.label ?? "Variante").trim(), prompt: String(item.prompt ?? "").trim() }))
    .filter((item) => item.prompt)
    .slice(0, 3);
  if (variants.length === 0) throw new AiError("L'IA n'a pas produit de variantes. Réessayez.");
  return variants;
}

export async function testConnection(connection: AiConnection): Promise<string> {
  const { system, user } = buildTestRequest();
  return callAi(connection, system, user);
}
