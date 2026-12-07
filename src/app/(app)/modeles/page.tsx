"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Briefcase,
  Bug,
  CheckCheck,
  ChevronDown,
  Code,
  Image as ImageIcon,
  Mail,
  PenLine,
  Pencil,
  Plus,
  Trash2,
  Wand2,
  type LucideIcon,
} from "lucide-react";
import { ChipGroup, type Option } from "@/components/controls";
import { Sheet } from "@/components/sheet";
import { useToast } from "@/components/toast";
import { BUILTIN_MODELS } from "@/lib/templates";
import { CATEGORY_STYLE, STORAGE_KEYS } from "@/lib/constants";
import { useStored } from "@/lib/storage";
import { CATEGORIES, type Category, type ModelIcon, type PromptModel } from "@/lib/types";
import { cx, uid } from "@/lib/utils";

const ICONS: Record<ModelIcon, LucideIcon> = {
  code: Code,
  book: BookOpen,
  mail: Mail,
  check: CheckCheck,
  image: ImageIcon,
  briefcase: Briefcase,
  pen: PenLine,
  bug: Bug,
};

const CATEGORY_OPTIONS: Option<Category>[] = CATEGORIES.map((item) => ({ value: item, label: item }));

interface ModelDraft {
  name: string;
  description: string;
  category: Category;
  body: string;
}

const EMPTY_DRAFT: ModelDraft = { name: "", description: "", category: "Perso", body: "" };

