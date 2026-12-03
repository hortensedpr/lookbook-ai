export function pinterestError(e: unknown) {
  const m = e instanceof Error ? e.message : '';
  if (m === 'not-connected') return Response.json({ error: 'Connecte d’abord ton compte Pinterest.' }, { status: 400 });
  if (m === 'denied') return Response.json({ error: 'Pinterest n’a pas encore autorisé l’appli à lire tes tableaux. En attendant, colle des liens ou ajoute des captures.' }, { status: 403 });
  console.error('pinterest', e);
  return Response.json({ error: 'Pinterest ne répond pas, réessaie plus tard.' }, { status: 502 });
}
