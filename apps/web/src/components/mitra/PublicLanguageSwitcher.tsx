"use client";

import { usePublicLanguage, LANGUAGE_NAMES } from "./PublicLanguageProvider";
import { isPublicLanguage, PUBLIC_LANGUAGES } from "@/i18n/config";

export default function PublicLanguageSwitcher() {
  const { language, setLanguage, messages } = usePublicLanguage();

  return (
    <label className="mitra-language">
      <span className="sr-only">{messages.language}</span>

      <span aria-hidden="true">🌐</span>

      <select
        value={language}
        onChange={(event) => {
          const selected = event.target.value;
          if (isPublicLanguage(selected)) setLanguage(selected);
        }}
        aria-label={messages.language}
      >
        {PUBLIC_LANGUAGES.map((code) => (
          <option key={code} value={code}>
            {LANGUAGE_NAMES[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
