"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BookmarkPlus,
  Check,
  CircleAlert,
  Copy,
  Languages,
  LayoutTemplate,
  Layers,
  Lock,
  Maximize2,
  Minimize2,
  Sparkles,
  SlidersHorizontal,
  Undo2,
  Wand2,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { AiThinking } from "@/components/ai-thinking";
import { ChipGroup, Segmented, type Option } from "@/components/controls";
import { PromptFormSheet, type PromptDraft } from "@/components/prompt-form-sheet";
import { useToast } from "@/components/toast";
import { requestPrompt, improvePrompt, transformPrompt, generateVariants } from "@/lib/ai-client";
import { TRANSFORM_LABELS, type TransformAction } from "@/lib/ai-prompts";
import { CATEGORY_STYLE, DESTINATION_HINT, FORMAT_INFO, PROVIDER_INFO, DEFAULT_FIELDS, STORAGE_KEYS, TONE_INFO } from "@/lib/constants";
import { buildOfflinePrompt, improveOffline, inferCategory, makeTitle } from "@/lib/offline";
import { BUILTIN_MODELS } from "@/lib/templates";
import { useSettings, useStored } from "@/lib/storage";
import {
  DESTINATIONS,
  FORMATS,
  TONES,
  type AiConnection,
  type Category,
  type ClarifyingQuestion,
  type Destination,
  type GuidedFields,
  type HistoryEntry,
  type OutputFormat,
  type PromptModel,
  type PromptVariant,
  type SavedPrompt,
  type Tone,
} from "@/lib/types";
import { copyText, cx, uid } from "@/lib/utils";

type Mode = "express" | "guided";
type ExpressSub = "create" | "improve";
type Phase = "idle" | "thinking" | "questions";

interface WorkResult {
  title: string;
  category: Category;
  tags: string[];
  prompt: string;
  notes: string;
  changes: string[];
  origin: "ia" | "hors-ligne";
  kind: "création" | "amélioration";
}

interface Notice {
  text: string;
  href?: string;
  linkLabel?: string;
}

const MODE_OPTIONS: Option<Mode>[] = [
  { value: "express", label: "Express", icon: <Zap className="h-4 w-4" /> },
  { value: "guided", label: "Guidé", icon: <SlidersHorizontal className="h-4 w-4" /> },
];

const DESTINATION_OPTIONS: Option<Destination>[] = DESTINATIONS.map((item) => ({ value: item, label: item }));
const TONE_OPTIONS: Option<Tone>[] = TONES.map((item) => ({ value: item, label: TONE_INFO[item].label }));
const FORMAT_OPTIONS: Option<OutputFormat>[] = FORMATS.map((item) => ({ value: item, label: FORMAT_INFO[item].label }));

const EMPTY_DRAFT: PromptDraft = { title: "", content: "", category: "Perso", tags: [] };

function failMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Une erreur inattendue est survenue.";
}

function Spinner() {
  return <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />;
}

export default function AtelierPage() {
  return (
    <Suspense fallback={<div className="card h-48 shimmer" />}>
      <AtelierView />
    </Suspense>
  );
}

