/**
 * Il bilancio della giornata: calorie e tre barre, una per macronutriente.
 *
 * Sono linee guida, non una bilancia: la barra si colora di verde dentro
 * una tolleranza larga, e il numero mancante non è mai un rimprovero.
 */
import { T, interpola } from '../i18n';
import { giudizio, kcalDa } from '../dominio/nutrizione.ts';
import type { Obiettivi } from '../dominio/nutrizione.ts';
import type { Valori } from '../dominio/tipi.ts';

interface Props {
  titolo: string;
  avuto: Valori;
  obiettivo: Obiettivi;
  /** Quanti piatti non hanno valori: il totale è per difetto. */
  senza?: number;
}

const MACRO = [
  { chiave: 'proteine', nome: () => T.nutrizione.proteine },
  { chiave: 'carboidrati', nome: () => T.nutrizione.carboidrati },
  { chiave: 'grassi', nome: () => T.nutrizione.grassi },
  { chiave: 'fibra', nome: () => T.nutrizione.fibra },
] as const;

export function Bilancio({ titolo, avuto, obiettivo, senza = 0 }: Props) {
  const kcal = kcalDa(avuto);
  const scarto = obiettivo.kcal - kcal;
  // Il consiglio arriva solo quando lo scarto conta davvero: le quantità
  // non le decide l'app, quindi si suggerisce come muoverle, non quanto.
  const stato = giudizio(kcal, obiettivo.kcal);
  const consiglio =
    stato === 'sotto'
      ? interpola(T.nutrizione.consiglioSotto, { n: scarto })
      : stato === 'sopra'
        ? interpola(T.nutrizione.consiglioSopra, { n: -scarto })
        : null;

  return (
    <section class="bilancio">
      <div class="bilancio__testa">
        <p class="nodo__etichetta">{titolo}</p>
        <p class="bilancio__kcal" data-stato={giudizio(kcal, obiettivo.kcal)}>
          {interpola(T.nutrizione.kcalSu, { avuto: kcal, obiettivo: obiettivo.kcal })}
        </p>
      </div>

      <div class="bilancio__macro">
        {MACRO.map(({ chiave, nome }) => {
          const quanto = avuto[chiave];
          const meta = obiettivo[chiave];
          const parte = meta <= 0 ? 0 : Math.min(1.3, quanto / meta);
          return (
            <div class="macro" key={chiave} data-stato={giudizio(quanto, meta)}>
              <div class="macro__riga">
                <span>{nome()}</span>
                <span class="micro">{interpola(T.nutrizione.grammiSu, { avuto: quanto, obiettivo: meta })}</span>
              </div>
              <div class="macro__barra" aria-hidden="true">
                <div style={`width:${Math.round(parte * 100 / 1.3)}%`} />
              </div>
            </div>
          );
        })}
      </div>

      {consiglio !== null && <p class="micro bilancio__consiglio">{consiglio}</p>}
      {senza > 0 && <p class="micro">{interpola(T.nutrizione.mancanoValori, { n: senza })}</p>}
    </section>
  );
}
