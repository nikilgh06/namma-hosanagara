'use client';

import { createContext, useContext } from 'react';
import { DEFAULT_LANG, Lang, MessageKey, Vars, t } from '@/lib/i18n';

const LangContext = createContext<Lang>(DEFAULT_LANG);

// Fed by the root layout with the server-read language; router.refresh() after a
// toggle re-renders the layout, which passes the new value down.
export default function LanguageProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useT() {
  const lang = useContext(LangContext);
  return { lang, t: (key: MessageKey, vars?: Vars) => t(lang, key, vars) };
}