export default function ModelesPage() {
  const router = useRouter();
  const notify = useToast();
  const [custom, setCustom] = useStored<PromptModel[]>(STORAGE_KEYS.models, []);
  const [preview, setPreview] = useState<string | null>(null);
  const [editing, setEditing] = useState<PromptModel | null>(null);
  const [creating, setCreating] = useState(false);
  const [armed, setArmed] = useState<string | null>(null);

  const useModel = (id: string) => router.push(`/atelier?modele=${encodeURIComponent(id)}`);

  const saveModel = (id: string | null, draft: ModelDraft) => {
    if (id) {
      setCustom((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...draft, name: draft.name.trim(), description: draft.description.trim() } : item)),
      );
      notify("Modèle mis à jour");
    } else {
      setCustom((prev) => [
        {
          id: uid(),
          name: draft.name.trim(),
          description: draft.description.trim(),
          category: draft.category,
          body: draft.body,
          icon: "pen",
          builtin: false,
        },
        ...prev,
      ]);
      notify("Modèle créé");
    }
    setEditing(null);
    setCreating(false);
  };

  const removeModel = (id: string) => {
    setCustom((prev) => prev.filter((item) => item.id !== id));
    setArmed(null);
    notify("Modèle supprimé");
  };

  return (
    <div className="space-y-10">
      <header className="pt-1">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-50">Modèles & inspiration</h1>
        <p className="mt-1.5 text-[15px] leading-relaxed text-zinc-400">
          Des structures éprouvées à charger en un clic dans l&apos;Atelier, puis à personnaliser avec votre IA.
        </p>
      </header>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-zinc-50">Modèles prêts à l&apos;emploi</h2>
          <p className="text-sm text-zinc-500">Ce sont des points de départ : rien n&apos;est pré-rempli à votre place.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {BUILTIN_MODELS.map((model) => (
            <ModelCard
              key={model.id}
              model={model}
              previewOpen={preview === model.id}
              onTogglePreview={() => setPreview(preview === model.id ? null : model.id)}
              onUse={() => useModel(model.id)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-zinc-50">Mes modèles</h2>
            <p className="text-sm text-zinc-500">Vos propres structures, sauvegardées sur cet appareil.</p>
          </div>
          <button type="button" className="btn-ai shrink-0" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" />
            Nouveau
          </button>
        </div>

        {custom.length === 0 ? (
          <div className="card fade-up flex flex-col items-center px-6 py-10 text-center">
            <p className="text-base font-semibold text-zinc-100">Aucun modèle personnalisé</p>
            <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-zinc-400">
              Créez un modèle à partir d&apos;un prompt qui vous réussit souvent. Utilisez{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-[13px] text-zinc-200">{"{{sujet}}"}</code> comme
              emplacement à remplir.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {custom.map((model) => {
              const deleteArmed = armed === model.id;
              return (
                <article key={model.id} className="card fade-up flex flex-col p-5">
                  <ModelHeader model={model} />
                  <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-zinc-400">{model.body}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button type="button" className="btn-primary min-h-11 flex-1" onClick={() => useModel(model.id)}>
                      <Wand2 className="h-4 w-4" />
                      Utiliser
                    </button>
                    <button type="button" className="icon-btn" onClick={() => setEditing(model)} aria-label="Modifier le modèle">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      className={deleteArmed ? "btn-danger" : "icon-btn"}
                      onClick={() => (deleteArmed ? removeModel(model.id) : setArmed(model.id))}
                      aria-label={deleteArmed ? "Confirmer la suppression" : "Supprimer le modèle"}
                    >
                      {deleteArmed ? <span className="text-xs font-semibold">Confirmer</span> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ModelFormSheet
        open={creating}
        heading="Nouveau modèle"
        initial={EMPTY_DRAFT}
        onClose={() => setCreating(false)}
        onSubmit={(draft) => saveModel(null, draft)}
      />

      <ModelFormSheet
        open={editing !== null}
        heading="Modifier le modèle"
        initial={
          editing
            ? { name: editing.name, description: editing.description, category: editing.category, body: editing.body }
            : EMPTY_DRAFT
        }
        onClose={() => setEditing(null)}
        onSubmit={(draft) => saveModel(editing?.id ?? null, draft)}
      />
    </div>
  );
}

function ModelHeader({ model }: { model: PromptModel }) {
  const Icon = ICONS[model.icon] ?? Wand2;
  return (
    <div className="flex items-start gap-3">
      <span className="accent-soft grid h-11 w-11 shrink-0 place-items-center rounded-2xl">
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={cx("badge ring-1 ring-inset", CATEGORY_STYLE[model.category])}>{model.category}</span>
        </div>
        <h3 className="mt-2 break-words text-[17px] font-semibold leading-snug text-zinc-50">{model.name}</h3>
        {model.description && <p className="mt-1 text-sm leading-relaxed text-zinc-400">{model.description}</p>}
      </div>
    </div>
  );
}

function ModelCard({
  model,
  previewOpen,
  onTogglePreview,
  onUse,
}: {
  model: PromptModel;
  previewOpen: boolean;
  onTogglePreview: () => void;
  onUse: () => void;
}) {
  return (
    <article className="card fade-up flex flex-col p-5">
      <ModelHeader model={model} />
      {previewOpen && (
        <pre className="fade-up mt-4 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-white/[0.07] bg-black/40 p-4 font-mono text-[12.5px] leading-relaxed text-zinc-300">
          {model.body}
        </pre>
      )}
      <div className="mt-5 flex gap-2">
        <button type="button" className="btn-primary min-h-11 flex-1" onClick={onUse}>
          <Wand2 className="h-4 w-4" />
          Utiliser dans l&apos;Atelier
        </button>
        <button type="button" className="btn-ghost min-h-11" onClick={onTogglePreview} aria-expanded={previewOpen}>
          <ChevronDown className={cx("h-4 w-4 transition-transform duration-300", previewOpen && "rotate-180")} />
          <span className="sr-only sm:not-sr-only">{previewOpen ? "Masquer" : "Aperçu"}</span>
        </button>
      </div>
    </article>
  );
}

function ModelFormSheet({
  open,
  heading,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  heading: string;
  initial: ModelDraft;
  onClose: () => void;
  onSubmit: (draft: ModelDraft) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={heading}>
      {open && <ModelForm initial={initial} onClose={onClose} onSubmit={onSubmit} />}
    </Sheet>
  );
}

function ModelForm({
  initial,
  onClose,
  onSubmit,
}: {
  initial: ModelDraft;
  onClose: () => void;
  onSubmit: (draft: ModelDraft) => void;
}) {
  const [draft, setDraft] = useState<ModelDraft>(initial);
  const [error, setError] = useState<string | null>(null);

  const update = <K extends keyof ModelDraft>(key: K, value: ModelDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const submit = () => {
    if (!draft.name.trim() || !draft.body.trim()) {
      setError("Donnez un nom et un contenu à votre modèle.");
      return;
    }
    onSubmit(draft);
  };

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div>
        <label htmlFor="m-name" className="label">
          Nom
        </label>
        <input
          id="m-name"
          value={draft.name}
          maxLength={80}
          onChange={(event) => update("name", event.target.value)}
          placeholder="Ex. : Compte rendu de réunion"
          className="field"
        />
      </div>
      <div>
        <label htmlFor="m-desc" className="label">
          Description
        </label>
        <input
          id="m-desc"
          value={draft.description}
          maxLength={140}
          onChange={(event) => update("description", event.target.value)}
          placeholder="À quoi sert ce modèle ?"
          className="field"
        />
      </div>
      <div>
        <span className="label">Catégorie</span>
        <ChipGroup options={CATEGORY_OPTIONS} value={draft.category} onChange={(value) => update("category", value)} label="Catégorie du modèle" />
      </div>
      <div>
        <label htmlFor="m-body" className="label">
          Contenu du modèle
        </label>
        <textarea
          id="m-body"
          rows={10}
          value={draft.body}
          onChange={(event) => update("body", event.target.value)}
          placeholder={"# Rôle\nTu es …\n\n# Objectif\n{{sujet}}"}
          className="field min-h-56 font-mono text-[14px]"
        />
        <p className="mt-2 text-xs leading-relaxed text-zinc-500">
          Variables utiles : <span className="text-zinc-300">{"{{sujet}}"}</span>,{" "}
          <span className="text-zinc-300">{"{{contexte}}"}</span>, <span className="text-zinc-300">{"{{contraintes}}"}</span>.
        </p>
      </div>
      {error && <p className="text-sm text-rose-400">{error}</p>}
      <div className="flex gap-3 pt-1">
        <button type="button" className="btn-ghost flex-1" onClick={onClose}>
          Annuler
        </button>
        <button type="submit" className="btn-primary flex-[1.4]">
          Enregistrer le modèle
        </button>
      </div>
    </form>
  );
}
