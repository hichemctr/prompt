"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookmarkPlus, Clock, Copy, CopyPlus, Library, PencilLine, Plus, Search, Star, Trash2, Wand2 } from "lucide-react";
import { ChipGroup, Segmented, type Option } from "@/components/controls";
import { PromptFormSheet, type PromptDraft } from "@/components/prompt-form-sheet";
import { useToast } from "@/components/toast";
import { CATEGORY_STYLE, STORAGE_KEYS } from "@/lib/constants";
import { useStored } from "@/lib/storage";
import { CATEGORIES, type Category, type HistoryEntry, type SavedPrompt } from "@/lib/types";
import { copyText, cx, formatDate, normalizeText, uid } from "@/lib/utils";

type Tab = "saved" | "history";
type CategoryFilter = "Toutes" | "Favoris" | Category;

const TAB_OPTIONS: Option<Tab>[] = [
  { value: "saved", label: "Enregistrés", icon: <Library className="h-4 w-4" /> },
  { value: "history", label: "Historique", icon: <Clock className="h-4 w-4" /> },
];

const FILTER_OPTIONS: Option<CategoryFilter>[] = [
  { value: "Toutes", label: "Toutes" },
  { value: "Favoris", label: "★ Favoris" },
  ...CATEGORIES.map((item) => ({ value: item as CategoryFilter, label: item })),
];

