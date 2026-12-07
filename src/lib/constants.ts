import type {
  Category,
  Destination,
  GuidedFields,
  OutputFormat,
  Provider,
  Settings,
  Tone,
} from "./types";

export const STORAGE_KEYS = {
  library: "atelier:v1:bibliotheque",
  history: "atelier:v1:historique",
  models: "atelier:v1:modeles",
  settings: "atelier:v1:reglages",
} as const;

export interface ProviderInfo {
  label: string;
  description: string;
  keyUrl: string;
  keyPlaceholder: string;
  models: string[];
  defaultModel: string;
}

export const PROVIDER_INFO: Record<Provider, ProviderInfo> = {
  openai: {
    label: "OpenAI",
    description: "ChatGPT · API officielle",
    keyUrl: "https://platform.openai.com/api-keys",
    keyPlaceholder: "sk-…",
    models: ["gpt-4.1-mini", "gpt-4.1", "gpt-4o-mini", "gpt-4o"],
    defaultModel: "gpt-4.1-mini",
  },
  gemini: {
    label: "Gemini",
    description: "Google AI Studio",
    keyUrl: "https://aistudio.google.com/apikey",
    keyPlaceholder: "AIza…",
    models: ["gemini-2.5-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"],
    defaultModel: "gemini-2.5-flash-lite",
  },
  openrouter: {
    label: "OpenRouter",
    description: "Des centaines de modèles",
    keyUrl: "https://openrouter.ai/keys",
    keyPlaceholder: "sk-or-…",
    models: ["openai/gpt-4o-mini", "anthropic/claude-sonnet-4.6", "google/gemini-2.5-flash-lite", "openai/gpt-4o"],
    defaultModel: "openai/gpt-4o-mini",
  },
};

export const TONE_INFO: Record<Tone, { label: string; instruction: string }> = {
  professionnel: {
    label: "Professionnel",
    instruction: "Ton professionnel, précis et posé, sans familiarité.",
  },
  amical: {
    label: "Amical",
    instruction: "Ton amical, chaleureux et accessible, qui met à l'aise.",
  },
  pédagogique: {
    label: "Pédagogique",
    instruction: "Ton pédagogique : explique étape par étape, avec des exemples concrets et un vocabulaire simple.",
  },
  créatif: {
    label: "Créatif",
    instruction: "Ton créatif et imagé, original, qui surprend tout en restant utile.",
  },
  direct: {
    label: "Direct",
    instruction: "Ton direct et concis : va droit à l'essentiel, sans formules de politesse ni digressions.",
  },
};

export const FORMAT_INFO: Record<OutputFormat, { label: string; instruction: string }> = {
  texte: {
    label: "Texte rédigé",
    instruction: "Texte rédigé en paragraphes structurés, avec des intertitres si nécessaire.",
  },
  liste: {
    label: "Liste",
    instruction: "Liste à puces hiérarchisée, avec des points courts et clairs.",
  },
  tableau: {
    label: "Tableau",
    instruction: "Tableau en Markdown avec des colonnes explicites, suivi d'un bref résumé.",
  },
  code: {
    label: "Code",
    instruction: "Bloc de code commenté et complet, suivi d'une explication brève.",
  },
};

export const DESTINATION_HINT: Record<Destination, string> = {
  Polyvalent: "Adapté à tout assistant (ChatGPT, Claude, Gemini…).",
  ChatGPT: "Sections Markdown claires, optimisé pour ChatGPT.",
  Claude: "Sections structurées et précises, optimisé pour Claude.",
  Gemini: "Contexte détaillé et structuré, optimisé pour Gemini.",
  Midjourney: "Prompt image en anglais, avec paramètres finaux.",
};

export const CATEGORY_STYLE: Record<Category, string> = {
  Code: "bg-sky-500/15 text-sky-300 ring-sky-400/30",
  Rédaction: "bg-amber-500/15 text-amber-300 ring-amber-400/30",
  Études: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30",
  Business: "bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-400/30",
  Images: "bg-rose-500/15 text-rose-300 ring-rose-400/30",
  Perso: "bg-zinc-500/15 text-zinc-300 ring-zinc-400/30",
};

export const DEFAULT_FIELDS: GuidedFields = {
  role: "",
  goal: "",
  context: "",
  tone: "professionnel",
  format: "texte",
  rules: "",
};

export const DEFAULT_SETTINGS: Settings = {
  provider: "gemini",
  models: {
    openai: PROVIDER_INFO.openai.defaultModel,
    gemini: PROVIDER_INFO.gemini.defaultModel,
    openrouter: PROVIDER_INFO.openrouter.defaultModel,
  },
  keys: {
    openai: "",
    gemini: "",
    openrouter: "",
  },
  accent: "violet",
};
