import { createClient } from "@/lib/supabase/server";
import { dictionaries, type DictionaryKey, type LanguageCode } from "@/lib/i18n/dictionaries";

export async function getUserLanguage(userId: string): Promise<LanguageCode> {
  const supabase = await createClient();
  const { data } = await supabase.from("perfis").select("idioma").eq("user_id", userId).maybeSingle();
  const language = data?.idioma;
  return language && (["pt", "en", "es", "ja", "ko"] as string[]).includes(language) ? language as LanguageCode : "pt";
}

export function serverTranslator(lang: LanguageCode) {
  const dictionary = dictionaries[lang] as Partial<Record<DictionaryKey, string>>;
  return (key: DictionaryKey, params?: Record<string, string | number>) => {
    let value = dictionary[key] ?? dictionaries.pt[key] ?? key;
    for (const [name, replacement] of Object.entries(params ?? {})) {
      value = value.replace(new RegExp(`\\{${name}\\}`, "g"), String(replacement));
    }
    return value;
  };
}
