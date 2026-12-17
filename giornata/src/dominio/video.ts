/**
 * Indirizzi dei video degli esercizi. Modulo puro: niente DOM.
 *
 * I video sono short di YouTube. Nell'app si guardano dentro la scheda e
 * dentro la sessione, senza aprire un'altra app: serve l'indirizzo
 * «incorporabile», che è un altro percorso dello stesso sito.
 */

/** L'identificativo del video, se l'indirizzo è di YouTube. */
export function idVideoYouTube(indirizzo: string): string | undefined {
  let url: URL;
  try {
    url = new URL(indirizzo);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'https:') return undefined;
  const host = url.hostname.replace(/^www\./, '');
  const pezzi = url.pathname.split('/').filter((pezzo) => pezzo !== '');

  let id: string | undefined;
  if (host === 'youtu.be') id = pezzi[0];
  else if (host === 'youtube.com' || host === 'm.youtube.com') {
    if (pezzi[0] === 'shorts' || pezzi[0] === 'embed' || pezzi[0] === 'v') id = pezzi[1];
    else if (pezzi[0] === 'watch') id = url.searchParams.get('v') ?? undefined;
  }
  if (id === undefined || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) return undefined;
  return id;
}

/**
 * L'indirizzo da mettere in un iframe, oppure `undefined` se il link non è
 * di YouTube: in quel caso resta il bottone che lo apre fuori.
 */
export function incorporaYouTube(indirizzo: string): string | undefined {
  const id = idVideoYouTube(indirizzo);
  if (id === undefined) return undefined;
  // rel=0 niente video di altri canali alla fine, playsinline per il telefono.
  return `https://www.youtube.com/embed/${id}?rel=0&playsinline=1&modestbranding=1`;
}
