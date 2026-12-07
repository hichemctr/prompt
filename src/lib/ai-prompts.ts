import { CATEGORIES, type ClarifyingQuestion, type Destination, type GuidedFields } from "./types";
import { DESTINATION_HINT, FORMAT_INFO, TONE_INFO } from "./constants";

const JSON_RULE =
  "Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour et sans balises markdown.";

const ARCHITECT_SYSTEM = `Tu es un expert mondial en prompt engineering et un rédacteur exigeant.
Ta mission : transformer une idée brute en prompt professionnel, clair, structuré et directement utilisable dans une IA générative (ChatGPT, Claude, Gemini, Midjourney…).

Principes d'un excellent prompt :
- Un rôle précis adopté par l'IA ;
- Un objectif explicite et concret ;
- Le contexte utile (public, situation, contraintes, niveau attendu) ;
- Le ton et le format de sortie détaillés ;
- Les règles à respecter, formulées clairement ;
- Une démarche en étapes ou une consigne de vérification quand la tâche le justifie ;
- Aucune information inventée : utilise des crochets [ ] pour les éléments que l'utilisateur doit compléter.

Langue : rédige le prompt en français, sauf pour Midjourney (prompt en anglais, descripteurs séparés par des virgules, paramètres comme --ar 16:9 --v 7).
Tu écris le prompt, tu ne réalises jamais la tâche elle-même.
${JSON_RULE}`;

export type TransformAction = "allonger" | "simplifier" | "traduire-anglais" | "traduire-francais";

export const TRANSFORM_LABELS: Record<TransformAction, string> = {
  allonger: "Version rallongée",
  simplifier: "Version simplifiée",
  "traduire-anglais": "Traduction en anglais",
  "traduire-francais": "Traduction en français",
};

const TRANSFORM_INSTRUCTIONS: Record<TransformAction, string> = {
  allonger:
    "Rallonge ce prompt : ajoute du contexte, des précisions de format, des étapes et des critères de qualité, sans changer son intention.",
  simplifier:
    "Simplifie ce prompt : garde l'essentiel (rôle, objectif, contraintes clés), supprime le superflu, reste clair et direct.",
  "traduire-anglais":
    "Traduis ce prompt en anglais naturel et professionnel, en conservant sa structure et ses intentions.",
  "traduire-francais":
    "Traduis ce prompt en français naturel et professionnel, en conservant sa structure et ses intentions.",
};

export interface GenerationRequestInput {
  idea: string;
  fields: GuidedFields;
  destination: Destination;
  template?: string | null;
  answers?: Array<{ question: string; answer: string }>;
}

export function buildGenerationRequest(input: GenerationRequestInput): { system: string; user: string } {
  const { fields } = input;
  const filled = [
    fields.role.trim() && `- Rôle souhaité : ${fields.role.trim()}`,
    fields.goal.trim() && `- Objectif précis : ${fields.goal.trim()}`,
    fields.context.trim() && `- Contexte : ${fields.context.trim()}`,
    fields.rules.trim() && `- Règles impératives :\n${fields.rules.trim()}`,
  ]
    .filter(Boolean)
    .join("\n");

  const answersBlock =
    input.answers && input.answers.length > 0
      ? `Réponses de l'utilisateur à tes questions :\n${input.answers
          .map((item, index) => `${index + 1}. ${item.question} → ${item.answer}`)
          .join("\n")}\nTu disposes maintenant de toutes les informations nécessaires : renvoie obligatoirement status "ready".`
      : `Si, et seulement si, l'idée est trop vague pour produire un prompt précis, renvoie status "questions" avec 2 ou 3 questions courtes et concrètes, chacune accompagnée de 3 suggestions de réponse. Sinon renvoie status "ready".`;

  const user = `Idée brute de l'utilisateur :
"""
${input.idea.trim()}
"""
Destination du prompt : ${input.destination} (${DESTINATION_HINT[input.destination]})
Ton souhaité : ${TONE_INFO[fields.tone].instruction}
Format de sortie souhaité : ${FORMAT_INFO[fields.format].instruction}
${filled ? `Paramètres précisés :\n${filled}\n` : ""}${
    input.template
      ? `Modèle de départ à respecter (structure et intention, en remplaçant les éléments entre crochets) :\n"""\n${input.template}\n"""\n`
      : ""
  }
${answersBlock}

Schémas de réponse attendus :
- Questions : {"status":"questions","questions":[{"question":"...","suggestions":["...","...","..."]}]}
- Prêt : {"status":"ready","title":"titre court de 60 caractères maximum","category":"une de : ${CATEGORIES.join(", ")}","tags":["2 à 4 étiquettes courtes"],"prompt":"le prompt complet et prêt à l'emploi","notes":"une phrase expliquant la structure choisie"}`;

  return { system: ARCHITECT_SYSTEM, user };
}

export function buildImproveRequest(prompt: string, destination: Destination): { system: string; user: string } {
  const user = `Voici un prompt écrit par l'utilisateur, à analyser puis à améliorer.
Destination : ${destination} (${DESTINATION_HINT[destination]})
"""
${prompt.trim()}
"""
Identifie ses faiblesses (ambiguïté, rôle absent, contexte manquant, format flou, contraintes absentes, objectif peu mesurable…), puis produis une version améliorée qui conserve l'intention d'origine. Explique chaque correction en une phrase.

Schéma de réponse : {"prompt":"la version améliorée complète","changes":["3 à 6 corrections ou ajouts expliqués brièvement"],"title":"titre court","category":"une de : ${CATEGORIES.join(", ")}","tags":["2 à 4 étiquettes courtes"]}`;
  return { system: ARCHITECT_SYSTEM, user };
}

export function buildTransformRequest(prompt: string, action: TransformAction): { system: string; user: string } {
  const user = `${TRANSFORM_INSTRUCTIONS[action]}

Prompt :
"""
${prompt.trim()}
"""

Schéma de réponse : {"prompt":"le prompt transformé complet"}`;
  return { system: ARCHITECT_SYSTEM, user };
}

export function buildVariantsRequest(prompt: string): { system: string; user: string } {
  const user = `Propose exactement 3 variantes de ce prompt, en conservant son intention :
1. "Court et direct" : 2 à 4 phrases, efficaces, sans fioritures.
2. "Détaillé" : rédigé en phrases complètes, très précis, avec contexte, étapes et format attendu.
3. "Expert" : orienté spécialiste du domaine, vocabulaire technique, critères de qualité et exigences élevées.

Prompt d'origine :
"""
${prompt.trim()}
"""

Schéma de réponse : {"variants":[{"label":"Court et direct","prompt":"..."},{"label":"Détaillé","prompt":"..."},{"label":"Expert","prompt":"..."}]}`;
  return { system: ARCHITECT_SYSTEM, user };
}

export function buildTestRequest(): { system: string; user: string } {
  return {
    system: "Tu es un service de vérification de connexion. Réponds uniquement par le mot OK.",
    user: "Test de connexion.",
  };
}

export type { ClarifyingQuestion };
