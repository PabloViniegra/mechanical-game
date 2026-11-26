import { PALETTE as C } from './palette.js';

// Sprites pixel art definidos como mapas de caracteres.
// '.' es transparente; el resto se resuelve con la paleta de cada sprite.
// El constructor añade un contorno oscuro de 1 px automáticamente.

export const OUTLINE = C.ink;

// Halo de los especiales y del jefe; el mismo color marca su etiqueta.
export const ZOMBIE_ACCENTS = {
  masked: C.bone,
  splitter: C.sick,
  summoner: C.salmon,
  shifter: C.cold,
  boss: C.rust,
  boss_grave: C.rust,
  boss_forest: C.sick,
  boss_dunes: C.ember,
  boss_peaks: C.cold,
  crate: C.flame,
  rune: C.cold,
};

export const ZOMBIE_PALETTES = {
  walker: {
    h: C.earth, s: C.lichen, S: C.moss, e: C.salmon, m: C.blood, w: C.bone,
    t: C.cold, T: C.slate, b: C.rust, p: C.mud, P: C.earth, f: C.ink,
  },
  runner: {
    h: C.moss, s: C.sick, S: C.lichen, e: C.flame, m: C.blood, w: C.bone,
    t: C.rust, T: C.blood, b: C.ink, p: C.slate, P: C.night, f: C.ink,
  },
  brute: {
    h: C.ink, s: C.lichen, S: C.moss, e: C.salmon, m: C.blood, w: C.bone,
    t: C.mud, T: C.earth, b: C.rust, p: C.slate, P: C.night, f: C.ink,
  },
  // Capucha oscura que le tapa media cara.
  masked: {
    h: C.slate, s: C.moss, S: C.slate, e: C.bone, m: C.blood, w: C.bone,
    t: C.slate, T: C.night, b: C.rust, p: C.night, P: C.ink, f: C.ink,
  },
  // Hinchado y en carne viva: revienta en corredores.
  splitter: {
    h: C.blood, s: C.salmon, S: C.rust, e: C.flame, m: C.blood, w: C.bone,
    t: C.moss, T: C.slate, b: C.sick, p: C.earth, P: C.night, f: C.ink,
  },
  // Mutante con brillo químico.
  shifter: {
    h: C.night, s: C.cold, S: C.slate, e: C.flame, m: C.night, w: C.bone,
    t: C.slate, T: C.night, b: C.cold, p: C.earth, P: C.night, f: C.ink,
  },
  // Nigromante con túnica y báculo incandescente.
  summoner: {
    h: C.blood, s: C.bone, S: C.dust, e: C.flame, m: C.ink, w: C.bone,
    t: C.blood, T: C.ink, b: C.salmon, p: C.night, P: C.ink, f: C.ink,
    r: C.earth, k: C.ember,
  },
  boss: {
    h: C.ink, s: C.lichen, S: C.moss, e: C.flame, m: C.blood, w: C.bone,
    t: C.blood, T: C.ink, r: C.bone, b: C.rust, p: C.earth, P: C.night,
    f: C.ink, k: C.bone,
  },
  boss_grave: {
    h: C.night, s: C.bone, S: C.dust, e: C.flame, m: C.blood, w: C.bone,
    t: C.slate, T: C.ink, r: C.bone, b: C.rust, p: C.earth, P: C.night,
    f: C.ink, k: C.dust,
  },
  boss_forest: {
    h: C.earth, s: C.lichen, S: C.moss, e: C.sick, m: C.blood, w: C.bone,
    t: C.rust, T: C.blood, r: C.mud, b: C.sick, p: C.earth, P: C.night,
    f: C.ink, k: C.bone,
  },
  boss_dunes: {
    h: C.ember, s: C.bone, S: C.dust, e: C.flame, m: C.ink, w: C.bone,
    t: C.bone, T: C.dust, r: C.earth, b: C.ember, p: C.dust, P: C.mud,
    f: C.earth, k: C.flame,
  },
  boss_peaks: {
    h: C.bone, s: C.cold, S: C.slate, e: C.flame, m: C.blood, w: C.bone,
    t: C.bone, T: C.cold, r: C.slate, b: C.cold, p: C.slate, P: C.night,
    f: C.ink, k: C.bone,
  },
  crate: { k: C.mud, w: C.earth, r: C.flame },
  rune: { k: C.slate, w: C.night, r: C.cold, e: C.bone },
};

