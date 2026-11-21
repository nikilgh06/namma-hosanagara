import { cookies } from 'next/headers';
import { LANG_COOKIE, Lang, MessageKey, Vars, parseLang, t } from '.';

export async function getLang(): Promise<Lang> {
  return parseLang((await cookies()).get(LANG_COOKIE)?.value);
}

// For server components and route handlers: `const { lang, t } = await getT();`
export async function getT() {
  const lang = await getLang();
  return { lang, t: (key: MessageKey, vars?: Vars) => t(lang, key, vars) };
}
