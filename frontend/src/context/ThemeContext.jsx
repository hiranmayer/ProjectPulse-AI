import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { THEME_STORAGE_KEY, ThemeContext } from "./theme-context";

function getSystemTheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getInitialTheme() {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  return savedTheme === "light" || savedTheme === "dark" ? savedTheme : getSystemTheme();
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const colorPreference = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = () => {
      if (!localStorage.getItem(THEME_STORAGE_KEY)) {
        setTheme(colorPreference.matches ? "dark" : "light");
      }
    };
    const syncStoredTheme = (event) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      setTheme(savedTheme === "light" || savedTheme === "dark" ? savedTheme : getSystemTheme());
    };

    colorPreference.addEventListener("change", updateSystemTheme);
    window.addEventListener("storage", syncStoredTheme);
    return () => {
      colorPreference.removeEventListener("change", updateSystemTheme);
      window.removeEventListener("storage", syncStoredTheme);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    setTheme(nextTheme);
  }, [theme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