export const WALKER = {
  body: [
    '.....hhhh....',
    '....hhhhhh...',
    '....sssshhh..',
    '....esesSSh..',
    '....sssssSS..',
    '....mwmmsSS..',
    '.....sssSS...',
    '......sS.....',
    '....tttttTT..',
    'sssstbtttTT..',
    'SSSStttbttT..',
    '....ttttttT..',
    '....tbtttTT..',
    '....tttttTT..',
    '....pppppPP..',
  ],
  legs: [
    ['....ppp.PPP..', '...ppp...PP..', '...pp....PP..', '..fff....fff.'],
    ['.....pppPP...', '.....ppPP....', '.....ppPP....', '....fffff....'],
    ['....pp..PPP..', '....pp...PP..', '...ppp...PP..', '..fff....fff.'],
  ],
};

export const BRUTE = {
  body: [
    '......hhhhh......',
    '.....hhhhhhh.....',
    '.....sssssshh....',
    '.....esessSSh....',
    '.....ssssssSS....',
    '.....mwmwmsSS....',
    '......sssssS.....',
    '....ttttttttTT...',
    'ssssstttbtttTTT..',
    'ssssstttbbttTTT..',
    'SSSSStttttttTTT..',
    '....tttttttttTT..',
    '....ttbttttttTT..',
    '....ttttttttTTT..',
    '....pppppppPPP...',
  ],
  legs: [
    ['....pppp..PPPP...', '....pppp...PPPP..', '...pppp....PPPP..', '...ppp......PPP..', '..fffff....fffff.'],
    ['......ppppPPP....', '......ppppPPP....', '......pppPPPP....', '......ppp.PPP....', '.....ffff.ffff...'],
    ['....ppp...PPPP...', '....ppp....PPP...', '...pppp....PPP...', '...ppp......PPP..', '..fffff....fffff.'],
  ],
};

// Abominación: dos cabezas de alto, costillas al aire y púas de hueso.
export const BOSS = {
  body: [
    '.......kk...kk.......',
    '.......hhhhhhh.......',
    '......hhhhhhhhh......',
    '......ssssssshh......',
    '......eseesssSS......',
    '......sssssssSS......',
    '......mwmwmwmSS......',
    '.......sssssSS.......',
    '....kttttttttttTk....',
    '..ssstttrrtrrttTTSS..',
    '.ssssttrttrttrtTTSSS.',
    '.ssssttrrtrrtttTTSSS.',
    '.SSSStttbtttttTTTSSS.',
    '.SS..tttttbbtttTT.SS.',
    '.ss..ttttttttttTT.ss.',
    '.sS..ttttbttttTTT.sS.',
    '.ww..ttttttttttTT.ww.',
    '.....ppppppppPPPP....',
  ],
  legs: [
    ['.....pppp....PPPP....', '....pppp......PPPP...', '....ppp.......PPP....', '...pppp.......PPPP...', '..ffffff.....ffffff..'],
    ['.......ppppPPPP......', '.......pppppPPP......', '.......pppp.PPP......', '.......ppp..PPP......', '......fffff.ffff.....'],
    ['.....ppp....PPPPP....', '.....ppp.....PPPP....', '....pppp......PPP....', '....ppp.......PPPP...', '..ffffff.....ffffff..'],
  ],
};

export const PLAYER = {
  rows: [
    '....hhhh........',
    '...hhhhhh.......',
    '..rrrrrrrr......',
    '...hsssses......',
    '...hssssss......',
    '....sssms.......',
    '.....sss........',
    '...cccccc.......',
    '..ccccccsssgggGG',
    '..cCcccccggggg..',
    '..cCcccccc.gg...',
    '..cCcccccc......',
    '...cccccc.......',
    '...jjjjjj.......',
    '...jjj.jjj......',
    '...jjj.jjj......',
    '...jj...jj......',
    '..bbb...bbb.....',
  ],
  palette: {
    h: C.earth, r: C.rust, s: C.dust, e: C.ink, m: C.mud, c: C.moss,
    C: C.slate, g: C.night, G: C.lichen, j: C.cold, b: C.earth,
  },
};

export const MUZZLE = {
  rows: ['.y...', 'yWWy.', 'WWWWy', 'yWWy.', '.y...'],
  palette: { y: C.ember, W: C.flame },
};

export const BARRICADE = {
  whole: ['ww...ww', 'wWw.wWw', '.wWwWw.', '..wWw..', '.wWwWw.', 'wWw.wWw', 'ww...ww'],
  broken: ['.......', '.......', '.......', '..w....', '.wW.w..', 'wWw.wWw', 'ww...ww'],
  palette: { w: C.mud, W: C.earth },
};

export const TOMB = {
  stone: ['.ggg.', 'ggGgg', 'gGGGg', 'ggGgg', 'ggggg', 'ggggg'],
  cross: ['.g.', 'ggg', '.g.', '.g.', '.g.'],
  palette: { g: C.slate, G: C.night },
};


