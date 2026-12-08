import { describe, expect, it } from 'vitest';
import { G, applicaSalvataggio, statoIniziale, vvc } from '../src/core/state';
import { LoadString, MostraSoldi, random } from '../src/core/util';

describe('core', () => {
  it('MostraSoldi mostra lire in migliaia oppure euro', () => {
    applicaSalvataggio(statoIniziale());
    expect(MostraSoldi(0)).toBe('0 L.');
    expect(MostraSoldi(100)).toBe('100000 L.');
    G.euro = 1;
    expect(MostraSoldi(101)).toBe('50€');
  });

  it('vvc limita i valori chiave a 0-100', () => {
    expect(vvc(-5)).toBe(0);
    expect(vvc(250)).toBe(100);
    expect(vvc(42)).toBe(42);
    expect(vvc(Number.NaN)).toBe(0);
  });

  it('random(n) resta in [0, n-1] e vale 0 per n <= 0', () => {
    for (let i = 0; i < 500; i++) {
      const r = random(6);
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThan(6);
    }
    expect(random(0)).toBe(0);
    expect(random(-3)).toBe(0);
  });

  it('un salvataggio parziale o manomesso viene normalizzato', () => {
    applicaSalvataggio({ Fama: 999, sesso: 'X' as 'M', voti: [0, 11, 7] });
    expect(G.Fama).toBe(100);
    expect(G.sesso).toBe('M');
    expect(G.voti).toEqual([0, 0, 7, 0, 0, 0, 0, 0, 0, 0]);
    expect(G.ScooterData.stato).toBe(-1);
  });

  it('la tabella stringhe originale e\' disponibile', () => {
    expect(LoadString(10)).toBe('Andrea Bonomi');
    expect(LoadString(999999)).toBe('');
  });

  it('versione 2026: Attesa cala di uno al giorno fino a zero', async () => {
    const { Giorno } = await import('../src/game/tempo');
    applicaSalvataggio(statoIniziale());
    G.Attesa = 2;
    await Giorno();
    expect(G.Attesa).toBe(1);
    await Giorno();
    await Giorno();
    expect(G.Attesa).toBe(0);
  });

  it('versione 2026: ResetMe assegna il nome in base al sesso corrente', async () => {
    const { ResetMe } = await import('../src/game/principale');
    applicaSalvataggio(statoIniziale());
    G.sesso = 'F';
    ResetMe(false);
    expect(G.Nome).toBe('Nessuna');
    G.sesso = 'M';
    ResetMe(false);
    expect(`${G.Nome} ${G.Cognome}`).toBe('Tizio Caio');
  });

  it('salvataggi: un file importato viene ripulito dai valori non validi', async () => {
    const { EsportaSalvataggio, ImportaSalvataggio } = await import('../src/core/state');
    applicaSalvataggio(statoIniziale());
    G.Soldi = 77;
    const b = JSON.parse(EsportaSalvataggio('prova'));
    expect(ImportaSalvataggio(JSON.stringify(b))).toBe(true);
    expect(G.Soldi).toBe(77);

    b.dati.Soldi = 'tanti';
    b.dati.Fama = 9e9;
    b.dati.Nome = 'X'.repeat(500);
    b.dati.sconosciuto = 1;
    b.dati.voti = [99, -1, 'a'];
    expect(ImportaSalvataggio(JSON.stringify(b))).toBe(true);
    expect(G.Soldi).toBe(10); // valore iniziale: quello del file non era un numero
    expect(G.Fama).toBe(100);
    expect(G.Nome.length).toBe(80);
    expect('sconosciuto' in G).toBe(false);
    expect(G.voti.slice(0, 3)).toEqual([0, 0, 0]);

    expect(ImportaSalvataggio('non sono un salvataggio')).toBe(false);
    expect(ImportaSalvataggio('{"formato":"altro","dati":{}}')).toBe(false);
  });
});
