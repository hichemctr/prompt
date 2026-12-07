"use client";

import { useEffect } from "react";
import { ACCENTS } from "@/lib/types";
import { useSettings } from "@/lib/storage";

/** Applique la couleur d'accent choisie dans Réglages à toute l'application. */
export function ThemeSync() {
  const [settings] = useSettings();

  useEffect(() => {
    const accent = ACCENTS.find((item) => item.id === settings.accent) ?? ACCENTS[0];
    const style = document.documentElement.style;
    style.setProperty("--accent", accent.value);
    style.setProperty("--accent-fg", accent.fg);
  }, [settings.accent]);

  return null;
}
