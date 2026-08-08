"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { dictionaries, supportedLanguages, type DictionaryKey, type LanguageCode } from "./dictionaries";

export type TranslationFunction = (key: DictionaryKey, params?: Record<string, string | number>) => string;

type TranslationContextType = {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  t: TranslationFunction;
};

const LanguageContext = createContext<TranslationContextType | undefined>(undefined);

export function LanguageProvider({
  children,
  initialLang = "pt",
}: {
  children: ReactNode;
  initialLang?: LanguageCode;
}) {
  const [lang, setLangState] = useState<LanguageCode>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("fechou_lang") as LanguageCode;
      if (saved && supportedLanguages.some((l) => l.code === saved)) {
        return saved;
      }
    }
    return initialLang;
  });

  function setLang(code: LanguageCode) {
    setLangState(code);
    try {
      localStorage.setItem("fechou_lang", code);
      document.cookie = `fechou_lang=${code}; path=/; max-age=31536000`;
    } catch {}
  }

  function t(key: DictionaryKey, params?: Record<string, string | number>): string {
    const dict = (dictionaries[lang] || dictionaries.pt) as Partial<Record<DictionaryKey, string>>;
    let text = dict[key] || dictionaries.pt[key] || String(key);

    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      });
    }

    return text;
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      lang: "pt" as LanguageCode,
      setLang: () => {},
      t: (key: DictionaryKey, params?: Record<string, string | number>) => {
        let text = dictionaries.pt[key] || String(key);
        if (params) {
          Object.entries(params).forEach(([k, v]) => {
            text = text.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
          });
        }
        return text;
      },
    };
  }
  return context;
}
