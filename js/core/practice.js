import { matchKey } from './utils.js';

export function practiceFeedback(expected, input, { strict = false } = {}) {
  const goal = matchKey(expected, strict);
  const value = matchKey(input, strict);
  const mismatch = [...value].findIndex((letter, i) => letter !== goal[i]);
  if (mismatch !== -1) {
    const letter = goal[mismatch];
    const next = letter === ' ' ? 'un espacio' : `«${letter}»`;
    return {
      invalid: true,
      message: letter === undefined
        ? `Sobra texto desde la posición ${mismatch + 1}. Bórralo para terminar.`
        : `Posición ${mismatch + 1}: se esperaba ${next}. Corrige esa posición para seguir.`,
    };
  }
  return { invalid: false, message: value === goal ? '¡Práctica completada!' : '' };
}
