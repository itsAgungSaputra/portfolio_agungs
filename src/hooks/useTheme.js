import { useSyncExternalStore } from "react";

const listeners = new Set();

const isDarkNow = () => document.documentElement.classList.contains("dark");

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// First visits start in the morning; the room looks its best in daylight.
export const applySavedTheme = () => {
  document.documentElement.classList.toggle("dark", localStorage.getItem("theme") === "dark");
};

const toggleTheme = () => {
  const nextIsDark = !isDarkNow();
  document.documentElement.classList.toggle("dark", nextIsDark);
  localStorage.setItem("theme", nextIsDark ? "dark" : "light");
  listeners.forEach((listener) => listener());
};

export const useTheme = () => {
  const isDark = useSyncExternalStore(subscribe, isDarkNow);
  return { isDark, toggleTheme };
};
