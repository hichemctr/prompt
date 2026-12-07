import { FORMAT_INFO, TONE_INFO } from "./constants";
import type { Category, Destination, GuidedFields, Tone } from "./types";

export function makeTitle(text: string): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (!clean) return "Nouveau prompt";
  const short = clean.length > 60 ? `${clean.slice(0, 57).trimEnd()}…` : clean;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

const CATEGORY_RULES: Array<[RegExp, Category]> = [
  [/\b(code|appli|application|site|script|api|bug|fonction|programme|react|python|javascript|typescript|sql|développ|logiciel)/i, "Code"],
  [/\b(image|photo|illustration|logo|visuel|midjourney|dessin|affiche|poster|peinture)/i, "Images"],
  [/\b(cours|examen|révision|révise|étud|exercice|quiz|apprendre|fiche|leçon|devoir|thèse)/i, "Études"],
  [/\b(business|client|vente|marketing|stratégie|startup|entreprise|produit|pitch|prospect|chiffre|équipe)/i, "Business"],
  [/\b(e-?mail|mail|article|texte|rédig|lettre|post|corrig|résum|traduis|message|linkedin|blog)/i, "Rédaction"],
];

export function inferCategory(text: string): Category {
  for (const [pattern, category] of CATEGORY_RULES) {
    if (pattern.test(text)) return category;
  }
  return "Perso";
}

const ROLE_BY_CATEGORY: Record<Category, string> = {
  Code: "un développeur logiciel senior, rigoureux et pédagogue",
  Rédaction: "un rédacteur professionnel expérimenté, à l'aise dans tous les registres",
  Études: "un professeur pédagogue qui rend les notions claires et mémorables",
  Business: "un consultant stratégique spécialisé en analyse de marché et en création de valeur",
  Images: "un directeur artistique et photographe expert en création visuelle",
  Perso: "un assistant polyvalent, attentif et méthodique",
};

const MIDJOURNEY_STYLE: Record<Tone, string> = {
  professionnel: "clean corporate look",
  amical: "warm and friendly atmosphere",
  pédagogique: "clear educational illustration",
  créatif: "surreal artistic style, bold colors",
  direct: "minimalist composition",
};

export interface OfflineInput {
  idea: string;
  fields: GuidedFields;
  destination: Destination;
  template?: string | null;
}

export interface OfflineResult {
  title: string;
  category: Category;
  tags: string[];
  prompt: string;
}

function bulletLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.replace(/^[-*•\s]+/, "").trim())
    .filter(Boolean);
}

export function fillTemplate(body: string, values: Record<string, string>): string {
  return body.replace(/\{\{\s*([\w-]+)\s*\}\}/g, (_match, name: string) => {
    const value = values[name]?.trim();
    return value ? value : `[${name.replace(/[-_]/g, " ")} : à préciser]`;
  });
}

/** Assemble un prompt structuré sans IA, à partir des paramètres saisis. */
export function buildOfflinePrompt(input: OfflineInput): OfflineResult {
  const idea = input.idea.trim();
  const fields = input.fields;
  const goal = fields.goal.trim() || idea;
  const context = fields.context.trim();
  const rules = bulletLines(fields.rules);
  const category = inferCategory(`${idea} ${goal} ${fields.role} ${context}`);
  const tags = [category.toLowerCase()];
  if (input.destination !== "Polyvalent") tags.push(input.destination.toLowerCase());
  const title = makeTitle(goal);

  if (input.template) {
    const prompt = fillTemplate(input.template, {
      sujet: idea,
      contexte: context,
      contraintes: rules.map((rule) => `- ${rule}`).join("\n"),
    });
    return { title: makeTitle(idea || goal), category, tags, prompt };
  }

  if (input.destination === "Midjourney") {
    const parts = [goal, context, MIDJOURNEY_STYLE[fields.tone], "highly detailed", "sharp focus"].filter(Boolean);
    return {
      title,
      category: "Images",
      tags,
      prompt: `${parts.join(", ")} --ar 16:9 --v 7`,
    };
  }

  const role = fields.role.trim() || ROLE_BY_CATEGORY[category];
  const allRules = [...rules, "Réponds en français, sauf si je demande une autre langue."];

  const sections = [
    `# Rôle\nTu es ${role}.`,
    `# Objectif\n${goal}`,
    `# Contexte\n${context || "Aucun contexte particulier n'a été fourni. Si une information essentielle manque, demande-la avant de répondre."}`,
    `# Ton\n${TONE_INFO[fields.tone].instruction}`,
    `# Format de réponse\n${FORMAT_INFO[fields.format].instruction}`,
    `# Règles à respecter\n${allRules.map((rule) => `- ${rule}`).join("\n")}`,
    `# Démarche\n1. Vérifie que tu as bien compris la demande et signale toute ambiguïté.\n2. Réponds en respectant strictement le format demandé.\n3. Termine par une courte liste de points à vérifier ou d'améliorations possibles.`,
  ];

  return { title, category, tags, prompt: sections.join("\n\n") };
}

export interface OfflineImprovement {
  prompt: string;
  changes: string[];
}

const IMPROVEMENT_CHECKS = [
  {
    test: /\b(tu es|tu agis|agis en|rôle|role|act as|you are)\b/i,
    block: "# Rôle\nTu es [le rôle exact que l'IA doit adopter].",
    change: "Ajout d'un rôle explicite pour cadrer l'expertise attendue.",
  },
  {
    test: /\b(format|liste|tableau|étapes|markdown|paragraphes|titres|longueur|mots|phrases)\b/i,
    block: "# Format attendu\n[Décrivez la forme de la réponse : liste, tableau, longueur approximative…]",
    change: "Précision du format de réponse attendu.",
  },
  {
    test: /\b(ne pas|évite|interdit|règle|contrainte|sans |jamais|doit|uniquement)\b/i,
    block: "# Règles à respecter\n- [Ajoutez les contraintes à ne pas enfreindre]",
    change: "Ajout d'une section de règles à respecter.",
  },
  {
    test: /\b(contexte|public|audience|destin|situation|niveau)\b/i,
    block: "# Contexte\n[Précisez la situation, le public visé et le niveau attendu]",
    change: "Ajout d'une section contexte pour éviter les réponses génériques.",
  },
];

/** Analyse simple et hors-ligne d'un prompt existant : complète les sections manquantes. */
export function improveOffline(text: string): OfflineImprovement {
  const clean = text.trim();
  const missing = IMPROVEMENT_CHECKS.filter((check) => !check.test.test(clean));
  if (missing.length === 0) {
    return {
      prompt: clean,
      changes: ["Structure déjà complète : rôle, format, règles et contexte sont présents."],
    };
  }
  return {
    prompt: [clean, ...missing.map((check) => check.block)].join("\n\n"),
    changes: missing.map((check) => check.change),
  };
}
