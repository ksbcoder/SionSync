import { describe, it, expect } from 'vitest';
import { construirPrompt, lineasInventadas } from './dividirLetra.ts';

const sec = (...letras: string[]) => letras.map((letra) => ({ letra }));

const LETRA = `Coro:
Señor mi Dios, al contemplar los cielos,
el firmamento y las estrellas mil.

Verso 2
Al recorrer los montes y los valles
y ver las bellas flores al pasar,

(Coro)`;

describe('lineasInventadas', () => {
  it('acepta las líneas tal como se pegaron, agrupadas en secciones', () => {
    const r = lineasInventadas(
      sec('Señor mi Dios, al contemplar los cielos,\nel firmamento y las estrellas mil.',
        'Al recorrer los montes y los valles\ny ver las bellas flores al pasar,'),
      LETRA,
    );
    expect(r).toEqual([]);
  });

  it('acepta el coro repetido aunque en la letra solo diga "(Coro)"', () => {
    const coro = 'Señor mi Dios, al contemplar los cielos,\nel firmamento y las estrellas mil.';
    expect(lineasInventadas(sec(coro, 'Al recorrer los montes y los valles', coro), LETRA)).toEqual([]);
  });

  it('no le importan mayúsculas, tildes ni signos de puntuación', () => {
    expect(lineasInventadas(sec('senor mi dios al contemplar los cielos'), LETRA)).toEqual([]);
  });

  it('acepta renglones unidos o partidos distinto que en el original', () => {
    expect(lineasInventadas(sec('los cielos, el firmamento'), LETRA)).toEqual([]);
  });

  it('ignora los acordes escritos entre corchetes dentro de la letra', () => {
    expect(lineasInventadas(sec('Cuán grande es Él'), '[G]Cuán grande [D]es [Em]Él')).toEqual([]);
  });

  it('marca una línea con palabras que no estaban en la letra', () => {
    expect(lineasInventadas(sec('Señor mi Dios, aleluya amén'), LETRA)).toEqual(['Señor mi Dios, aleluya amén']);
  });

  it('marca una palabra cambiada', () => {
    expect(lineasInventadas(sec('Señor mi Rey, al contemplar los cielos,'), LETRA))
      .toEqual(['Señor mi Rey, al contemplar los cielos,']);
  });

  it('no acepta trozos de palabras', () => {
    expect(lineasInventadas(sec('or mi Di'), LETRA)).toEqual(['or mi Di']);
  });
});

describe('construirPrompt', () => {
  it('incluye la letra pegada tal cual', () => {
    expect(construirPrompt(LETRA)).toContain(LETRA);
  });
});