function AtelierView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const notify = useToast();
  const [settings] = useSettings();
  const [customModels] = useStored<PromptModel[]>(STORAGE_KEYS.models, []);
  const [library, setLibrary] = useStored<SavedPrompt[]>(STORAGE_KEYS.library, []);
  const [, setHistory] = useStored<HistoryEntry[]>(STORAGE_KEYS.history, []);

  const provider = settings.provider;
  const connection: AiConnection = {
    provider,
    model: settings.models[provider],
    apiKey: settings.keys[provider],
  };
  const aiReady = settings.keys[provider].trim().length > 0;

  const [mode, setMode] = useState<Mode>("express");
  const [expressSub, setExpressSub] = useState<ExpressSub>("create");
  const [idea, setIdea] = useState("");
  const [improveText, setImproveText] = useState("");
  const [fields, setFields] = useState<GuidedFields>(DEFAULT_FIELDS);
  const [destination, setDestination] = useState<Destination>("Polyvalent");
  const [template, setTemplate] = useState<PromptModel | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [questions, setQuestions] = useState<ClarifyingQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<WorkResult | null>(null);
  const [past, setPast] = useState<WorkResult[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [translateOpen, setTranslateOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [variants, setVariants] = useState<PromptVariant[] | null>(null);
  const [saveDraft, setSaveDraft] = useState<PromptDraft | null>(null);

  const feedRef = useRef<HTMLDivElement>(null);

  const modeleId = searchParams.get("modele");
  useEffect(() => {
    if (!modeleId) return;
    const found = [...BUILTIN_MODELS, ...customModels].find((item) => item.id === modeleId);
    if (!found) return;
    setTemplate(found);
    setMode("express");
    setExpressSub("create");
    setResult(null);
    setPast([]);
    setVariants(null);
    setPhase("idle");
    setNotice(null);
  }, [modeleId, customModels]);

  const scrollToFeed = () => {
    window.setTimeout(() => feedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
  };

  const clearTemplate = () => {
    setTemplate(null);
    router.replace("/atelier");
  };

  const setField = <K extends keyof GuidedFields>(key: K, value: GuidedFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const recordHistory = (entry: WorkResult) => {
    setHistory((prev) =>
      [
        {
          id: uid(),
          title: entry.title,
          content: entry.prompt,
          category: entry.category,
          tags: entry.tags,
          createdAt: Date.now(),
          origin: entry.origin,
        },
        ...prev,
      ].slice(0, 80),
    );
  };

  /** Affiche un nouveau résultat. `previous` est la version à conserver pour « Annuler ». */
  const pushResult = (next: WorkResult, previous: WorkResult | null) => {
    setPast((prev) => (previous ? [...prev.slice(-19), previous] : []));
    setResult(next);
    setPhase("idle");
    setVariants(null);
    if (!previous) scrollToFeed();
  };

  const resetAll = () => {
    setResult(null);
    setPast([]);
    setVariants(null);
    setPhase("idle");
    setNotice(null);
    setQuestions([]);
    setAnswers({});
  };

  const undo = () => {
    const last = past[past.length - 1];
    if (!last) return;
    setPast((prev) => prev.slice(0, -1));
    setResult(last);
    setVariants(null);
  };

  const startGeneration = async (answerList?: Array<{ question: string; answer: string }>) => {
    const text = idea.trim() || fields.goal.trim();
    if (!text) {
      setNotice({ text: "Décrivez votre idée ou votre sujet pour lancer la rédaction." });
      return;
    }
    setNotice(null);
    setVariants(null);

    const usedFields = mode === "guided" ? fields : DEFAULT_FIELDS;
    const input = {
      idea: text,
      fields: usedFields,
      destination,
      template: template?.body ?? null,
    };

    const finishOffline = () => {
      const offline = buildOfflinePrompt(input);
      const next: WorkResult = {
        ...offline,
        notes: "Assemblé hors-ligne à partir de vos paramètres.",
        changes: [],
        origin: "hors-ligne",
        kind: "création",
      };
      pushResult(next, null);
      recordHistory(next);
    };

    if (!aiReady) {
      finishOffline();
      return;
    }

    setPhase("thinking");
    scrollToFeed();
    try {
      const response = await requestPrompt(connection, { ...input, answers: answerList });
      if (response.kind === "questions") {
        setQuestions(response.questions);
        setAnswers({});
        setPhase("questions");
        scrollToFeed();
        return;
      }
      const next: WorkResult = {
        title: response.title,
        category: response.category,
        tags: response.tags,
        prompt: response.prompt,
        notes: response.notes,
        changes: [],
        origin: "ia",
        kind: "création",
      };
      pushResult(next, null);
      recordHistory(next);
    } catch (error) {
      setPhase("idle");
      setNotice({
        text: `${failMessage(error)} Un prompt hors-ligne a été généré à la place.`,
        href: "/reglages",
        linkLabel: "Vérifier mes réglages",
      });
      finishOffline();
    }
  };

  const submitAnswers = () => {
    startGeneration(
      questions.map((item) => ({
        question: item.question,
        answer: answers[item.id]?.trim() || "Non précisé",
      })),
    );
  };

  const startImprovement = async () => {
    const text = improveText.trim();
    if (!text) {
      setNotice({ text: "Collez d'abord le prompt que vous souhaitez améliorer." });
      return;
    }
    setNotice(null);
    setVariants(null);

    const finishOffline = () => {
      const improved = improveOffline(text);
      const next: WorkResult = {
        title: makeTitle(text),
        category: inferCategory(text),
        tags: [],
        prompt: improved.prompt,
        notes: "Analyse hors-ligne : les sections manquantes ont été ajoutées à votre prompt.",
        changes: improved.changes,
        origin: "hors-ligne",
        kind: "amélioration",
      };
      pushResult(next, null);
      recordHistory(next);
    };

    if (!aiReady) {
      finishOffline();
      return;
    }

    setPhase("thinking");
    scrollToFeed();
    try {
      const response = await improvePrompt(connection, text, destination);
      const next: WorkResult = {
        title: response.title,
        category: response.category,
        tags: response.tags,
        prompt: response.prompt,
        notes: "",
        changes: response.changes,
        origin: "ia",
        kind: "amélioration",
      };
      pushResult(next, null);
      recordHistory(next);
    } catch (error) {
      setPhase("idle");
      setNotice({
        text: `${failMessage(error)} Une analyse hors-ligne a été réalisée à la place.`,
        href: "/reglages",
        linkLabel: "Vérifier mes réglages",
      });
      finishOffline();
    }
  };

  const requireAi = (): boolean => {
    if (aiReady) return true;
    setNotice({
      text: "Cette fonction nécessite votre IA connectée.",
      href: "/reglages",
      linkLabel: "Connecter mon IA",
    });
    return false;
  };

  const runTransform = async (action: TransformAction) => {
    if (!result) return;
    setTranslateOpen(false);
    if (!requireAi()) return;
    const current = result;
    setBusy(action);
    setNotice(null);
    try {
      const text = await transformPrompt(connection, current.prompt, action);
      pushResult({ ...current, prompt: text, notes: TRANSFORM_LABELS[action], changes: [] }, current);
      notify("Prompt mis à jour");
    } catch (error) {
      setNotice({ text: failMessage(error) });
    } finally {
      setBusy(null);
    }
  };

  const runVariants = async () => {
    if (!result) return;
    if (!requireAi()) return;
    setBusy("variantes");
    setNotice(null);
    try {
      const list = await generateVariants(connection, result.prompt);
      setVariants(list);
      scrollToFeed();
    } catch (error) {
      setNotice({ text: failMessage(error) });
    } finally {
      setBusy(null);
    }
  };

  const copy = async (text: string) => {
    const ok = await copyText(text);
    notify(ok ? "Prompt copié dans le presse-papiers" : "Copie impossible sur cet appareil", ok ? "success" : "error");
  };

  const saveToLibrary = (draft: PromptDraft) => {
    const now = Date.now();
    setLibrary((prev) => [{ id: uid(), ...draft, favorite: false, createdAt: now, updatedAt: now }, ...prev]);
    setSaveDraft(null);
    notify("Enregistré dans votre bibliothèque");
  };

  const existingTags = Array.from(new Set(library.flatMap((item) => item.tags))).sort();

  const busyLabel = (action: string) => busy === action;

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4 pt-1">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-50">Atelier</h1>
          <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
            Transformez une idée brute en prompt professionnel.
          </p>
        </div>
        {aiReady ? (
          <span className="pill max-w-[11rem] shrink-0 sm:max-w-none">
            <span className="dot" />
            <span className="truncate">IA · {PROVIDER_INFO[provider].label}</span>
          </span>
        ) : (
          <Link href="/reglages" className="pill shrink-0">
            <span className="dot dot-muted" />
            Hors-ligne
          </Link>
        )}
      </header>

      <Segmented<Mode> label="Mode de création" value={mode} onChange={setMode} options={MODE_OPTIONS} />

      {template && (
        <div className="card fade-up flex items-center gap-3 p-4">
          <span className="accent-soft grid h-11 w-11 shrink-0 place-items-center rounded-2xl">
            <LayoutTemplate className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-zinc-400">Modèle de départ</p>
            <p className="truncate font-semibold text-zinc-100">{template.name}</p>
          </div>
          <button type="button" onClick={clearTemplate} className="icon-btn" aria-label="Retirer le modèle">
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {!aiReady && (
        <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
          <p className="min-w-0 flex-1 text-sm leading-relaxed text-zinc-400">
            Mode hors-ligne : vos prompts sont assemblés localement.{" "}
            <Link href="/reglages" className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline">
              Connectez votre IA
            </Link>{" "}
            pour une rédaction intelligente, des variantes et des améliorations.
          </p>
        </div>
      )}

      {mode === "express" && expressSub === "create" && (
        <section className="card space-y-5 p-5 sm:p-6">
          <div>
            <label htmlFor="idea" className="label">
              {template ? "Sujet à appliquer au modèle" : "Votre idée"}
            </label>
            <textarea
              id="idea"
              rows={5}
              value={idea}
              onChange={(event) => setIdea(event.target.value)}
              placeholder="Une phrase suffit. Ex. : un e-mail pour relancer un client qui ne répond plus depuis deux semaines…"
              className="field min-h-40 text-[16px]"
            />
          </div>
          <div>
            <span className="label">Destination</span>
            <ChipGroup options={DESTINATION_OPTIONS} value={destination} onChange={setDestination} label="Destination du prompt" />
            <p className="mt-2 text-xs text-zinc-500">{DESTINATION_HINT[destination]}</p>
          </div>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => startGeneration()}
            disabled={phase === "thinking"}
          >
            <Wand2 className="h-5 w-5" />
            Générer le prompt parfait
          </button>
          <button
            type="button"
            onClick={() => {
              setExpressSub("improve");
              setNotice(null);
            }}
            className="w-full rounded-xl py-2 text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100"
          >
            J&apos;ai déjà un prompt : l&apos;améliorer →
          </button>
        </section>
      )}

      {mode === "express" && expressSub === "improve" && (
        <section className="card space-y-5 p-5 sm:p-6">
          <div>
            <label htmlFor="improve" className="label">
              Votre prompt existant
            </label>
            <textarea
              id="improve"
              rows={8}
              value={improveText}
              onChange={(event) => setImproveText(event.target.value)}
              placeholder="Collez ici le prompt à analyser et à améliorer…"
              className="field min-h-56 font-mono text-[15px]"
            />
          </div>
          <div>
            <span className="label">Destination</span>
            <ChipGroup options={DESTINATION_OPTIONS} value={destination} onChange={setDestination} label="Destination du prompt" />
          </div>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={startImprovement}
            disabled={phase === "thinking"}
          >
            <Sparkles className="h-5 w-5" />
            Analyser et améliorer
          </button>
          <button
            type="button"
            onClick={() => {
              setExpressSub("create");
              setNotice(null);
            }}
            className="w-full rounded-xl py-2 text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100"
          >
            ← Créer un prompt à partir d&apos;une idée
          </button>
        </section>
      )}

      {mode === "guided" && (
        <section className="card space-y-6 p-5 sm:p-6">
          <div>
            <label htmlFor="g-subject" className="label">
              Sujet ou idée
            </label>
            <textarea
              id="g-subject"
              rows={3}
              value={idea}
              onChange={(event) => setIdea(event.target.value)}
              placeholder="De quoi s'agit-il ?"
              className="field min-h-24"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="g-role" className="label">
                Rôle de l&apos;IA
              </label>
              <input
                id="g-role"
                value={fields.role}
                onChange={(event) => setField("role", event.target.value)}
                placeholder="Ex. : coach en productivité"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="g-goal" className="label">
                Objectif exact
              </label>
              <input
                id="g-goal"
                value={fields.goal}
                onChange={(event) => setField("goal", event.target.value)}
                placeholder="Ex. : construire un planning de révisions"
                className="field"
              />
            </div>
          </div>

          <div>
            <label htmlFor="g-context" className="label">
              Contexte
            </label>
            <textarea
              id="g-context"
              rows={3}
              value={fields.context}
              onChange={(event) => setField("context", event.target.value)}
              placeholder="Public visé, situation, contraintes, niveau…"
              className="field min-h-24"
            />
          </div>

          <div>
            <span className="label">Ton</span>
            <ChipGroup options={TONE_OPTIONS} value={fields.tone} onChange={(value) => setField("tone", value)} label="Ton" />
          </div>

          <div>
            <span className="label">Format de sortie</span>
            <ChipGroup options={FORMAT_OPTIONS} value={fields.format} onChange={(value) => setField("format", value)} label="Format de sortie" />
          </div>

          <div>
            <label htmlFor="g-rules" className="label">
              Règles à ne surtout pas enfreindre
            </label>
            <textarea
              id="g-rules"
              rows={3}
              value={fields.rules}
              onChange={(event) => setField("rules", event.target.value)}
              placeholder={"Une règle par ligne.\nEx. : ne jamais inventer de chiffres"}
              className="field min-h-24"
            />
          </div>

          <div>
            <span className="label">Destination</span>
            <ChipGroup options={DESTINATION_OPTIONS} value={destination} onChange={setDestination} label="Destination du prompt" />
            <p className="mt-2 text-xs text-zinc-500">{DESTINATION_HINT[destination]}</p>
          </div>

          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => startGeneration()}
            disabled={phase === "thinking"}
          >
            <Wand2 className="h-5 w-5" />
            Générer le prompt parfait
          </button>
        </section>
      )}

      {notice && (
        <div role="alert" className="fade-up flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-4 text-sm text-amber-100">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <div className="min-w-0 flex-1 space-y-2">
            <p className="break-words leading-relaxed">{notice.text}</p>
            {notice.href && (
              <Link href={notice.href} className="inline-flex font-semibold text-amber-200 underline underline-offset-4">
                {notice.linkLabel ?? "Ouvrir les réglages"}
              </Link>
            )}
          </div>
          <button type="button" onClick={() => setNotice(null)} className="icon-btn h-8 w-8 rounded-xl" aria-label="Fermer le message">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div ref={feedRef} className="scroll-mt-4 space-y-6">
        {phase === "thinking" && <AiThinking />}

        {phase === "questions" && (
          <section className="card fade-up p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="accent-soft grid h-10 w-10 shrink-0 place-items-center rounded-2xl">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-zinc-50">Affinons votre demande</h2>
                <p className="text-sm text-zinc-400">Répondez en un tap ou tapez votre réponse.</p>
              </div>
            </div>

            <div className="mt-6 space-y-6">
              {questions.map((item, index) => (
                <div key={item.id}>
                  <p className="text-[15px] font-medium leading-relaxed text-zinc-100">
                    {index + 1}. {item.question}
                  </p>
                  {item.suggestions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {item.suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          className="chip"
                          aria-pressed={answers[item.id] === suggestion}
                          onClick={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [item.id]: prev[item.id] === suggestion ? "" : suggestion,
                            }))
                          }
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                  <input
                    value={answers[item.id] ?? ""}
                    onChange={(event) => setAnswers((prev) => ({ ...prev, [item.id]: event.target.value }))}
                    placeholder="Autre réponse…"
                    className="field mt-3"
                    aria-label={`Réponse à la question ${index + 1}`}
                  />
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setPhase("idle");
                  setQuestions([]);
                }}
              >
                Annuler
              </button>
              <button type="button" className="btn-primary" onClick={submitAnswers}>
                <Wand2 className="h-5 w-5" />
                Générer le prompt
              </button>
            </div>
          </section>
        )}

        {result && (
          <section className="card fade-up overflow-hidden">
            <div className="flex items-start gap-3 border-b border-white/[0.07] p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cx("badge ring-1 ring-inset", CATEGORY_STYLE[result.category])}>{result.category}</span>
                  <span className={cx("badge", result.origin === "ia" ? "accent-soft" : "bg-white/5 text-zinc-400")}>
                    {result.origin === "ia" ? "Rédigé par l'IA" : "Hors-ligne"}
                  </span>
                  <span className="text-xs text-zinc-500">
                    {result.kind === "création" ? "Nouveau prompt" : "Version améliorée"}
                  </span>
                </div>
                <h2 className="mt-2.5 break-words text-xl font-semibold leading-snug text-zinc-50">{result.title}</h2>
              </div>
              <button type="button" onClick={resetAll} className="icon-btn" aria-label="Fermer le résultat">
                <X className="h-5 w-5" />
              </button>
            </div>

            {result.changes.length > 0 && (
              <div className="border-b border-white/[0.07] bg-white/[0.02] p-5">
                <p className="label">Ce qui a été amélioré</p>
                <ul className="space-y-2.5">
                  {result.changes.map((change, index) => (
                    <li key={index} className="flex gap-2.5 text-sm leading-relaxed text-zinc-300">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                      <span className="min-w-0 break-words">{change}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="p-5">
              <label htmlFor="result-prompt" className="label">
                Prompt final <span className="font-normal text-zinc-500">· modifiable</span>
              </label>
              <textarea
                id="result-prompt"
                rows={12}
                value={result.prompt}
                onChange={(event) => setResult({ ...result, prompt: event.target.value })}
                className="field min-h-64 font-mono text-[14.5px] leading-relaxed"
              />
              {result.notes && <p className="mt-3 text-sm leading-relaxed text-zinc-400">{result.notes}</p>}
            </div>

            <div className="space-y-3 border-t border-white/[0.07] p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_auto]">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => copy(result.prompt)}
                >
                  <Copy className="h-5 w-5" />
                  Copier le prompt
                </button>
                <button
                  type="button"
                  className="btn-ai"
                  onClick={() =>
                    setSaveDraft({
                      title: result.title,
                      content: result.prompt,
                      category: result.category,
                      tags: result.tags,
                    })
                  }
                >
                  <BookmarkPlus className="h-5 w-5" />
                  Enregistrer
                </button>
                {past.length > 0 && (
                  <button type="button" className="btn-ghost" onClick={undo}>
                    <Undo2 className="h-4 w-4" />
                    Annuler
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button type="button" className="btn-ghost" disabled={!!busy} onClick={() => runTransform("allonger")}>
                  {busyLabel("allonger") ? <Spinner /> : <Maximize2 className="h-4 w-4" />}
                  Rallonger
                  {!aiReady && <Lock className="h-3.5 w-3.5 opacity-60" />}
                </button>
                <button type="button" className="btn-ghost" disabled={!!busy} onClick={() => runTransform("simplifier")}>
                  {busyLabel("simplifier") ? <Spinner /> : <Minimize2 className="h-4 w-4" />}
                  Simplifier
                  {!aiReady && <Lock className="h-3.5 w-3.5 opacity-60" />}
                </button>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={!!busy}
                  aria-expanded={translateOpen}
                  onClick={() => {
                    if (requireAi()) setTranslateOpen((value) => !value);
                  }}
                >
                  {busy && busy.startsWith("traduire") ? <Spinner /> : <Languages className="h-4 w-4" />}
                  Traduire
                  {!aiReady && <Lock className="h-3.5 w-3.5 opacity-60" />}
                </button>
                <button type="button" className="btn-ghost" disabled={!!busy} onClick={runVariants}>
                  {busyLabel("variantes") ? <Spinner /> : <Layers className="h-4 w-4" />}
                  Variantes
                  {!aiReady && <Lock className="h-3.5 w-3.5 opacity-60" />}
                </button>
                {translateOpen && (
                  <div className="fade-up col-span-2 flex gap-2 sm:col-span-4">
                    <button type="button" className="chip flex-1 justify-center" onClick={() => runTransform("traduire-anglais")}>
                      En anglais
                    </button>
                    <button type="button" className="chip flex-1 justify-center" onClick={() => runTransform("traduire-francais")}>
                      En français
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {result && variants && (
          <section className="fade-up space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-zinc-100">Trois variantes</h3>
              <button type="button" className="icon-btn" onClick={() => setVariants(null)} aria-label="Fermer les variantes">
                <X className="h-5 w-5" />
              </button>
            </div>
            {variants.map((variant, index) => (
              <article key={index} className="card p-5">
                <p className="text-sm font-semibold text-[var(--accent)]">{variant.label}</p>
                <p className="mt-2.5 whitespace-pre-wrap break-words font-mono text-[13.5px] leading-relaxed text-zinc-300">
                  {variant.prompt}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className="btn-primary min-h-11 flex-1 sm:flex-none" onClick={() => copy(variant.prompt)}>
                    <Copy className="h-4 w-4" />
                    Copier
                  </button>
                  <button
                    type="button"
                    className="btn-ghost flex-1 sm:flex-none"
                    onClick={() =>
                      pushResult(
                        { ...result, prompt: variant.prompt, notes: `Variante « ${variant.label} »`, changes: [] },
                        result,
                      )
                    }
                  >
                    Utiliser
                  </button>
                  <button
                    type="button"
                    className="btn-ghost flex-1 sm:flex-none"
                    onClick={() =>
                      setSaveDraft({
                        title: `${result.title} · ${variant.label}`.slice(0, 120),
                        content: variant.prompt,
                        category: result.category,
                        tags: result.tags,
                      })
                    }
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    Enregistrer
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>

      <PromptFormSheet
        open={saveDraft !== null}
        onClose={() => setSaveDraft(null)}
        heading="Enregistrer dans la bibliothèque"
        submitLabel="Enregistrer"
        initial={saveDraft ?? EMPTY_DRAFT}
        suggestedTags={existingTags}
        onSubmit={saveToLibrary}
      />
    </div>
  );
}
