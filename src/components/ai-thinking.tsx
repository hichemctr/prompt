"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

const MESSAGES = [
  "Analyse de votre idée…",
  "Identification de l'objectif…",
  "Structuration du rôle et du contexte…",
  "Rédaction du prompt…",
  "Polissage final…",
];

/** Retour visuel pendant que l'IA réfléchit et rédige. */
export function AiThinking() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % MESSAGES.length), 1700);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      role="status"
      aria-live="polite"
      className="card thinking-border fade-up p-5 sm:p-6"
    >
      <div className="flex items-center gap-4">
        <div className="ai-orb">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p key={index} className="fade-up text-[15px] font-semibold text-zinc-50">
            {MESSAGES[index]}
          </p>
          <p className="mt-0.5 text-sm text-zinc-400">Votre IA rédige un prompt sur mesure.</p>
        </div>
      </div>
      <div className="mt-6 space-y-2.5">
        <div className="shimmer h-3 w-11/12 rounded-full" />
        <div className="shimmer h-3 w-10/12 rounded-full" />
        <div className="shimmer h-3 w-7/12 rounded-full" />
      </div>
    </section>
  );
}