// Tamaño en píxeles de un sprite ya construido (incluye el contorno de 1 px).
export const spriteSize = (rows, outline = true) => ({
  w: Math.max(...rows.map((r) => r.length)) + (outline ? 2 : 0),
  h: rows.length + (outline ? 2 : 0),
});

// Nigromante encapuchado con báculo de calavera en la mano izquierda.
export const SUMMONER = {
  body: [
    '.k....hhhh....',
    'kek..hhhhhh...',
    '.r...hssshh...',
    '.r...esessh...',
    '.r...ssssSS...',
    '.r....mwmSS...',
    '.r.....sSS....',
    '.r...tttttT...',
    '.r.sstbtttTT..',
    '.r..StttbtTT..',
    '.r...tttttTT..',
    '.r...tbtttTT..',
    '.r...tttttTT..',
    '.r..ttttttTT..',
    '.r..ttttttTT..',
  ],
  legs: [
    ['....ppp.PPP...', '...ppp...PP...', '...pp....PP...', '..fff....fff..'],
    ['.....pppPP....', '.....ppPP.....', '.....ppPP.....', '....fffff.....'],
    ['....pp..PPP...', '....pp...PP...', '...ppp...PP...', '..fff....fff..'],
  ],
};

// El Enterrador (Cementerio): sombrero de copa, costillas al aire y pala al hombro.
export const BOSS_GRAVE = {
  body: [
    '......hhhhhhhh.......',
    '......hhhhhhhh.......',
    '......hhhhhhhh.......',
    '....hhhhhhhhhhhh.....',
    '......ssssssshh......',
    '......eseesssSS......',
    '......sssssssSS......',
    '......mwmwmwmSS......',
    '....kttttttttttTk....',
    '..ssstttrrtrrttTTSS..',
    '.ssssttrttrttrtTTSSS.',
    '.ssssttrrtrrtttTTSSS.',
    '.SSSStttbtttttTTTSSS.',
    '.SS..tttttbbtttTT.SS.',
    '.ss..ttttttttttTT.ss.',
    '.sS..ttttbttttTTT.sS.',
    '.ww..ttttttttttTT.ww.',
    '.....ppppppppPPPP....',
  ],
  legs: BOSS.legs,
};

// El Leñador (Bosque muerto): cornamenta de ramas y hacha gigante.
export const BOSS_FOREST = {
  body: [
    '..h..h.........h..h..',
    '...hh...hhhhh...hh...',
    '....h..hhhhhhh..h....',
    '......sssssssshh.....',
    '......eseessssSS.....',
    '......ssssssssSS.....',
    '......mwmwmwmSSS.....',
    'kk.....sssssSS.......',
    'kkk.kttttttttttTk....',
    'kkssstttrrtrrttTTSS..',
    '.r.ssttrttrttrtTTSSS.',
    '.r.ssttrrtrrtttTTSSS.',
    '.r.SStttbtttttTTTSSS.',
    '.r...tttttbbtttTT.SS.',
    '.r...ttttttttttTT.ss.',
    '.r...ttttbttttTTT.sS.',
    '.r...ttttttttttTT.ww.',
    '.....ppppppppPPPP....',
  ],
  legs: BOSS.legs,
};

// La Momia (Yermo en llamas): corona solar y vendajes con ojos ardientes.
export const BOSS_DUNES = {
  body: [
    '......k..k..k........',
    '......kkkkkkk........',
    '.....hhhhhhhhh.......',
    '......TTTTTTTSS......',
    '......eTeTeTTSS......',
    '......TTTTTTTSS......',
    '......TTrrrTTSS......',
    '.......TTTTTSS.......',
    '....TTTTTTTTTTTT.....',
    '..TTTrTTTTTTTTTTTr...',
    '.TTTTTrTTTTTTTTTTrTT.',
    '.TTTTTTrTTTTTTTTrTTT.',
    '.TTTTTTTrTTTTTTrTTTT.',
    '.TT..TTTTTbbTTTTT.TT.',
    '.TT..TTTTTTTTTTTT.TT.',
    '.TT..TTTTbTTTTTTT.TT.',
    '.ww..TTTTTTTTTTTT.ww.',
    '.....ppppppppPPPP....',
  ],
  legs: BOSS.legs,
};

// El Yeti (Páramo helado): cuernos de hielo y espalda maciza de nieve.
export const BOSS_PEAKS = {
  body: [
    '....kk.........kk....',
    '...kk...hhhhh...kk...',
    '....k..hhhhhhh..k....',
    '.....hhhhhhhhhhh.....',
    '.....hseessssshh.....',
    '.....hsssssssshS.....',
    '.....hmwmwmwmshS.....',
    '....ttttttttttttt....',
    '..ttttttttttttttttt..',
    '.tttttttrrtrrttTTTTT.',
    '.ttttttrttrttrtTTTTT.',
    '.tttttttrrtrrttTTTTT.',
    '.TTTTtttbtttttTTTTTT.',
    '.TT..tttttbbtttTT.TT.',
    '.tt..ttttttttttTT.tt.',
    '.tT..ttttbttttTTT.tT.',
    '.ww..ttttttttttTT.ww.',
    '.....ppppppppPPPP....',
  ],
  legs: BOSS.legs,
};

