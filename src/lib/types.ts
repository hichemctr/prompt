export const CATEGORIES = ["Code", "Rédaction", "Études", "Business", "Images", "Perso"] as const;
export type Category = (typeof CATEGORIES)[number];

export const PROVIDERS = ["openai", "gemini", "openrouter"] as const;
export type Provider = (typeof PROVIDERS)[number];

export const DESTINATIONS = ["Polyvalent", "ChatGPT", "Claude", "Gemini", "Midjourney"] as const;
export type Destination = (typeof DESTINATIONS)[number];

export const TONES = ["professionnel", "amical", "pédagogique", "créatif", "direct"] as const;
export type Tone = (typeof TONES)[number];

export const FORMATS = ["texte", "liste", "tableau", "code"] as const;
export type OutputFormat = (typeof FORMATS)[number];

export const ACCENTS = [
  { id: "violet", label: "Violet", value: "#8b5cf6", fg: "#ffffff" },
  { id: "cyan", label: "Cyan", value: "#22d3ee", fg: "#052029" },
  { id: "emerald", label: "Émeraude", value: "#10b981", fg: "#03150e" },
  { id: "amber", label: "Ambre", value: "#f59e0b", fg: "#2a1700" },
  { id: "rose", label: "Rose", value: "#f43f5e", fg: "#ffffff" },
  { id: "sky", label: "Bleu", value: "#3b82f6", fg: "#ffffff" },
] as const;
export type AccentId = (typeof ACCENTS)[number]["id"];

export const MODEL_ICONS = ["code", "book", "mail", "check", "image", "briefcase", "pen", "bug"] as const;
export type ModelIcon = (typeof MODEL_ICONS)[number];

export interface GuidedFields {
  role: string;
  goal: string;
  context: string;
  tone: Tone;
  format: OutputFormat;
  rules: string;
}

export interface SavedPrompt {
  id: string;
  title: string;
  content: string;
  category: Category;
  tags: string[];
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  content: string;
  category: Category;
  tags: string[];
  createdAt: number;
  origin: "ia" | "hors-ligne";
}

export interface PromptModel {
  id: string;
  name: string;
  description: string;
  category: Category;
  icon: ModelIcon;
  body: string;
  builtin: boolean;
}

export interface Settings {
  provider: Provider;
  models: Record<Provider, string>;
  keys: Record<Provider, string>;
  accent: AccentId;
}

export interface ClarifyingQuestion {
  id: string;
  question: string;
  suggestions: string[];
}

export interface PromptVariant {
  label: string;
  prompt: string;
}

export interface AiConnection {
  provider: Provider;
  model: string;
  apiKey: string;
}
