import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { languageOptions, translate } from "@/lib/i18n";
import type { Language } from "@/lib/types";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("manikanta-language");
    if (saved === "hi" || saved === "te" || saved === "en") setLanguage(saved);
  }, []);

  useEffect(() => {
    console.log("language effect", language);
    document.documentElement.lang = language;
    window.localStorage.setItem("manikanta-language", language);
  }, [language]);

  const value = useMemo(
    () => ({ language, setLanguage, t: (key: string) => translate(language, key) }),
    [language],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used inside LanguageProvider");
  return context;
}

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useLanguage();
  return (
    <div className="flex items-center gap-1 rounded-full border border-border/70 bg-background/40 p-1" aria-label="Language">
      {languageOptions.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={language === option.value}
          aria-label={option.label}
          onClick={() => { console.log("language click", option.value); setLanguage(option.value); }}
          className={`min-h-8 rounded-full px-2.5 text-[11px] font-semibold tracking-wide transition-colors ${
            language === option.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {compact ? option.short : option.label}
        </button>
      ))}
    </div>
  );
}
