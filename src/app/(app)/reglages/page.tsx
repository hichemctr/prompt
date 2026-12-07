"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, CircleAlert, Database, Download, Eye, EyeOff, KeyRound, Palette, Plug, ShieldCheck, Upload } from "lucide-react";
import { ChipGroup, type Option } from "@/components/controls";
import { useToast } from "@/components/toast";
import { AuthModal } from "@/components/auth-modal";
import { SUPPORT_EMAIL, useAuth } from "@/lib/auth";
import { Copy, LogIn, LogOut, Mail, UserRoundCheck } from "lucide-react";
import { testConnection } from "@/lib/ai-client";
import { PROVIDER_INFO, STORAGE_KEYS } from "@/lib/constants";
import { makeTitle } from "@/lib/offline";
import { useIsClient, useSettings, useStored, removeStored } from "@/lib/storage";
import {
  ACCENTS,
  CATEGORIES,
  PROVIDERS,
  type Category,
  type HistoryEntry,
  type PromptModel,
  type Provider,
  type SavedPrompt,
  type Settings,
} from "@/lib/types";
import { cx, downloadFile, uid } from "@/lib/utils";

const PROVIDER_OPTIONS: Option<Provider>[] = PROVIDERS.map((item) => ({ value: item, label: PROVIDER_INFO[item].label }));

export default function ReglagesPage() {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 rounded-xl shimmer" />
        <div className="card h-64 shimmer" />
      </div>
    );
  }
  return <SettingsContent />;
}

