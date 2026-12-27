export const LANGUAGES = [
  { code: "es", english: "Spanish", name: "Español" },
  { code: "zh-Hans", english: "Simplified Chinese", name: "简体中文" },
  { code: "zh-Hant", english: "Traditional Chinese", name: "繁體中文" },
  { code: "vi", english: "Vietnamese", name: "Tiếng Việt" },
  { code: "tl", english: "Tagalog", name: "Tagalog" },
  { code: "ko", english: "Korean", name: "한국어" },
  { code: "ar", english: "Arabic", name: "العربية", rtl: true },
  { code: "fr", english: "French", name: "Français" },
  { code: "ht", english: "Haitian Creole", name: "Kreyòl Ayisyen" },
  { code: "ru", english: "Russian", name: "Русский" },
  { code: "pt", english: "Portuguese", name: "Português" },
  { code: "am", english: "Amharic", name: "አማርኛ" },
] as const;

export const findLanguage = (code: string) => LANGUAGES.find((l) => l.code === code);
export const isRtl = (code: string) => {
  const language = findLanguage(code);
  return language !== undefined && "rtl" in language;
};

/** The only translation the demo has. Its text is in lib/demo-es.ts. */
export const DEMO_LANGUAGE = "es";
