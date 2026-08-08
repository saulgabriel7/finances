"use client";

import { useTranslation } from "@/lib/i18n/context";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";

export function TranslatedText({ translationKey, params }: { translationKey: DictionaryKey; params?: Record<string, string | number> }) {
  const { t } = useTranslation();
  return <>{t(translationKey, params)}</>;
}