function SettingsContent() {
  const [settings, updateSettings] = useSettings();
  const connected = settings.keys[settings.provider].trim().length > 0;

  return (
    <div className="space-y-8">
      <header className="pt-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50">Réglages</h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
          Connectez votre IA, personnalisez l&apos;apparence et gérez vos données.
        </p>
      </header>

      <AccountSection />

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <SectionTitle icon={<Plug className="h-4 w-4" />} title="Connexion IA" />
          <span className="pill shrink-0">
            <span className={cx("dot", !connected && "dot-muted")} />
            {connected ? "Connectée" : "Non connectée"}
          </span>
        </div>
        {/* La clé `provider` remet à zéro les brouillons quand on change de fournisseur. */}
        <ConnectionCard key={settings.provider} settings={settings} update={updateSettings} />
      </section>

      <section className="space-y-4">
        <SectionTitle icon={<Palette className="h-4 w-4" />} title="Apparence" />
        <div className="card p-5 sm:p-6">
          <p className="label">Couleur d&apos;accent</p>
          <p className="mb-4 text-sm text-zinc-400">Mise en valeur des boutons principaux et des fonctions IA.</p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {ACCENTS.map((accent) => {
              const selected = settings.accent === accent.id;
              return (
                <button
                  key={accent.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => updateSettings({ accent: accent.id })}
                  className={cx(
                    "flex flex-col items-center gap-2 rounded-2xl p-2.5 transition-colors",
                    selected ? "bg-white/[0.07]" : "hover:bg-white/[0.04]",
                  )}
                >
                  <span
                    className="h-11 w-11 rounded-full transition-transform duration-300"
                    style={{
                      background: accent.value,
                      transform: selected ? "scale(1.06)" : "scale(1)",
                      boxShadow: selected ? `0 0 0 3px #101018, 0 0 0 5px ${accent.value}` : "none",
                    }}
                  />
                  <span className={cx("text-xs font-medium", selected ? "text-zinc-100" : "text-zinc-400")}>{accent.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <DataSection />

      <section className="space-y-4">
        <SectionTitle icon={<ShieldCheck className="h-4 w-4" />} title="Confidentialité" />
        <div className="card p-5 text-sm leading-relaxed text-zinc-400 sm:p-6">
          <p>
            Vos prompts, votre historique et votre clé API restent <span className="font-semibold text-zinc-200">sur cet appareil</span>
            {" "}(stockage local du navigateur). Aucun compte n&apos;est requis et rien n&apos;est envoyé à nos serveurs.
          </p>
          <p className="mt-3">
            Lorsque vous utilisez l&apos;IA, votre demande transite par notre serveur uniquement pour être transmise au fournisseur
            que vous avez choisi, sans être conservée.
          </p>
        </div>
      </section>
    </div>
  );
}

function SectionTitle({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-zinc-400">
      <span className="text-[var(--accent)]">{icon}</span>
      {title}
    </h2>
  );
}

function ConnectionCard({ settings, update }: { settings: Settings; update: (patch: Partial<Settings>) => void }) {
  const notify = useToast();
  const provider = settings.provider;
  const info = PROVIDER_INFO[provider];

  const [draftKey, setDraftKey] = useState(settings.keys[provider]);
  const [draftModel, setDraftModel] = useState(settings.models[provider]);
  const [showKey, setShowKey] = useState(false);
  const [status, setStatus] = useState<{ kind: "idle" | "testing" | "ok" | "error"; message?: string }>({ kind: "idle" });

  const savedKey = settings.keys[provider];
  const savedModel = settings.models[provider];
  const dirty = draftKey.trim() !== savedKey || draftModel.trim() !== savedModel;

  const persist = (apiKey: string, model: string) => {
    update({
      keys: { ...settings.keys, [provider]: apiKey },
      models: { ...settings.models, [provider]: model },
    });
  };

  const save = () => {
    const model = draftModel.trim() || info.defaultModel;
    persist(draftKey.trim(), model);
    setDraftModel(model);
    notify("Réglages enregistrés");
  };

  const test = async () => {
    const apiKey = draftKey.trim();
    const model = draftModel.trim() || info.defaultModel;
    if (!apiKey) {
      setStatus({ kind: "error", message: "Collez votre clé API avant de tester la connexion." });
      return;
    }
    setStatus({ kind: "testing" });
    try {
      await testConnection({ provider, model, apiKey });
      persist(apiKey, model);
      setDraftModel(model);
      setStatus({ kind: "ok", message: `Connexion réussie avec ${model}. Votre clé est enregistrée sur cet appareil.` });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "La connexion a échoué. Vérifiez la clé et le modèle.",
      });
    }
  };

  const removeKey = () => {
    persist("", settings.models[provider]);
    setDraftKey("");
    setStatus({ kind: "idle" });
    notify("Clé supprimée de cet appareil");
  };

  return (
    <div className="card space-y-6 p-5 sm:p-6">
      <div>
        <p className="label">Fournisseur</p>
        <div className="grid grid-cols-3 gap-2">
          {PROVIDERS.map((item) => {
            const active = item === provider;
            return (
              <button
                key={item}
                type="button"
                aria-pressed={active}
                onClick={() => update({ provider: item })}
                className={cx(
                  "flex min-h-16 flex-col items-center justify-center rounded-2xl border px-2 py-2.5 text-center transition-all duration-300",
                  active
                    ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] text-zinc-50"
                    : "border-white/10 bg-white/[0.03] text-zinc-400 hover:bg-white/[0.06]",
                )}
              >
                <span className="text-sm font-semibold">{PROVIDER_INFO[item].label}</span>
                <span className="mt-0.5 hidden text-[11px] text-zinc-500 sm:block">{PROVIDER_INFO[item].description}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label htmlFor="api-key" className="label">
          Clé API {info.label}
        </label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            id="api-key"
            type={showKey ? "text" : "password"}
            value={draftKey}
            onChange={(event) => {
              setDraftKey(event.target.value);
              setStatus({ kind: "idle" });
            }}
            placeholder={info.keyPlaceholder}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="field min-h-14 pl-11 pr-14 font-mono text-[15px]"
          />
          <button
            type="button"
            onClick={() => setShowKey((value) => !value)}
            className="icon-btn absolute right-1.5 top-1/2 -translate-y-1/2"
            aria-label={showKey ? "Masquer la clé" : "Afficher la clé"}
          >
            {showKey ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-zinc-500">
          Stockée uniquement sur cet appareil.{" "}
          <a
            href={info.keyUrl}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
          >
            Obtenir une clé {info.label} →
          </a>
        </p>
      </div>

      <div>
        <label htmlFor="model" className="label">
          Modèle
        </label>
        <input
          id="model"
          value={draftModel}
          onChange={(event) => {
            setDraftModel(event.target.value);
            setStatus({ kind: "idle" });
          }}
          placeholder={info.defaultModel}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          className="field font-mono text-[15px]"
        />
        <div className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {info.models.map((item) => (
            <button
              key={item}
              type="button"
              className="chip chip-sm font-mono"
              aria-pressed={draftModel.trim() === item}
              onClick={() => {
                setDraftModel(item);
                setStatus({ kind: "idle" });
              }}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {status.kind !== "idle" && status.kind !== "testing" && status.message && (
        <div
          role="status"
          className={cx(
            "fade-up flex items-start gap-3 rounded-2xl border p-4 text-sm leading-relaxed",
            status.kind === "ok"
              ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-100"
              : "border-rose-400/25 bg-rose-400/10 text-rose-100",
          )}
        >
          {status.kind === "ok" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
          ) : (
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
          )}
          <span className="min-w-0 break-words">{status.message}</span>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" className="btn-ghost min-h-12 sm:flex-1" onClick={save} disabled={!dirty}>
          Enregistrer
        </button>
        <button
          type="button"
          className="btn-primary min-h-12 sm:flex-1"
          onClick={test}
          disabled={status.kind === "testing"}
        >
          {status.kind === "testing" ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Test en cours…
            </>
          ) : (
            <>
              <Plug className="h-4 w-4" />
              Tester la connexion
            </>
          )}
        </button>
      </div>

      {savedKey && (
        <button type="button" onClick={removeKey} className="text-sm font-medium text-rose-300/90 hover:text-rose-200">
          Supprimer la clé de cet appareil
        </button>
      )}
    </div>
  );
}

function toPrompt(raw: unknown): SavedPrompt | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const content = typeof record.content === "string" ? record.content.trim() : "";
  if (!content) return null;
  const now = Date.now();
  const category = (CATEGORIES as readonly string[]).includes(String(record.category))
    ? (record.category as Category)
    : "Perso";
  return {
    id: typeof record.id === "string" && record.id ? record.id : uid(),
    title: typeof record.title === "string" && record.title.trim() ? record.title.trim().slice(0, 120) : makeTitle(content),
    content,
    category,
    tags: Array.isArray(record.tags)
      ? record.tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean).slice(0, 8)
      : [],
    favorite: record.favorite === true,
    createdAt: typeof record.createdAt === "number" ? record.createdAt : now,
    updatedAt: typeof record.updatedAt === "number" ? record.updatedAt : now,
  };
}

function toModel(raw: unknown): PromptModel | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const body = typeof record.body === "string" ? record.body.trim() : "";
  const name = typeof record.name === "string" ? record.name.trim().slice(0, 80) : "";
  if (!body || !name) return null;
  const category = (CATEGORIES as readonly string[]).includes(String(record.category))
    ? (record.category as Category)
    : "Perso";
  return {
    id: typeof record.id === "string" && record.id ? record.id : uid(),
    name,
    description: typeof record.description === "string" ? record.description.slice(0, 140) : "",
    category,
    icon: "pen",
    body,
    builtin: false,
  };
}

function DataSection() {
  const notify = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [library, setLibrary] = useStored<SavedPrompt[]>(STORAGE_KEYS.library, []);
  const [history] = useStored<HistoryEntry[]>(STORAGE_KEYS.history, []);
  const [models, setModels] = useStored<PromptModel[]>(STORAGE_KEYS.models, []);
  const [armedReset, setArmedReset] = useState(false);
  const [importing, setImporting] = useState(false);

  const stats = useMemo(
    () => ({ prompts: library.length, models: models.length, history: history.length }),
    [library.length, models.length, history.length],
  );

  const exportLibrary = () => {
    const date = new Date().toISOString().slice(0, 10);
    const payload = {
      application: "atelier-de-prompts",
      version: 1,
      exportedAt: new Date().toISOString(),
      prompts: library,
      models,
    };
    downloadFile(`mes-prompts-${date}.json`, JSON.stringify(payload, null, 2), "application/json");
    notify("Sauvegarde téléchargée");
  };

  const importLibrary = async (file: File) => {
    setImporting(true);
    try {
      if (file.size > 5_000_000) throw new Error("Fichier trop volumineux (5 Mo maximum).");
      const data = JSON.parse(await file.text()) as { prompts?: unknown; models?: unknown };
      const incomingPrompts = Array.isArray(data.prompts) ? data.prompts.map(toPrompt).filter((item): item is SavedPrompt => item !== null) : [];
      const incomingModels = Array.isArray(data.models) ? data.models.map(toModel).filter((item): item is PromptModel => item !== null) : [];
      if (incomingPrompts.length === 0 && incomingModels.length === 0) {
        throw new Error("Aucun prompt valide trouvé dans ce fichier.");
      }

      const existingIds = new Set(library.map((item) => item.id));
      const newPrompts = incomingPrompts.filter((item) => !existingIds.has(item.id));
      const existingModelIds = new Set(models.map((item) => item.id));
      const newModels = incomingModels.filter((item) => !existingModelIds.has(item.id));

      if (newPrompts.length > 0) setLibrary((prev) => [...newPrompts, ...prev]);
      if (newModels.length > 0) setModels((prev) => [...newModels, ...prev]);
      notify(`Import réussi : ${newPrompts.length} prompt(s) et ${newModels.length} modèle(s) ajoutés`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Fichier d'import illisible", "error");
    } finally {
      setImporting(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const resetAll = () => {
    removeStored(STORAGE_KEYS.library);
    removeStored(STORAGE_KEYS.history);
    removeStored(STORAGE_KEYS.models);
    removeStored(STORAGE_KEYS.settings);
    setArmedReset(false);
    notify("Toutes les données ont été effacées");
  };

  return (
    <section className="space-y-4">
      <SectionTitle icon={<Database className="h-4 w-4" />} title="Données" />

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Prompts" value={stats.prompts} />
        <Stat label="Modèles" value={stats.models} />
        <Stat label="Historique" value={stats.history} />
      </div>

      <div className="card space-y-5 p-5 sm:p-6">
        <div>
          <h3 className="text-[15px] font-semibold text-zinc-50">Sauvegarde de la bibliothèque</h3>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">
            Exportez vos prompts et modèles dans un fichier, puis importez-le sur un autre appareil. Votre clé API n&apos;est
            jamais incluse.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" className="btn-primary min-h-12 sm:flex-1" onClick={exportLibrary}>
            <Download className="h-4 w-4" />
            Exporter (.json)
          </button>
          <button
            type="button"
            className="btn-ghost min-h-12 sm:flex-1"
            onClick={() => fileInput.current?.click()}
            disabled={importing}
          >
            <Upload className="h-4 w-4" />
            {importing ? "Import en cours…" : "Importer un fichier"}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importLibrary(file);
            }}
          />
        </div>
      </div>

      <div className="card space-y-4 border-rose-400/15 p-5 sm:p-6">
        <div>
          <h3 className="text-[15px] font-semibold text-zinc-50">Effacer toutes les données</h3>
          <p className="mt-1 text-sm leading-relaxed text-zinc-400">
            Supprime la bibliothèque, l&apos;historique, vos modèles et vos réglages, y compris la clé API enregistrée sur cet
            appareil. Action irréversible.
          </p>
        </div>
        <button
          type="button"
          className={armedReset ? "btn-danger min-h-12 w-full" : "btn-ghost min-h-12 w-full"}
          onClick={() => {
            if (armedReset) {
              resetAll();
            } else {
              setArmedReset(true);
              window.setTimeout(() => setArmedReset(false), 3500);
            }
          }}
        >
          {armedReset ? "Appuyez à nouveau pour tout effacer" : "Effacer toutes mes données"}
        </button>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card flex flex-col items-center justify-center p-4 text-center">
      <span className="text-2xl font-bold tabular-nums text-zinc-50">{value}</span>
      <span className="mt-1 text-xs font-medium text-zinc-500">{label}</span>
    </div>
  );
}


function AccountSection() {
  const { user, signOut } = useAuth();
  const notify = useToast();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <UserRoundCheck className="h-5 w-5 text-[var(--accent)]" />
          <h2 className="text-lg font-semibold text-zinc-50">Compte utilisateur</h2>
        </div>
        {user && (
          <span className="rounded-full bg-[var(--accent)]/15 px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            {user.verified ? "Vérifié" : "Invité"}
          </span>
        )}
      </div>

      <div className="card space-y-4 p-5 sm:p-6">
        {user ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-zinc-50">{user.name}</p>
              <p className="mt-0.5 truncate text-sm text-zinc-400">
                {user.contact} · via {user.provider}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                signOut();
                notify("Vous êtes déconnecté.");
              }}
              className="btn-ghost min-h-11 shrink-0 px-4 text-sm"
            >
              <LogOut className="h-4 w-4" /> Se déconnecter
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-zinc-400">
              Connectez-vous ou créez un compte avec vérification par e-mail / SMS, ou en un clic avec Google, Apple,
              Microsoft ou GitHub.
            </p>
            <button type="button" onClick={() => setAuthOpen(true)} className="btn-primary min-h-12 w-full">
              <LogIn className="h-4 w-4" /> Se connecter / S&apos;inscrire
            </button>
          </div>
        )}
      </div>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </section>
  );
}

function SupportSection() {
  const notify = useToast();

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      notify("E-mail du support copié !");
    } catch {
      notify("Impossible de copier l'e-mail.", "error");
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2.5">
        <Mail className="h-5 w-5 text-[var(--accent)]" />
        <h2 className="text-lg font-semibold text-zinc-50">Aide &amp; Contact support</h2>
      </div>

      <div className="card space-y-4 p-5 sm:p-6">
        <p className="text-sm leading-relaxed text-zinc-400">
          Un bug sur le site, un problème de connexion ou une question ? Utilisez le bouton d&apos;assistance IA en bas à
          droite ou contactez directement le support :
        </p>
        <p className="break-all rounded-xl border border-white/10 bg-zinc-950/60 px-4 py-3 font-mono text-sm font-semibold text-zinc-100">
          {SUPPORT_EMAIL}
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button type="button" onClick={() => void copyEmail()} className="btn-ghost min-h-12 w-full">
            <Copy className="h-4 w-4" /> Copier l&apos;adresse
          </button>
          <a
            href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Signalement de problème sur l'application")}`}
            className="btn-primary min-h-12 w-full"
          >
            <Mail className="h-4 w-4" /> Envoyer un e-mail
          </a>
        </div>
      </div>
    </section>
  );
}
