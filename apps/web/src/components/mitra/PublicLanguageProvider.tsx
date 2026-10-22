"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  isRTL,
  isPublicLanguage,
  LANGUAGE_NAMES,
  MESSAGES,
  type PublicLanguage,
  type PublicMessages,
} from "@/i18n/config";

type LanguageContextValue = {
  language: PublicLanguage;
  setLanguage: (language: PublicLanguage) => void;
  messages: PublicMessages;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "mitra-public-language";

function browserLanguage(): PublicLanguage {
  if (typeof navigator === "undefined") return "en";

  const value = navigator.language.toLowerCase().split("-")[0];

  return isPublicLanguage(value)
    ? value
    : "en";
}

export function PublicLanguageProvider({
  children,
  initialLanguage,
}: {
  children: ReactNode;
  initialLanguage?: PublicLanguage;
}) {
  const [language, setLanguageState] = useState<PublicLanguage>(initialLanguage ?? "en");

  useEffect(() => {
    if (initialLanguage) {
      setLanguageState(initialLanguage);
      return;
    }
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      // The default browser language still works when storage is unavailable.
    }

    if (stored && isPublicLanguage(stored)) {
      setLanguageState(stored);
      return;
    }

    setLanguageState(browserLanguage());
  }, [initialLanguage]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL(language) ? "rtl" : "ltr";
    document.body.dataset.publicLanguage = language;
  }, [language]);

  const setLanguage = (next: PublicLanguage) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Language changes remain active even if they cannot be persisted.
    }
  };

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      messages: MESSAGES[language],
    }),
    [language],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function usePublicLanguage() {
  const value = useContext(LanguageContext);

  if (!value) {
    throw new Error(
      "usePublicLanguage must be used inside PublicLanguageProvider",
    );
  }

  return value;
}

export { LANGUAGE_NAMES };