export default function BibliothequePage() {
  const notify = useToast();
  const [library, setLibrary] = useStored<SavedPrompt[]>(STORAGE_KEYS.library, []);
  const [history, setHistory] = useStored<HistoryEntry[]>(STORAGE_KEYS.history, []);

  const [tab, setTab] = useState<Tab>("saved");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CategoryFilter>("Toutes");
  const [tag, setTag] = useState<string | null>(null);
  const [editing, setEditing] = useState<SavedPrompt | null>(null);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [armed, setArmed] = useState<string | null>(null);

  // Suppression en deux temps : le bouton doit être confirmé dans les 3 secondes.
  useEffect(() => {
    if (!armed) return;
    const timer = window.setTimeout(() => setArmed(null), 3000);
    return () => window.clearTimeout(timer);
  }, [armed]);

  const allTags = useMemo(() => Array.from(new Set(library.flatMap((item) => item.tags))).sort(), [library]);

  const filtered = useMemo(() => {
    const search = normalizeText(query.trim());
    return library
      .filter((item) => {
        if (filter === "Favoris") return item.favorite;
        if (filter !== "Toutes") return item.category === filter;
        return true;
      })
      .filter((item) => !tag || item.tags.includes(tag))
      .filter((item) => !search || normalizeText(`${item.title} ${item.content} ${item.tags.join(" ")}`).includes(search))
      .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.updatedAt - a.updatedAt);
  }, [library, query, filter, tag]);

  const copy = async (text: string) => {
    const ok = await copyText(text);
    notify(ok ? "Prompt copié" : "Copie impossible sur cet appareil", ok ? "success" : "error");
  };

  const toggleFavorite = (id: string) => {
    setLibrary((prev) => prev.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item)));
  };

  const duplicate = (item: SavedPrompt) => {
    const now = Date.now();
    const clone: SavedPrompt = {
      ...item,
      id: uid(),
      title: `${item.title} (copie)`.slice(0, 120),
      favorite: false,
      createdAt: now,
      updatedAt: now,
    };
    setLibrary((prev) => [clone, ...prev]);
    notify("Prompt dupliqué");
  };

  const removePrompt = (id: string) => {
    setLibrary((prev) => prev.filter((item) => item.id !== id));
    setArmed(null);
    notify("Prompt supprimé");
  };

  const saveEdit = (draft: PromptDraft) => {
    if (!editing) return;
    const id = editing.id;
    setLibrary((prev) => prev.map((item) => (item.id === id ? { ...item, ...draft, updatedAt: Date.now() } : item)));
    setEditing(null);
    notify("Modifications enregistrées");
  };

  const createPrompt = (draft: PromptDraft) => {
    const now = Date.now();
    setLibrary((prev) => [{ id: uid(), ...draft, favorite: false, createdAt: now, updatedAt: now }, ...prev]);
    setCreating(false);
    notify("Prompt ajouté à la bibliothèque");
  };

  const saveFromHistory = (entry: HistoryEntry) => {
    const now = Date.now();
    setLibrary((prev) => [
      {
        id: uid(),
        title: entry.title,
        content: entry.content,
        category: entry.category,
        tags: entry.tags,
        favorite: false,
        createdAt: now,
        updatedAt: now,
      },
      ...prev,
    ]);
    notify("Ajouté à la bibliothèque");
  };

  const removeHistory = (id: string) => setHistory((prev) => prev.filter((item) => item.id !== id));

  const clearHistory = () => {
    setHistory([]);
    setArmed(null);
    notify("Historique vidé");
  };

  const resetFilters = () => {
    setQuery("");
    setFilter("Toutes");
    setTag(null);
  };

  const pluralize = (count: number, word: string) => `${count} ${word}${count > 1 ? "s" : ""}`;

  return (
    <div className="space-y-6">
      <header className="flex items-end justify-between gap-4 pt-1">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-50">Bibliothèque</h1>
          <p className="mt-1.5 text-[15px] text-zinc-400">
            {tab === "saved"
              ? library.length > 0
                ? `${pluralize(library.length, "prompt")} enregistré${library.length > 1 ? "s" : ""} sur cet appareil`
                : "Vos prompts enregistrés, sur cet appareil"
              : history.length > 0
                ? `${pluralize(history.length, "création")} récente${history.length > 1 ? "s" : ""}`
                : "Vos créations récentes"}
          </p>
        </div>
        {tab === "saved" && (
          <button type="button" className="btn-primary shrink-0 px-4" onClick={() => setCreating(true)}>
            <Plus className="h-5 w-5" />
            <span className="hidden sm:inline">Nouveau</span>
          </button>
        )}
      </header>

      <Segmented<Tab> label="Section de la bibliothèque" value={tab} onChange={setTab} options={TAB_OPTIONS} />

      {tab === "saved" && (
        <>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un titre, un contenu, une étiquette…"
              aria-label="Rechercher dans la bibliothèque"
              className="field min-h-14 pl-12"
            />
          </div>

          <div className="space-y-3">
            <ChipGroup
              options={FILTER_OPTIONS}
              value={filter}
              onChange={setFilter}
              label="Filtrer par catégorie"
              wrap={false}
            />
            {allTags.length > 0 && (
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrer par étiquette">
                {allTags.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="chip chip-sm"
                    aria-pressed={tag === item}
                    onClick={() => setTag(tag === item ? null : item)}
                  >
                    #{item}
                  </button>
                ))}
              </div>
            )}
          </div>

          {library.length === 0 ? (
            <div className="card fade-up flex flex-col items-center px-6 py-14 text-center">
              <span className="accent-soft grid h-14 w-14 place-items-center rounded-2xl">
                <Library className="h-6 w-6" />
              </span>
              <h2 className="mt-5 text-lg font-semibold text-zinc-50">Votre bibliothèque est vide</h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-400">
                Créez un prompt dans l&apos;Atelier et enregistrez-le : il apparaîtra ici, prêt à être retrouvé et copié.
              </p>
              <Link href="/atelier" className="btn-primary mt-6">
                <Wand2 className="h-5 w-5" />
                Ouvrir l&apos;Atelier
              </Link>
            </div>
          ) : filtered.length === 0 ? (
            <div className="card fade-up flex flex-col items-center px-6 py-12 text-center">
              <p className="text-base font-semibold text-zinc-100">Aucun résultat</p>
              <p className="mt-1.5 text-sm text-zinc-400">Essayez un autre mot-clé ou retirez les filtres.</p>
              <button type="button" className="btn-ghost mt-5" onClick={resetFilters}>
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {filtered.map((item) => {
                const open = openId === item.id;
                const deleteArmed = armed === `p:${item.id}`;
                return (
                  <li key={item.id} className="card fade-up p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cx("badge ring-1 ring-inset", CATEGORY_STYLE[item.category])}>{item.category}</span>
                          {item.tags.slice(0, 3).map((itemTag) => (
                            <span key={itemTag} className="text-xs text-zinc-500">
                              #{itemTag}
                            </span>
                          ))}
                        </div>
                        <h3 className="mt-2.5 break-words text-[17px] font-semibold leading-snug text-zinc-50">{item.title}</h3>
                        <p
                          className={cx(
                            "mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-zinc-400",
                            !open && "line-clamp-2",
                          )}
                        >
                          {item.content}
                        </p>
                        <button
                          type="button"
                          onClick={() => setOpenId(open ? null : item.id)}
                          className="mt-1.5 text-xs font-semibold text-[var(--accent)]"
                        >
                          {open ? "Réduire" : "Voir tout"}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(item.id)}
                        className="icon-btn"
                        aria-pressed={item.favorite}
                        aria-label={item.favorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                      >
                        <Star
                          className={cx("h-5 w-5", item.favorite && "fill-[var(--accent)] text-[var(--accent)]")}
                        />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button type="button" className="btn-primary min-h-11 flex-1 sm:flex-none" onClick={() => copy(item.content)}>
                        <Copy className="h-4 w-4" />
                        Copier
                      </button>
                      <button type="button" className="btn-ghost" onClick={() => setEditing(item)}>
                        <PencilLine className="h-4 w-4" />
                        Modifier
                      </button>
                      <button type="button" className="btn-ghost" onClick={() => duplicate(item)}>
                        <CopyPlus className="h-4 w-4" />
                        Dupliquer
                      </button>
                      <button
                        type="button"
                        className={deleteArmed ? "btn-danger" : "btn-ghost"}
                        onClick={() => (deleteArmed ? removePrompt(item.id) : setArmed(`p:${item.id}`))}
                      >
                        <Trash2 className="h-4 w-4" />
                        {deleteArmed ? "Confirmer" : "Supprimer"}
                      </button>
                    </div>
                    <p className="mt-3 text-xs text-zinc-500">Modifié le {formatDate(item.updatedAt)}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {tab === "history" && (
        <>
          {history.length === 0 ? (
            <div className="card fade-up flex flex-col items-center px-6 py-14 text-center">
              <span className="accent-soft grid h-14 w-14 place-items-center rounded-2xl">
                <Clock className="h-6 w-6" />
              </span>
              <h2 className="mt-5 text-lg font-semibold text-zinc-50">Aucun historique pour le moment</h2>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-zinc-400">
                Chaque prompt généré dans l&apos;Atelier est sauvegardé automatiquement ici.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-zinc-400">Les 80 dernières créations sont conservées.</p>
                <button
                  type="button"
                  className={armed === "history" ? "btn-danger" : "btn-ghost"}
                  onClick={() => (armed === "history" ? clearHistory() : setArmed("history"))}
                >
                  <Trash2 className="h-4 w-4" />
                  {armed === "history" ? "Confirmer" : "Vider"}
                </button>
              </div>
              <ul className="space-y-3">
                {history.map((entry) => {
                  const deleteArmed = armed === `h:${entry.id}`;
                  return (
                    <li key={entry.id} className="card fade-up p-4 sm:p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cx("badge ring-1 ring-inset", CATEGORY_STYLE[entry.category])}>{entry.category}</span>
                        <span className="text-xs text-zinc-500">
                          {entry.origin === "ia" ? "Rédigé par l'IA" : "Hors-ligne"} · {formatDate(entry.createdAt)}
                        </span>
                      </div>
                      <h3 className="mt-2.5 break-words text-[17px] font-semibold leading-snug text-zinc-50">{entry.title}</h3>
                      <p className="mt-1.5 line-clamp-2 whitespace-pre-line break-words text-sm leading-relaxed text-zinc-400">
                        {entry.content}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button type="button" className="btn-primary min-h-11 flex-1 sm:flex-none" onClick={() => copy(entry.content)}>
                          <Copy className="h-4 w-4" />
                          Copier
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => saveFromHistory(entry)}>
                          <BookmarkPlus className="h-4 w-4" />
                          Enregistrer
                        </button>
                        <button
                          type="button"
                          className={deleteArmed ? "btn-danger" : "btn-ghost"}
                          onClick={() => (deleteArmed ? removeHistory(entry.id) : setArmed(`h:${entry.id}`))}
                        >
                          <Trash2 className="h-4 w-4" />
                          {deleteArmed ? "Confirmer" : "Supprimer"}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}

      <PromptFormSheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        heading="Modifier le prompt"
        submitLabel="Enregistrer"
        initial={
          editing
            ? { title: editing.title, content: editing.content, category: editing.category, tags: editing.tags }
            : { title: "", content: "", category: "Perso", tags: [] }
        }
        suggestedTags={allTags}
        onSubmit={saveEdit}
      />

      <PromptFormSheet
        open={creating}
        onClose={() => setCreating(false)}
        heading="Nouveau prompt"
        submitLabel="Ajouter"
        initial={{ title: "", content: "", category: "Perso", tags: [] }}
        suggestedTags={allTags}
        onSubmit={createPrompt}
      />
    </div>
  );
}
