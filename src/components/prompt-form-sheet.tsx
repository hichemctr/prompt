"use client";

import { useState, type FormEvent } from "react";
import { Sheet } from "./sheet";
import { CATEGORIES, type Category } from "@/lib/types";
import { makeTitle } from "@/lib/offline";
import { parseTags } from "@/lib/utils";

export interface PromptDraft {
  title: string;
  content: string;
  category: Category;
  tags: string[];
}

interface PromptFormSheetProps {
  open: boolean;
  onClose: () => void;
  heading: string;
  submitLabel: string;
  initial: PromptDraft;
  suggestedTags?: string[];
  onSubmit: (draft: PromptDraft) => void;
}

export function PromptFormSheet({
  open,
  onClose,
  heading,
  submitLabel,
  initial,
  suggestedTags = [],
  onSubmit,
}: PromptFormSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={heading}>
      {open && (
        <PromptForm
          initial={initial}
          suggestedTags={suggestedTags}
          submitLabel={submitLabel}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Sheet>
  );
}

interface PromptFormProps {
  initial: PromptDraft;
  suggestedTags: string[];
  submitLabel: string;
  onClose: () => void;
  onSubmit: (draft: PromptDraft) => void;
}

function PromptForm({ initial, suggestedTags, submitLabel, onClose, onSubmit }: PromptFormProps) {
  const [title, setTitle] = useState(initial.title);
  const [content, setContent] = useState(initial.content);
  const [category, setCategory] = useState<Category>(initial.category);
  const [tagText, setTagText] = useState(initial.tags.join(", "));
  const [error, setError] = useState<string | null>(null);

  const currentTags = parseTags(tagText);

  const addTag = (tag: string) => {
    const tags = parseTags(tagText);
    if (tags.includes(tag)) return;
    setTagText([...tags, tag].join(", "));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!content.trim()) {
      setError("Le contenu du prompt ne peut pas être vide.");
      return;
    }
    onSubmit({
      title: title.trim() || makeTitle(content),
      content: content.trim(),
      category,
      tags: parseTags(tagText),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="label" htmlFor="pf-title">
          Titre
        </label>
        <input
          id="pf-title"
          className="field"
          value={title}
          maxLength={120}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ex. : Relecture d'e-mail client"
        />
      </div>

      <div>
        <label className="label" htmlFor="pf-content">
          Prompt
        </label>
        <textarea
          id="pf-content"
          className="field min-h-44 text-[15px]"
          rows={8}
          value={content}
          onChange={(event) => {
            setContent(event.target.value);
            setError(null);
          }}
          placeholder="Le texte de votre prompt…"
        />
      </div>

      <div>
        <span className="label">Catégorie</span>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              className="chip"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="pf-tags">
          Étiquettes
        </label>
        <input
          id="pf-tags"
          className="field"
          value={tagText}
          onChange={(event) => setTagText(event.target.value)}
          placeholder="Séparées par des virgules, ex. : client, relance"
        />
        {suggestedTags.length > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {suggestedTags
              .filter((tag) => !currentTags.includes(tag))
              .slice(0, 10)
              .map((tag) => (
                <button key={tag} type="button" className="chip chip-sm" onClick={() => addTag(tag)}>
                  + {tag}
                </button>
              ))}
          </div>
        )}
      </div>

      {error && <p className="text-sm text-rose-400">{error}</p>}

      <div className="flex gap-3 pt-1">
        <button type="button" className="btn-ghost flex-1" onClick={onClose}>
          Annuler
        </button>
        <button type="submit" className="btn-primary flex-[1.4]">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
