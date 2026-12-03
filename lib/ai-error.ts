/** Turns an AI Gateway failure into a message the user can act on. */
export function aiErrorMessage(e: unknown, fallback: string) {
  const msg = String((e as { message?: string })?.message || '');
  const code = (e as { statusCode?: number })?.statusCode;
  if (/credit|free tier|top-up|budget|spend/i.test(msg) || code === 402)
    return "Plus de crédit IA sur ton compte Vercel (ou plafond atteint). Recharge-le dans Vercel → AI Gateway → Top up, puis réessaie.";
  if (code === 429) return 'Trop de demandes d\'un coup, réessaie dans une minute.';
  return fallback;
}
