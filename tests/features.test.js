import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { updateView, view } from '../js/core/view.js';
import { createZombie } from '../js/core/zombie.js';
import { Game } from '../js/core/game.js';
import { keyHeatmap } from '../js/core/progress.js';
import { practiceFeedback } from '../js/core/practice.js';
import { sanitizeSettings } from '../js/core/settings.js';
import { BOSS_VARIANTS, RUNES, STRICT_ACCENTS, ZOMBIE_TYPES } from '../js/data/config.js';
import { MAPS } from '../js/data/maps.js';

beforeEach(() => updateView(1280, 720));

const withPerks = (game, ...ids) => ids.forEach((id) => {
  game.offer = [id];
  game.choose(id);
});

test('el mapa de calor clasifica cada letra por precisión y muestras', () => {
  const grid = keyHeatmap({
    a: [20, 0], // 100 % -> good
    s: [9, 1], // 90 % -> ok
    d: [8, 2], // 80 % -> warn
    ñ: [3, 7], // 30 % -> bad
    q: [2, 1], // < 5 muestras -> none
  });
  const cells = Object.fromEntries(grid.flat().map((c) => [c.key, c]));
  assert.equal(cells.a.tier, 'good');
  assert.equal(cells.s.tier, 'ok');
  assert.equal(cells.d.tier, 'warn');
  assert.equal(cells.ñ.tier, 'bad');
  assert.equal(cells.q.tier, 'none');
  assert.equal(cells.z.tier, 'none');
});

test('el modo tildes estrictas exige tildes y bonifica las palabras acentuadas', () => {
  assert.equal(sanitizeSettings({ strictAccents: true }).strictAccents, true);
  const game = new Game('normal', {}, { strictAccents: true });
  game.start();
  game.toSpawn = 0;
  const z = createZombie('walker', 'lápida', 10);
  game.zombies.push(z);
  game.type('l');
  game.type('a'); // falta la tilde
  assert.equal(game.misses, 1);
  assert.equal(z.typed, 1);
  for (const ch of 'ápida') game.type(ch);
  assert.ok(z.dead);
  assert.equal(game.score, Math.round('lápida'.length * 10 * (1 + STRICT_ACCENTS.bonus)));
});

test('la práctica respeta el modo de tildes estrictas', () => {
  assert.equal(practiceFeedback('lápida', 'lapida', { strict: false }).invalid, false);
  assert.equal(practiceFeedback('lápida', 'lapida', { strict: true }).invalid, true);
  assert.equal(practiceFeedback('lápida', 'lápida', { strict: true }).invalid, false);
});

test('el Nigromante invoca corredores periódicamente hasta ser abatido', () => {
  const summoned = [];
  const game = new Game('normal', { summon: (z) => summoned.push(z) });
  game.start();
  game.toSpawn = 0;
  const z = createZombie('summoner', 'apocalipsis', 0);
  z.x = view.w - 40;
  game.zombies.push(z);
  game.update(ZOMBIE_TYPES.summoner.summon + 0.1);
  assert.equal(summoned.length, 1);
  assert.equal(game.zombies.filter((o) => o.kind === 'runner').length, 1);
  for (const ch of 'apocalipsis') game.type(ch);
  assert.ok(z.dead);
});

test('las mejoras activas por palabra aparecen como runas y se lanzan al escribirlas', () => {
  const runes = [];
  const game = new Game('normal', { rune: (z) => runes.push(z.rune) });
  game.start();
  withPerks(game, 'pyromancer', 'cryomancer');
  game.toSpawn = 0;
  const foe = createZombie('walker', 'cerebro', 10);
  game.zombies.push(foe);
  const startX = foe.x;

  // Sinergia Archimago activa (pyromancer + cryomancer): lanzar un conjuro carga 50 % la granada.
  assert.ok(game.synergies.includes('archmage'));
  for (const ch of RUNES.cryomancer.word) game.type(ch);
  assert.ok(runes.includes('cryomancer'));
  assert.ok(game.freezeT > 0);
  assert.equal(game.grenade, 0.5);
  game.update(0.5);
  assert.equal(foe.x, startX); // congelado

  for (const ch of RUNES.pyromancer.word) game.type(ch);
  assert.ok(runes.includes('pyromancer'));
  assert.equal(foe.typed, RUNES.pyromancer.letters);
  assert.equal(game.grenade, 1);
});

test('las nuevas sinergias Espino vivo y Mártir aplican sus efectos', () => {
  const game = new Game('normal');
  game.start();
  withPerks(game, 'wire', 'quickfuse');
  game.grenade = 0;
  game.toSpawn = 1;
  const z = createZombie('walker', 'tumba', 10);
  z.x = view.barricadeX;
  game.zombies.push(z);
  game.update(0.016);
  assert.ok(z.dead);
  assert.equal(game.grenade, 0.35); // 0.10 por baja + 0.25 por Espino vivo

  const martyr = new Game('normal');
  martyr.start();
  withPerks(martyr, 'phoenix', 'adrenaline');
  martyr.toSpawn = 1;
  martyr.lives = 1;
  const attacker = createZombie('walker', 'tumba', 10);
  attacker.x = view.barricadeX;
  const bystander = createZombie('walker', 'cerebro', 0);
  martyr.zombies.push(attacker, bystander);
  martyr.update(0.016);
  assert.equal(martyr.lives, 2);
  assert.equal(bystander.typed, 2);
});

