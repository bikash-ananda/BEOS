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
}: {
  children: ReactNode;
}) {
  const [language, setLanguageState] = useState<PublicLanguage>("en");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);

    if (stored && isPublicLanguage(stored)) {
      setLanguageState(stored);
      return;
    }

    setLanguageState(browserLanguage());
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL(language) ? "rtl" : "ltr";
    document.body.dataset.publicLanguage = language;
  }, [language]);

  const setLanguage = (next: PublicLanguage) => {
    setLanguageState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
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
