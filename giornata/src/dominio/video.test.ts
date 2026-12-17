import test from 'node:test';
import assert from 'node:assert/strict';
import { idVideoYouTube, incorporaYouTube } from './video.ts';
import { ALLENAMENTI_SEED } from './allenamenti-seed.ts';

test('riconosce uno short, un watch e un youtu.be', () => {
  assert.equal(idVideoYouTube('https://www.youtube.com/shorts/m3f6eA9_xak'), 'm3f6eA9_xak');
  assert.equal(idVideoYouTube('https://www.youtube.com/watch?v=m3f6eA9_xak&t=10'), 'm3f6eA9_xak');
  assert.equal(idVideoYouTube('https://youtu.be/m3f6eA9_xak'), 'm3f6eA9_xak');
});

test('un indirizzo di un altro sito non diventa un video incorporato', () => {
  assert.equal(incorporaYouTube('https://example.com/video'), undefined);
  assert.equal(incorporaYouTube('http://www.youtube.com/shorts/m3f6eA9_xak'), undefined);
  assert.equal(incorporaYouTube('non un indirizzo'), undefined);
});

test('tutti i video del catalogo si possono guardare dentro l’app', () => {
  for (const allenamento of ALLENAMENTI_SEED) {
    for (const esercizio of allenamento.blocchi.flatMap((blocco) => blocco.esercizi)) {
      if (esercizio.video === undefined) continue;
      assert.ok(
        incorporaYouTube(esercizio.video)?.startsWith('https://www.youtube.com/embed/') === true,
        `${esercizio.nome}: ${esercizio.video}`,
      );
    }
  }
});