test('cada bioma tiene su propio jefe con nombre, sprite y mecánica única', () => {
  const waves = [];
  const game = new Game('normal', { wave: (info) => waves.push(info) });
  game.start();

  // Oleada 5 -> Cementerio -> El Enterrador
  game.wave = 4;
  game.nextWave(0);
  assert.equal(game.biome, 0);
  game.spawn();
  assert.equal(game.bossName, BOSS_VARIANTS.grave.name);
  assert.equal(game.boss.sprite, 'boss_grave');

  // Oleada 6 -> progresión a Bosque muerto
  game.zombies = [];
  game.nextWave(0);
  assert.equal(game.biome, 1);
  assert.equal(waves.at(-1).biomeChanged, true);
  assert.equal(MAPS[game.biome].name, 'Bosque muerto');

  // Oleada 10 -> Bosque muerto -> El Leñador (embiste al fallar)
  game.wave = 9;
  game.zombies = [];
  game.nextWave(0);
  game.spawn();
  const lumber = game.boss;
  assert.equal(lumber.bossName, BOSS_VARIANTS.forest.name);
  const beforeX = lumber.x;
  game.target = lumber;
  game.type('~'); // fallo seguro
  assert.ok(lumber.x < beforeX);

  // Oleada 15 -> Yermo en llamas -> La Momia (palabra oculta hasta fijarla)
  game.wave = 14;
  game.zombies = [];
  game.nextWave(0);
  game.spawn();
  assert.equal(game.boss.bossName, BOSS_VARIANTS.dunes.name);
  assert.equal(game.boss.masked, true);

  // Oleada 20 -> Páramo helado -> El Yeti (cambia palabra si no se le apunta)
  game.wave = 19;
  game.zombies = [];
  game.nextWave(0);
  game.spawn();
  const yeti = game.boss;
  assert.equal(yeti.bossName, BOSS_VARIANTS.peaks.name);
  assert.ok(yeti.bossShift > 0);
  const firstWord = yeti.word;
  game.update(yeti.bossShift + 0.1);
  assert.notEqual(yeti.word, firstWord);
  assert.equal(yeti.parts[yeti.part], yeti.word);
});

test('Metralla dispara un rebote extra en bajas por granada sin duplicar letras', () => {
  const game = new Game('normal');
  game.start();
  withPerks(game, 'napalm', 'ricochet');
  game.toSpawn = 0;
  // Con napalm la granada arranca 4 letras: `ojo` (3) muere, `cerebro` y `pantano` reciben 4 + 1 rebote cada uno.
  const victim = createZombie('runner', 'ojo', 0);
  victim.x = view.barricadeX + 60;
  const nearA = createZombie('walker', 'cerebro', 0);
  nearA.x = view.barricadeX + 80;
  const nearB = createZombie('walker', 'pantano', 0);
  nearB.x = view.barricadeX + 100;
  game.zombies.push(victim, nearA, nearB);
  game.grenade = 1;
  game.throwGrenade();
  assert.ok(victim.dead);
  // Sin Metralla solo rebotaría a 1 objetivo; con Metralla rebota a 2 y arranca 1 letra extra cada uno (4 + 1 = 5).
  assert.equal(nearA.typed, 5);
  assert.equal(nearB.typed, 5);
});

test('Verdugo solo bonifica la baja rematada por cargador automático, no rebotes en cadena', () => {
  const game = new Game('normal');
  game.start();
  withPerks(game, 'autoload', 'bounty', 'ricochet');
  game.toSpawn = 0;
  const main = createZombie('walker', 'tumba', 0);
  const chain = createZombie('runner', 'ojo', 0);
  chain.typed = 1; // le falta 1 letra antes de autoload (morirá por rebote)
  game.zombies.push(main, chain);
  // Escribimos 4 letras de `tumba`; la 5.ª la remata autoload y el rebote mata a `ojo`.
  for (const ch of 'tumb') game.type(ch);
  assert.ok(main.dead && chain.dead);
  const mainPts = Math.round(5 * 10 * (1 + 0.25 + 0.3));
  const chainPts = Math.round(3 * 10 * (1 + 0.25));
  assert.equal(game.score, mainPts + chainPts);
});

test('la runa Curar solo aparece si falta vida y el Nigromante congelado no invoca', () => {
  const game = new Game('normal');
  game.start();
  withPerks(game, 'medic');
  assert.equal(game.zombies.some((z) => z.rune === 'medic'), false);
  game.lives = 1;
  game.zombies = [];
  game.nextWave(0);
  game.toSpawn = 0;
  assert.equal(game.zombies.some((z) => z.rune === 'medic'), true);
  for (const ch of RUNES.medic.word) game.type(ch);
  assert.equal(game.lives, 2);

  const summoner = createZombie('summoner', 'apocalipsis', 0);
  game.zombies.push(summoner);
  game.freezeT = 10;
  game.update(ZOMBIE_TYPES.summoner.summon + 1);
  assert.equal(game.zombies.filter((o) => o.kind === 'runner').length, 0);
});

test('en modo guiado con tildes estrictas expectedWord exige tilde y no salen runas', () => {
  const game = new Game('normal', {}, { guided: true, strictAccents: true });
  game.start();
  assert.equal(game.canOffer('pyromancer'), false);
  assert.equal(game.canOffer('cryomancer'), false);
  assert.equal(game.canOffer('medic'), false);
  game.toSpawn = 0;
  const z = createZombie('walker', 'lápida', 0);
  game.zombies.push(z);
  game.selectGuidedTarget();
  game.type('l');
  assert.equal(game.expectedWord(game.target)[game.target.typed], 'á');
  game.type('a');
  assert.equal(game.misses, 1);
  game.type('á');
  assert.equal(z.typed, 2);
});