// Runa de conjuro: piedra tallada que flota hasta que se escribe su palabra.
export const RUNE = {
  body: [
    '..kkkkk..',
    '.kwwwwwk.',
    'kwwerewwk',
    'kwerrrewk',
    'kwwerewwk',
    '.kwwwwwk.',
    '..kkkkk..',
  ],
  legs: [[], [], []],
};

// Sin piernas: la caja no anda, así que sus tres fotogramas son iguales.
export const CRATE = {
  body: [
    'kkkkkkkkk',
    'kwwwwwwwk',
    'kwwwrwwwk',
    'kwwrrrwwk',
    'kwwwrwwwk',
    'kwwwwwwwk',
    'kkkkkkkkk',
  ],
  legs: [[], [], []],
};

// Arte de cada tipo de zombi; los especiales reutilizan siluetas con otra paleta.
export const ZOMBIE_ART = {
  walker: WALKER,
  runner: WALKER,
  brute: BRUTE,
  masked: WALKER,
  splitter: BRUTE,
  summoner: SUMMONER,
  shifter: WALKER,
  boss: BOSS,
  boss_grave: BOSS_GRAVE,
  boss_forest: BOSS_FOREST,
  boss_dunes: BOSS_DUNES,
  boss_peaks: BOSS_PEAKS,
  crate: CRATE,
  rune: RUNE,
};

// Fuente bitmap de las etiquetas: mayúsculas de 5 px de alto, anchura variable.
// Va en el mismo búfer que los sprites para que el texto comparta su rejilla.
export const GLYPH_H = 5;
export const FONT = {
  A: ['.##.', '#..#', '####', '#..#', '#..#'],
  B: ['###.', '#..#', '###.', '#..#', '###.'],
  C: ['.###', '#...', '#...', '#...', '.###'],
  D: ['###.', '#..#', '#..#', '#..#', '###.'],
  E: ['####', '#...', '###.', '#...', '####'],
  F: ['####', '#...', '###.', '#...', '#...'],
  G: ['.###', '#...', '#.##', '#..#', '.###'],
  H: ['#..#', '#..#', '####', '#..#', '#..#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['...#', '...#', '...#', '#..#', '.##.'],
  K: ['#..#', '#.#.', '##..', '#.#.', '#..#'],
  L: ['#...', '#...', '#...', '#...', '####'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['.##.', '#..#', '#..#', '#..#', '.##.'],
  P: ['###.', '#..#', '###.', '#...', '#...'],
  Q: ['.##.', '#..#', '#..#', '#.#.', '.#.#'],
  R: ['###.', '#..#', '###.', '#.#.', '#..#'],
  S: ['.###', '#...', '.##.', '...#', '###.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#..#', '#..#', '#..#', '#..#', '.##.'],
  V: ['#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#..#', '#..#', '.##.', '#..#', '#..#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['####', '...#', '.##.', '#...', '####'],
  0: ['.##.', '#..#', '#..#', '#..#', '.##.'],
  1: ['.#', '##', '.#', '.#', '.#'],
  2: ['###.', '...#', '.##.', '#...', '####'],
  3: ['###.', '...#', '.##.', '...#', '###.'],
  4: ['#..#', '#..#', '####', '...#', '...#'],
  5: ['####', '#...', '###.', '...#', '###.'],
  6: ['.##.', '#...', '###.', '#..#', '.##.'],
  7: ['####', '...#', '..#.', '.#..', '.#..'],
  8: ['.##.', '#..#', '.##.', '#..#', '.##.'],
  9: ['.##.', '#..#', '.###', '...#', '.##.'],
  '+': ['...', '.#.', '###', '.#.', '...'],
  '?': ['###.', '...#', '.##.', '....', '.#..'],
  ' ': ['..', '..', '..', '..', '..'],
};

// Letras con signo: la base de FONT y hasta dos filas encima (una sola deja un
// hueco que la separa de la letra).
export const MARK_H = 2;
export const FONT_MARKS = {
  'Á': ['A', '..#.'], 'É': ['E', '..#.'], 'Í': ['I', '.#.'], 'Ó': ['O', '..#.'], 'Ú': ['U', '..#.'],
  'Ü': ['U', '#..#'], 'Ñ': ['N', '.#.#', '#.#.'],
};
