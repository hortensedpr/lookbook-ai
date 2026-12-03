/** Turns an AI Gateway failure into a message the user can act on. */
export function aiErrorMessage(e: unknown, fallback: string, lang: 'fr' | 'en' = 'fr') {
  const msg = String((e as { message?: string })?.message || '');
  const code = (e as { statusCode?: number })?.statusCode;
  if (/credit|free tier|top-up|budget|spend/i.test(msg) || code === 402)
    return lang === 'en' ? 'No AI credit left on your Vercel account (or the cap is reached). Top it up in Vercel → AI Gateway → Top up, then try again.'
      : "Plus de crédit IA sur ton compte Vercel (ou plafond atteint). Recharge-le dans Vercel → AI Gateway → Top up, puis réessaie.";
  if (code === 429) return lang === 'en' ? 'Too many requests at once, try again in a minute.' : 'Trop de demandes d\'un coup, réessaie dans une minute.';
  return fallback;
}
