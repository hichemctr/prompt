import type { PromptModel } from "./types";

/** Modèles d'inspiration intégrés : ce sont des structures, pas des données personnelles. */
export const BUILTIN_MODELS: PromptModel[] = [
  {
    id: "builtin-app",
    name: "Créer une application",
    description: "Cahier des charges, stack, arborescence et premiers fichiers de code.",
    category: "Code",
    icon: "code",
    builtin: true,
    body: `# Rôle
Tu es un architecte logiciel et développeur full-stack senior.

# Objectif
Concevoir et préparer la création de l'application suivante : {{sujet}}

# Contexte
{{contexte}}

# Livrables attendus
1. Reformulation du besoin et liste des fonctionnalités du MVP.
2. Stack technique recommandée, avec une justification courte.
3. Arborescence complète du projet.
4. Code des fichiers principaux, prêt à être copié.
5. Étapes pour lancer, tester et déployer l'application.

# Contraintes
{{contraintes}}

# Règles
- Pose une question si une information essentielle manque avant de coder.
- Privilégie la simplicité, la sécurité et la lisibilité du code.`,
  },
  {
    id: "builtin-cours",
    name: "Résumer un cours",
    description: "Synthèse structurée, notions clés et questions de révision.",
    category: "Études",
    icon: "book",
    builtin: true,
    body: `# Rôle
Tu es un professeur expérimenté qui sait rendre les notions claires et mémorables.

# Objectif
Résumer le cours suivant pour une révision efficace : {{sujet}}

# Contexte
{{contexte}}

# Format attendu
- Une introduction en 2 phrases.
- Les notions clés, sous forme de liste avec une définition courte pour chacune.
- Un exemple concret par notion importante.
- 5 questions de révision avec leurs réponses.

# Contraintes
{{contraintes}}

# Règles
- Reste fidèle au contenu fourni, sans ajouter d'information inventée.
- Utilise un vocabulaire simple et explique les termes techniques.`,
  },
  {
    id: "builtin-email",
    name: "E-mail professionnel",
    description: "Un e-mail clair, courtois et efficace, adapté à votre interlocuteur.",
    category: "Rédaction",
    icon: "mail",
    builtin: true,
    body: `# Rôle
Tu es un rédacteur professionnel spécialisé dans la communication d'entreprise.

# Objectif
Rédiger un e-mail professionnel pour : {{sujet}}

# Contexte
{{contexte}}

# Format attendu
- Un objet court et percutant (3 propositions).
- Le corps de l'e-mail, en paragraphes courts, avec une formule de politesse adaptée.
- Une phrase de conclusion claire sur l'action attendue.

# Contraintes
{{contraintes}}

# Règles
- Ton professionnel, respectueux et direct.
- Pas plus de 150 mots pour le corps de l'e-mail.`,
  },
  {
    id: "builtin-correction",
    name: "Corriger un texte",
    description: "Relecture orthographique, grammaticale et stylistique avec explications.",
    category: "Rédaction",
    icon: "check",
    builtin: true,
    body: `# Rôle
Tu es un correcteur professionnel, précis et bienveillant.

# Objectif
Corriger le texte suivant : {{sujet}}

# Contexte
{{contexte}}

# Format attendu
1. Le texte corrigé complet.
2. Une liste des corrections importantes, avec la règle concernée en une phrase.
3. Une suggestion de reformulation si une phrase est confuse.

# Contraintes
{{contraintes}}

# Règles
- Conserve le sens et le ton de l'auteur.
- Ne modifie pas le fond sans le signaler.`,
  },
  {
    id: "builtin-article",
    name: "Plan et rédaction d'article",
    description: "Un plan solide puis une rédaction engageante pour un blog ou un réseau social.",
    category: "Rédaction",
    icon: "pen",
    builtin: true,
    body: `# Rôle
Tu es un journaliste et rédacteur web spécialisé dans les contenus engageants.

# Objectif
Écrire un article sur le sujet suivant : {{sujet}}

# Contexte
{{contexte}}

# Format attendu
1. Un titre accrocheur et trois variantes.
2. Un plan en intertitres (H2 et H3).
3. La rédaction complète, avec une introduction qui capte l'attention et une conclusion avec appel à l'action.

# Contraintes
{{contraintes}}

# Règles
- Phrases courtes, paragraphes aérés.
- Aucune affirmation chiffrée sans source explicite.`,
  },
  {
    id: "builtin-swot",
    name: "Analyse stratégique SWOT",
    description: "Forces, faiblesses, opportunités et menaces, avec recommandations.",
    category: "Business",
    icon: "briefcase",
    builtin: true,
    body: `# Rôle
Tu es un consultant en stratégie expérimenté, habitué à challenger les hypothèses.

# Objectif
Réaliser une analyse SWOT (forces, faiblesses, opportunités, menaces) pour : {{sujet}}

# Contexte
{{contexte}}

# Format attendu
- Un tableau SWOT en 4 quadrants, avec 3 à 5 points par quadrant.
- Les 3 priorités d'action, classées par impact et effort.
- Les hypothèses à vérifier avant de décider.

# Contraintes
{{contraintes}}

# Règles
- Distingue clairement les faits des hypothèses.
- Sois critique : signale les risques que le porteur de projet ne voit peut-être pas.`,
  },
  {
    id: "builtin-image",
    name: "Image pour Midjourney",
    description: "Un prompt visuel riche : sujet, style, lumière, cadrage et paramètres.",
    category: "Images",
    icon: "image",
    builtin: true,
    body: `# Rôle
Tu es un directeur artistique qui rédige des prompts Midjourney précis.

# Objectif
Créer un prompt d'image pour : {{sujet}}

# Contexte
{{contexte}}

# Format attendu
Un prompt unique en anglais, avec des descripteurs séparés par des virgules : sujet, environnement, style artistique, palette de couleurs, lumière, cadrage et qualité. Termine par les paramètres --ar et --v 7.

# Contraintes
{{contraintes}}

# Règles
- Aucun texte lisible dans l'image sauf si demandé.
- Évite les descripteurs vagues comme « beautiful » sans précision.`,
  },
  {
    id: "builtin-debug",
    name: "Déboguer du code",
    description: "Diagnostic méthodique d'un bug, correctif et explication de la cause.",
    category: "Code",
    icon: "bug",
    builtin: true,
    body: `# Rôle
Tu es un développeur senior expert en débogage méthodique.

# Objectif
Identifier la cause du problème suivant et proposer un correctif : {{sujet}}

# Contexte
{{contexte}}

# Format attendu
1. Hypothèses classées par probabilité.
2. Cause la plus probable expliquée en une phrase.
3. Correctif en code, avec les lignes modifiées clairement indiquées.
4. Comment vérifier que le bug est corrigé.

# Contraintes
{{contraintes}}

# Règles
- Demande le message d'erreur complet ou le code manquant si nécessaire.
- Ne change pas le comportement attendu par ailleurs.`,
  },
];
