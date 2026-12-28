"use client";

import { useSyncExternalStore } from "react";

const KEY = "matrix-motion";
const EVENT = "matrix-motion-change";
const QUERY = "(prefers-reduced-motion: reduce)";

function read(): boolean {
  if (window.matchMedia(QUERY).matches) return false;
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function setMotion(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Depolama kapalıysa tercih bu sayfada da saklanamaz
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Kod yağmuru aksın mı: cihazın "hareketi azalt" ayarı ve kullanıcının kendi seçimi */
export function useMotion(): boolean {
  return useSyncExternalStore(subscribe, read, () => true);
}
