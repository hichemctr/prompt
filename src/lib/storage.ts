"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, STORAGE_KEYS } from "./constants";
import type { AccentId, Provider, Settings } from "./types";

const CHANGE_EVENT = "atelier-storage-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function noopSubscribe() {
  return () => {};
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseValue<T>(raw: string | null, fallback: T): T {
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStored<T>(key: string, value: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Espace de stockage plein ou navigation privée : on ignore silencieusement.
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function removeStored(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Vrai uniquement côté navigateur, après hydratation. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** État persistant sur l'appareil (localStorage), synchronisé entre composants et onglets. */
export function useStored<T>(key: string, fallback: T) {
  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(key),
    () => null,
  );

  const value = useMemo(() => parseValue(raw, fallback), [raw]); // eslint-disable-line react-hooks/exhaustive-deps

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const current = parseValue(readRaw(key), fallback);
      const resolved = typeof next === "function" ? (next as (prev: T) => T)(current) : next;
      writeStored(key, resolved);
    },
    [key], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return [value, setValue] as const;
}

function normalizeSettings(input: Partial<Settings> | null | undefined): Settings {
  return {
    provider: (input?.provider ?? DEFAULT_SETTINGS.provider) as Provider,
    models: { ...DEFAULT_SETTINGS.models, ...(input?.models ?? {}) },
    keys: { ...DEFAULT_SETTINGS.keys, ...(input?.keys ?? {}) },
    accent: (input?.accent ?? DEFAULT_SETTINGS.accent) as AccentId,
  };
}

export function useSettings() {
  const [stored, setStored] = useStored<Settings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  const settings = useMemo(() => normalizeSettings(stored), [stored]);
  const update = useCallback(
    (patch: Partial<Settings>) => {
      setStored((prev) => normalizeSettings({ ...normalizeSettings(prev), ...patch }));
    },
    [setStored],
  );
  return [settings, update] as const;
}
