import { cookies } from 'next/headers';
import type { Lang } from './i18n';

/** The language the person chose in the app (cookie), French by default. */
export async function reqLang(): Promise<Lang> {
  try { return (await cookies()).get('lang')?.value === 'en' ? 'en' : 'fr'; } catch { return 'fr'; }
}
export const pickL = (l: Lang, fr: string, en: string) => (l === 'en' ? en : fr);
