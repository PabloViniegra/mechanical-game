import {
  DIFFICULTY, WORDS, ZOMBIE_TYPES, CROSS_TIME, COMBO_STEP, MAX_MULTIPLIER, BOSS, BOSS_VARIANTS, GRENADE,
  PHRASE_WAVE, PHRASE_CHANCE, UPGRADES, UPGRADE_CHOICES, RARITY, WAVES, GUIDED,
  SYNERGIES, LOOT, PERFECT, WEAK_KEYS, STRICT_ACCENTS, RUNES,
} from '../data/config.js';
import { MAPS, mapIndex } from '../data/maps.js';
import { PALETTE as C, BLOOD, GORE } from '../data/palette.js';
import { view, gunTip } from './view.js';
import { Effects } from './effects.js';
import {
  createZombie, pickKind, pickWord, makePhrase, updateZombie, footY, chestY, reachedBarricade, isPickup,
  rescaleZombies,
} from './zombie.js';
import { rand, clamp, fold, normalizeStrict, matchKey, pick, pickWeighted } from './utils.js';

const SPLINTERS = [C.mud, C.earth, C.rust];
const FIRE = [C.ember, C.flame, C.bone, C.slate];
const FROST = [C.cold, C.bone, C.slate];
const SUMMON_SPARKS = [C.salmon, C.flame, C.blood];

// Lógica de una partida, sin DOM ni audio. Notifica con `emit`; la lista de
// eventos se mantiene en AGENTS.md.
// `weak` son las letras débiles del jugador: salen más y puntúan más.
export class Game {
  constructor(diffKey, events = {}, { guided = false, weak = [], strictAccents = false } = {}) {
    this.diffKey = diffKey;
    this.guided = guided;
    this.strictAccents = strictAccents;
    this.weak = guided ? [] : weak;
    // Palabras de cada lista con alguna letra débil; no cambian en toda la partida.
    this.weakWords = Object.fromEntries(Object.entries(WORDS).map(([size, list]) =>
      [size, list.filter((w) => this.weak.some((k) => fold(w).includes(k)))]));
    this.guidedMisses = 0;
    this.diff = DIFFICULTY[diffKey];
    this.events = events;
    this.maxLives = this.diff.lives;
    this.lives = this.diff.lives;
    this.score = 0;
    this.wave = 0;
    this.biome = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.hits = 0;
    this.misses = 0;
    // Fallos por letra esperada: el resumen final señala la que más cuesta.
    this.missedKeys = {};
    this.hitKeys = {};
    this.kills = 0;
    this.time = 0;
    this.zombies = [];
    this.effects = new Effects();
    this.target = null;
    // Palabra que el jugador está terminando a mano, mientras se resuelve su
    // baja: los logros no cuentan las que acaban rebotes, granadas o alambre.
    this.typedOut = null;
    this.toSpawn = 0;
    this.waveTotal = 0;
    this.waveDone = 0;
    this.spawnTimer = 0;
    this.bossPending = false;
    this.shake = 0;
    this.hurtFlash = 0;
    this.missFlash = 0;
    this.muzzle = 0;
    this.freezeT = 0;
    this.inGrenade = false;
    this.autoloadKill = null;
    this.over = false;
    this.perks = {};
    this.offer = null;
    this.bonus = 0;
    this.wireLeft = 0;
    this.revived = false;
    this.grenade = 0;
    // Oleada en curso sin fallos ni daño, y si la última superada lo fue.
    this.clean = true;
    this.perfect = false;
  }

  start() {
    this.nextWave(0);
  }

  get maxMultiplier() {
    return MAX_MULTIPLIER + this.perk('frenzy');
  }

  get multiplier() {
    return Math.min(this.maxMultiplier, 1 + Math.floor(this.combo / COMBO_STEP));
  }

  get comboProgress() {
    return this.multiplier >= this.maxMultiplier ? 1 : (this.combo % COMBO_STEP) / COMBO_STEP;
  }

  // Letra esperada con más fallos (o null si no hubo ninguno).
  get worstKey() {
    let worst = null;
    for (const [key, count] of Object.entries(this.missedKeys)) {
      if (!worst || count > worst.count) worst = { key, count };
    }
    return worst;
  }

  get accuracy() {
    const total = this.hits + this.misses;
    return total ? Math.round((this.hits / total) * 100) : 100;
  }

  get wpm() {
    return this.time > 3 ? Math.round(this.hits / 5 / (this.time / 60)) : 0;
  }

  get waveProgress() {
    return this.waveTotal ? this.waveDone / this.waveTotal : 0;
  }

  // Jefe vivo en pantalla, si hay alguno.
  get boss() {
    return this.zombies.find((o) => o.parts && !o.dead) ?? null;
  }

  get bossName() {
    return this.boss?.bossName ?? 'Jefe';
  }

  // Vida del jefe en pantalla (0–1), contando letras ya escritas; null si no hay.
  get bossHealth() {
    const z = this.boss;
    if (!z) return null;
    return (z.parts.length - z.part - z.typed / z.folded.length) / z.parts.length;
  }

  expectedWord(z) {
    return this.strictAccents ? z.strict : z.folded;
  }

  level(id) {
    return this.perks[id] ?? 0;
  }

  // Efecto acumulado de una mejora: nivel × valor por nivel.
  perk(id) {
    return this.level(id) * UPGRADES[id].value;
  }

  // Precio acumulado de una mejora maldita.
  curse(id) {
    return this.level(id) * (UPGRADES[id].cost ?? 0);
  }

  synergy(id) {
    const { needs, value } = SYNERGIES[id];
    return needs.every((n) => this.level(n) > 0) ? value : 0;
  }

  get synergies() {
    return Object.keys(SYNERGIES).filter((id) => this.synergy(id));
  }

  // Sinergias que se activarían al elegir `id` por primera vez.
  completes(id) {
    if (this.level(id)) return [];
    return Object.keys(SYNERGIES).filter((s) => SYNERGIES[s].needs.includes(id)
      && SYNERGIES[s].needs.every((n) => n === id || this.level(n) > 0));
  }

  // Zombis vivos que pueden recibir rebotes y metralla; las cajas no.
  get hostiles() {
    return this.zombies.filter((z) => !z.dead && !z.gone && !isPickup(z));
  }

  emit(name, data) {
    this.events[name]?.(data, this);
  }

  nextWave(bonus) {
    this.wave++;
    const prevBiome = this.biome;
    this.biome = mapIndex(this.wave);
    const biomeChanged = this.wave > 1 && this.biome !== prevBiome;
    this.bossPending = this.wave % BOSS.every === 0;
    const total = Math.round((WAVES.size + this.wave * WAVES.perWave) * (1 + this.curse('gravedigger')));
    // En la oleada del jefe le acompaña la mitad de la horda.
    this.toSpawn = this.waveTotal = this.bossPending ? 1 + Math.floor(total / 2) : total;
    this.waveDone = 0;
    this.clean = true;
    this.freezeT = 0;
    this.spawnTimer = this.guided ? 0 : WAVES.firstSpawn;
    this.wireLeft = this.perk('wire');
    this.lives = Math.min(this.maxLives, this.lives + this.perk('gravedigger'));
    if (this.level('quickfuse')) this.charge(1);
    this.spawnRunes();
    const bossVariant = this.bossPending ? BOSS_VARIANTS[MAPS[this.biome].boss] : null;
    this.emit('wave', {
      wave: this.wave, total: this.waveTotal, bonus, boss: this.bossPending,
      bossVariant, biome: this.biome, biomeChanged,
    });
  }

  // Las runas de conjuros permanecen disponibles toda la oleada hasta que se escriben.
  spawnRunes() {
    if (this.guided) return;
    const active = [];
    if (this.level('pyromancer')) active.push('pyromancer');
    if (this.level('cryomancer')) active.push('cryomancer');
    if (this.level('medic') && this.lives < this.maxLives) active.push('medic');
    active.forEach((id, i) => {
      const z = createZombie('rune', RUNES[id].word, 0);
      z.rune = id;
      z.lifeT = Infinity;
      z.x = clamp(view.w - 28, view.barricadeX + 36, view.w - 20);
      z.lane = active.length === 1 ? 0.15 : 0.12 + (i / (active.length - 1)) * 0.76;
      this.zombies.push(z);
      this.emit('spawn', z);
    });
  }

  speedFor(kind) {
    const base = ((view.spawnX - view.barricadeX) / CROSS_TIME) * this.diff.speed
      * (1 + (this.wave - 1) * WAVES.speedStep) * (1 - this.perk('frost')) * (1 + this.curse('bloodpact'));
    return ZOMBIE_TYPES[kind].speed * base * rand(0.9, 1.1);
  }

  spawn() {
    if (this.bossPending) {
      this.bossPending = false;
      this.spawnBoss();
      return;
    }
    const kind = pickKind(this.wave);
    const phrase = kind === 'brute' && this.wave >= PHRASE_WAVE && Math.random() < PHRASE_CHANCE;
    const word = phrase ? makePhrase(this.zombies) : pickWord(this.wordsFor(kind), this.zombies);
    const z = createZombie(kind, word, this.speedFor(kind));
    if (this.level('flare')) z.masked = false;
    this.place(z);
    this.zombies.push(z);
    this.emit('spawn', z);
  }

  // En el modo guiado nadie avanza: hay que aparecer ya dentro de la pantalla.
  place(z) {
    if (this.guided) z.x = Math.min(z.x, view.w - z.w / 2 - 2);
  }

  // La vista cambió de tamaño; `fromSpawnX` es el punto de aparición anterior.
  resize(fromSpawnX) {
    rescaleZombies(this.zombies, fromSpawnX);
    for (const z of this.zombies) this.place(z);
  }

  wordsFor(kind) {
    const size = ZOMBIE_TYPES[kind].words;
    const weak = this.weakWords[size];
    return weak.length && Math.random() < WEAK_KEYS.chance ? weak : WORDS[size];
  }

  // El jefe alterna frases y palabras largas; cada aparición trae una más y
  // adopta la variante, sprite y mecánica propia del bioma actual.
  spawnBoss() {
    const count = BOSS.parts + Math.floor(this.wave / BOSS.every) - 1;
    const parts = Array.from({ length: count }, (_, i) =>
      (i % 2 ? pickWord(WORDS.long, this.zombies) : makePhrase(this.zombies)));
    const variant = BOSS_VARIANTS[MAPS[this.biome].boss] ?? BOSS_VARIANTS.grave;
    const z = createZombie('boss', parts[0], this.speedFor('boss'));
    z.parts = parts;
    z.part = 0;
    z.lane = 0.5;
    z.sprite = variant.sprite;
    z.bossName = variant.name;
    z.bossMechanic = variant.mechanic;
    z.bossVariant = variant;
    if (variant.mechanic === 'masked' && !this.guided) z.masked = true;
    if (variant.mechanic === 'shift') {
      z.bossShift = variant.shift;
      z.shiftT = variant.shift;
    }
    this.place(z);
    this.zombies.push(z);
    this.emit('spawn', z);
  }

  // Recibe un carácter; se normaliza según `strictAccents`. El espacio solo
  // cuenta dentro de una frase: fuera de ella no es un fallo.
  type(c) {
    if (this.over || this.offer) return;
    const ch = matchKey(c, this.strictAccents);
    if (this.guided) {
      this.selectGuidedTarget();
      if (!this.target) return;
    }
    let z = this.target;
    if (!z) {
      // Rebotes y granadas pueden dejar palabras empezadas: se fija por la siguiente letra.
      for (const cand of this.zombies) {
        if (!cand.dead && this.expectedWord(cand)[cand.typed] === ch && (!z || cand.x < z.x)) z = cand;
      }
      // Sin nada a lo que disparar, una tecla suelta no es un error.
      if (!z) return ch === ' ' || !this.zombies.some((o) => !o.dead && !o.gone) ? undefined : this.miss(null, ch);
      this.target = z;
      this.emit('lock', z);
    }
    if (this.expectedWord(z)[z.typed] !== ch) return ch === ' ' ? undefined : this.miss(z, ch);

    const baseKey = fold(ch);
    this.hitKeys[baseKey] = (this.hitKeys[baseKey] ?? 0) + 1;
    // El premio por letra débil exige teclearla, no que la arranque un rebote.
    if (this.weak.includes(baseKey)) z.weakTyped = true;
    z.typed++;
    z.keyed++;
    this.hits++;
    this.combo++;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.shoot(z);
    if (this.finished(z)) {
      this.typedOut = { zombie: z, word: z.folded, keyed: z.keyed };
      this.autoloadKill = this.level('autoload') > 0 && z.typed < z.folded.length ? z : null;
      this.complete(z);
      this.autoloadKill = null;
      this.typedOut = null;
    }
    if (this.guided) this.selectGuidedTarget();
    this.emit('change');
  }

  // Soltar no es fallo ni rompe la racha; el coste es que el zombi vuelve a
  // avanzar, mutar o caducar como cualquier otro. En el modo guiado el
  // objetivo lo elige el juego.
  releaseTarget() {
    if (this.over || this.offer || this.guided || !this.target) return false;
    const z = this.target;
    this.target = null;
    this.emit('release', z);
    this.emit('change');
    return true;
  }

  selectGuidedTarget() {
    if (!this.target || this.target.dead || this.target.gone) {
      this.target = this.zombies.find((z) => !z.dead && !z.gone) ?? null;
      if (this.target) this.emit('lock', this.target);
    }
    if (this.target) this.target.masked = false;
  }

  finished(z) {
    return z.typed >= z.folded.length - this.perk('autoload');
  }

  // Palabra terminada: la caja se recoge, la runa se conjura, el jefe pasa de fase y el resto muere.
  complete(z) {
    if (z.loot) this.collect(z);
    else if (z.rune) this.castRune(z);
    else if (z.parts && z.part < z.parts.length - 1) this.nextPart(z);
    else this.kill(z);
  }

  miss(z, c) {
    this.misses++;
    this.clean = false;
    // La racha que perdona la dificultad y la de sangre fría se acumulan.
    const keep = this.synergy('nerves') ? 1 : 1 - (1 - this.diff.keep) * (1 - this.perk('focus'));
    this.combo = Math.floor(this.combo * keep);
    this.score = Math.max(0, this.score - this.diff.cost - this.curse('frenzy'));
    this.missFlash = 0.15;
    if (z) {
      z.shake = 0.25;
      z.wrong = c;
      const key = fold(this.expectedWord(z)[z.typed]);
      this.missedKeys[key] = (this.missedKeys[key] ?? 0) + 1;
      // El Leñador embiste hacia la barricada con cada fallo.
      if (!this.guided && z.bossMechanic === 'lunge') {
        z.x = Math.max(view.barricadeX + z.w / 2 + 4, z.x - z.bossVariant.lunge);
        this.shake = Math.max(this.shake, 0.2);
      }
    }
    this.emit('miss', z);
    if (this.guided && z && ++this.guidedMisses === GUIDED.missesPerLife) {
      this.guidedMisses = 0;
      // damage() ya notifica el cambio (y quizá el final de la partida).
      this.damage(z, 1);
      return;
    }
    this.emit('change');
  }

  shoot(z) {
    const tip = gunTip();
    const ty = chestY(z);
    this.effects.tracer(tip.x + 2, tip.y, z.x - 2, ty);
    this.effects.burst(z.x, ty, { count: 3, colors: BLOOD, force: 45, floorY: footY(z), stay: 2 });
    this.muzzle = 0.06;
    z.hit = 0.08;
    this.pushBack(z, 1.5 + this.perk('heavy'));
    this.emit('shoot', z);
  }

  // Retrocede al zombi sin sacarlo de la pantalla: fuera de ella su etiqueta
  // quedaría desconectada del sprite y el jugador no vería qué escribir.
  // Quien aún no ha entrado (x > límite) no se mueve.
  pushBack(z, dx) {
    z.x = Math.min(z.x + dx, Math.max(z.x, view.w - z.w / 2));
  }

  // Arranca n letras sin teclear: rebotes y granadas.
  chip(z, n) {
    for (let i = 0; i < n && !this.finished(z); i++) {
      z.typed++;
      if (z.folded[z.typed] === ' ') z.typed++;
    }
    z.hit = 0.08;
    if (this.finished(z)) this.complete(z);
  }

  award(z) {
    const strictBonus = this.strictAccents && z.folded !== z.strict ? STRICT_ACCENTS.bonus : 0;
    const execBonus = this.autoloadKill === z ? this.synergy('executioner') : 0;
    const gain = 1 + this.perk('bounty') + this.perk('bloodpact')
      + (z.weakTyped ? WEAK_KEYS.bonus : 0) + strictBonus + execBonus;
    const points = Math.round(z.word.length * 10 * this.multiplier * z.type.bonus * gain);
    this.score += points;
    this.effects.text(z.x, footY(z) - z.h - 4, `+${points}`, C.flame);
  }

  nextPart(z) {
    this.award(z);
    this.effects.burst(z.x, chestY(z), { count: 20, colors: GORE, force: 80, floorY: footY(z), stay: 5 });
    z.part++;
    z.word = z.parts[z.part];
    z.folded = fold(z.word);
    z.strict = normalizeStrict(z.word);
    z.typed = 0;
    z.keyed = 0;
    z.weakTyped = false;
    if (z.bossMechanic === 'masked' && !this.guided) z.masked = true;
    if (z.bossMechanic === 'shift') z.shiftT = z.bossShift;
    this.pushBack(z, BOSS.push);
    // Furia lineal: la velocidad base crece `rage` por palabra, no se compone.
    z.speed *= (1 + BOSS.rage * z.part) / (1 + BOSS.rage * (z.part - 1));
    this.release(z, BOSS.minions, { reserved: z.parts.slice(z.part + 1), gap: BOSS.minionGap });
    if (this.target === z) this.target = null;
    this.shake = 0.25;
    this.emit('part', z);
  }

  kill(z) {
    z.dead = true;
    // Rebotes, granadas y alambre abaten zombis que no son el objetivo fijado.
    if (this.target === z) this.target = null;
    this.kills++;
    this.waveDone++;
    this.award(z);
    this.charge(GRENADE.perKill * (1 + this.perk('fury')));
    // La racha se nota en el estallido: más salpicadura y, al máximo, chispas de brasa.
    const hot = this.multiplier >= this.maxMultiplier;
    this.effects.burst(z.x, chestY(z), {
      count: 26 + Math.min(this.multiplier - 1, 4) * 4,
      colors: hot ? [...GORE, C.ember, C.flame] : GORE,
      force: 90 + (hot ? 20 : 0),
      floorY: footY(z),
      stay: 5,
    });
    this.emit('kill', z);
    if (z.type.split) this.release(z, z.type.split);
    this.ricochet(z);
    this.dropLoot(z);
  }

  charge(amount) {
    const wasReady = this.grenade >= 1;
    this.grenade = Math.min(1, this.grenade + amount);
    if (!wasReady && this.grenade >= 1) this.emit('ready');
  }

  // Solo se sortean premios que sirvan ahora; sin tiempo límite no hay botín, y
  // tras la última baja de la oleada la caja se perdería antes de poder escribirla.
  dropLoot(from) {
    if (this.guided || this.wave < LOOT.from) return;
    if (this.toSpawn === 0 && !this.hostiles.length) return;
    if (Math.random() >= LOOT.chance * (this.synergy('mercenary') || 1)) return;
    const useful = Object.keys(LOOT.rewards).filter((id) =>
      (id !== 'medkit' || this.lives < this.maxLives) && (id !== 'ammo' || this.grenade < 1));
    const z = createZombie('crate', pickWord(WORDS.short, this.zombies), 0);
    z.loot = pickWeighted(useful, (id) => LOOT.rewards[id].weight);
    z.lifeT = LOOT.life;
    // Lejos de la barricada para no confundirla con un zombi a punto de golpear,
    // y del borde para que dé tiempo a leerla.
    z.x = clamp(from.x, view.barricadeX + 30, view.w - 40);
    z.lane = from.lane;
    this.zombies.push(z);
    this.emit('spawn', z);
  }

  collect(z) {
    z.dead = true;
    if (this.target === z) this.target = null;
    const reward = LOOT.rewards[z.loot];
    let label = reward.label;
    if (z.loot === 'medkit') this.lives = Math.min(this.maxLives, this.lives + 1);
    if (z.loot === 'ammo') this.charge(reward.value);
    if (z.loot === 'cash') {
      const points = Math.round(reward.value * this.multiplier);
      this.score += points;
      label = `+${points}`;
    }
    this.effects.text(z.x, footY(z) - z.h - 4, label, C.ember);
    this.effects.burst(z.x, chestY(z), { count: 16, colors: SPLINTERS, force: 70, floorY: footY(z), stay: 3 });
    this.emit('loot', z);
  }

  castRune(z) {
    z.dead = true;
    if (this.target === z) this.target = null;
    const id = z.rune;
    if (id === 'pyromancer') {
      this.shake = 0.3;
      this.effects.text(z.x, footY(z) - z.h - 4, 'FUEGO', C.ember);
      for (const h of this.hostiles) {
        if (h.dead) continue;
        this.effects.burst(h.x, chestY(h), { count: 12, colors: FIRE, force: 65, floorY: footY(h), stay: 1 });
        this.pushBack(h, 6);
        this.chip(h, RUNES.pyromancer.letters);
      }
    } else if (id === 'cryomancer') {
      this.freezeT = Math.max(this.freezeT, RUNES.cryomancer.duration);
      this.effects.text(z.x, footY(z) - z.h - 4, 'HIELO', C.cold);
      for (const h of this.hostiles) {
        this.effects.burst(h.x, chestY(h), { count: 10, colors: FROST, force: 45, floorY: footY(h), stay: 1.5 });
      }
    } else if (id === 'medic') {
      this.lives = Math.min(this.maxLives, this.lives + RUNES.medic.heal);
      this.effects.text(z.x, footY(z) - z.h - 4, '+1 VIDA', C.sick);
      this.effects.burst(z.x, chestY(z), { count: 14, colors: FROST, force: 50, floorY: footY(z), stay: 2 });
    }
    if (this.synergy('archmage')) this.charge(this.synergy('archmage'));
    this.emit('rune', z);
  }

  // Suelta `n` corredores desde el zombi; nunca encima de la barricada.
  // `reserved` son palabras aún por salir del jefe: sus iniciales deben seguir libres.
  // `gap` es la distancia mínima a la barricada.
  release(z, n, { reserved = [], gap = 40 } = {}) {
    const x = Math.max(z.x, view.barricadeX + gap);
    for (let i = 0; i < n; i++) {
      const child = createZombie('runner', pickWord(WORDS.short, this.zombies, reserved), this.speedFor('runner'));
      child.x = x + i * 10;
      child.lane = clamp(z.lane + (i - (n - 1) / 2) * 0.3, 0, 1);
      this.place(child);
      this.zombies.push(child);
      this.emit('spawn', child);
    }
    this.waveTotal += n;
  }

  // Arranca la siguiente letra a los zombis más cercanos al abatido.
  ricochet(from) {
    const extra = this.inGrenade && this.synergy('shrapnel') ? 1 : 0;
    const near = this.hostiles
      // No toca el objetivo fijado para no mover la letra que el jugador espera.
      .filter((z) => z !== this.target)
      .sort((a, b) => Math.abs(a.x - from.x) - Math.abs(b.x - from.x))
      .slice(0, this.perk('ricochet') + extra);
    for (const z of near) {
      if (z.dead) continue; // abatido por un rebote anterior en cadena
      this.effects.tracer(from.x, chestY(from), z.x, chestY(z));
      this.emit('shoot', z);
      this.chip(z, 1 + this.synergy('pierce'));
    }
  }

  throwGrenade() {
    if (this.over || this.offer || this.grenade < 1) return false;
    this.grenade = 0;
    this.shake = 0.4;
    const before = this.kills;
    const letters = GRENADE.letters + this.perk('napalm');
    this.inGrenade = true;
    for (const z of this.hostiles) {
      if (z.dead) continue; // abatido en cadena por un rebote
      this.effects.burst(z.x, chestY(z), { count: 14, colors: FIRE, force: 70, floorY: footY(z), stay: 1 });
      this.pushBack(z, GRENADE.push);
      this.chip(z, letters);
    }
    this.inGrenade = false;
    this.emit('grenade', this.kills - before);
    if (this.guided) this.selectGuidedTarget();
    this.emit('change');
    return true;
  }

  shift(z) {
    z.word = pickWord(WORDS[z.type.words], this.zombies.filter((o) => o !== z));
    z.folded = fold(z.word);
    z.strict = normalizeStrict(z.word);
    if (z.parts) z.parts[z.part] = z.word;
    z.typed = 0;
    z.keyed = 0;
    z.weakTyped = false;
    z.shiftT = z.bossShift ?? z.type.shift;
    z.hit = 0.15;
    this.emit('shift', z);
  }

  breach(z) {
    const boss = Boolean(z.parts);
    if (!boss && this.wireLeft > 0) {
      this.wireLeft--;
      if (this.synergy('barbed')) this.charge(this.synergy('barbed'));
      this.kill(z);
      return;
    }
    // El jefe no cae al llegar: golpea y retrocede.
    if (boss) {
      this.pushBack(z, BOSS.knockback);
    } else {
      z.gone = true;
      if (this.target === z) this.target = null;
      this.waveDone++;
    }
    this.damage(z, boss ? BOSS.damage : 1);
  }

  damage(z, amount) {
    // El golpe del jefe quita varias: las vidas nunca bajan de cero.
    this.lives = Math.max(0, this.lives - amount);
    this.clean = false;
    if (!this.level('steady')) this.combo = 0;
    this.shake = 0.4;
    this.hurtFlash = 0.35;
    this.effects.burst(view.barricadeX, chestY(z), { count: 18, colors: SPLINTERS, force: 80, floorY: footY(z), stay: 4 });
    this.emit('hurt', z);
    if (this.lives <= 0 && this.level('phoenix') && !this.revived) {
      this.revived = true;
      this.lives = Math.min(this.maxLives, this.perk('phoenix'));
      if (this.synergy('martyr')) {
        for (const h of this.hostiles) {
          if (h.dead) continue;
          this.effects.burst(h.x, chestY(h), { count: 12, colors: FIRE, force: 70, floorY: footY(h), stay: 1 });
          this.chip(h, this.synergy('martyr'));
        }
      }
      this.emit('revive');
    }
    this.emit('change');
    if (this.lives <= 0) {
      this.over = true;
      this.emit('over');
    }
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt);
    this.missFlash = Math.max(0, this.missFlash - dt);
    this.muzzle = Math.max(0, this.muzzle - dt);
    this.freezeT = Math.max(0, this.freezeT - dt);
    this.effects.update(dt);
    // Tras perder solo se terminan las animaciones en curso.
    if (this.over) {
      for (const z of this.zombies) if (z.dead) updateZombie(z, dt);
      return;
    }
    // Mientras se elige una mejora la partida queda en suspenso.
    if (this.offer) return;

    this.time += dt;
    if (this.toSpawn > 0 && (!this.guided || !this.zombies.some((z) => !z.dead && !z.gone && !z.rune))) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawn();
        this.toSpawn--;
        // El sobrante del fotograma se descuenta: la cadencia no depende de los fps.
        this.spawnTimer = this.guided ? 0 : this.spawnTimer + Math.max(WAVES.spawnMin, WAVES.spawnStart - this.wave * WAVES.spawnStep)
          * this.diff.spawn * rand(0.7, 1.3);
      }
    }

    for (const z of this.zombies) {
      updateZombie(z, dt, this.guided ? 0 : this.pace(z));
      if (isPickup(z)) {
        // Fijada no caduca: si no, las letras que faltan contarían como fallos.
        if (!z.dead && z !== this.target && Number.isFinite(z.lifeT)) z.lifeT = Math.max(0, z.lifeT - dt);
        if (z.lifeT === 0) this.expire(z);
        continue;
      }
      // El mutante y El Yeti cambian de palabra mientras nadie les apunta.
      if (!this.guided && (z.type.shift || z.bossShift) && !z.dead && z !== this.target && this.freezeT <= 0) {
        z.shiftT = Math.max(0, z.shiftT - dt);
        if (z.shiftT === 0) this.shift(z);
      }
      // El Nigromante invoca un corredor cada vez que termina su conjuro.
      if (!this.guided && z.type.summon && !z.dead && this.freezeT <= 0) {
        z.summonT = Math.max(0, z.summonT - dt);
        if (z.summonT === 0) {
          z.summonT = z.type.summon;
          z.hit = 0.15;
          this.effects.burst(z.x, chestY(z), { count: 10, colors: SUMMON_SPARKS, force: 55, floorY: footY(z), stay: 1.5 });
          this.release(z, 1, { gap: 50 });
          this.emit('summon', z);
        }
      }
      if (!this.guided && !z.dead && reachedBarricade(z)) this.breach(z);
      if (this.over) return;
    }
    this.zombies = this.zombies.filter((z) => !z.gone && !(z.dead && z.deathT > 0.8));
    if (this.guided) this.selectGuidedTarget();

    if (this.toSpawn === 0 && this.zombies.every(isPickup)) {
      for (const z of this.zombies) this.expire(z);
      this.zombies = [];
      this.perfect = this.clean && this.waveDone > 0;
      this.bonus = this.wave * WAVES.bonus * (this.perfect ? PERFECT.bonus : 1);
      this.score += this.bonus;
      this.offer = this.rollUpgrades(this.perfect);
      this.emit('clear', this.wave);
      if (this.perfect) this.emit('perfect');
      this.emit('change');
      if (this.offer.length) this.emit('upgrade', this.offer);
      else this.choose(null);
    }
  }

  expire(z) {
    z.gone = true;
    if (this.target === z) this.target = null;
  }

  // Ralentización de mejoras que dependen del momento, no de la aparición.
  pace(z) {
    if (this.freezeT > 0) return 0;
    const locked = z === this.target;
    const scope = locked ? this.perk('scope') : 0;
    const absolute = locked ? this.synergy('absolute') : 0;
    const rush = this.lives === 1 ? this.perk('adrenaline') : 0;
    return (1 - scope) * (1 - absolute) * (1 - rush);
  }

  canOffer(id) {
    if (this.guided && GUIDED.unavailableUpgrades.includes(id)) return false;
    if (this.level(id) >= UPGRADES[id].max) return false;
    // Las bengalas no sirven hasta que los encapuchados están a punto de salir.
    if (id === 'flare') return this.wave >= ZOMBIE_TYPES.masked.from - 1;
    if (id === 'repair') return this.lives < this.maxLives;
    if (id === 'fury') return this.maxLives > 1;
    return true;
  }

  // Sorteo sin repetición ponderado por rareza. Tras una oleada perfecta hay
  // más cartas y la primera es rara si queda alguna.
  rollUpgrades(perfect = false) {
    const pool = Object.keys(UPGRADES).filter((id) => this.canOffer(id));
    const take = (id) => pool.splice(pool.indexOf(id), 1)[0];
    const picks = [];
    const rare = pool.filter((id) => UPGRADES[id].rarity === 'rare');
    if (perfect && rare.length) picks.push(take(pick(rare)));
    const count = UPGRADE_CHOICES + (perfect ? PERFECT.extra : 0);
    while (picks.length < count && pool.length) {
      picks.push(take(pickWeighted(pool, (id) => RARITY[UPGRADES[id].rarity ?? 'common'].weight)));
    }
    return picks;
  }

  // Aplica la mejora elegida (null si no quedaba ninguna) y lanza la siguiente oleada.
  choose(id) {
    if (!this.offer || (id !== null && !this.offer.includes(id))) return;
    const before = this.synergies;
    if (id) {
      this.perks[id] = this.level(id) + 1;
      if (id === 'armor') {
        this.maxLives += UPGRADES.armor.value;
        this.lives += UPGRADES.armor.value;
      }
      if (id === 'fury') {
        this.maxLives -= UPGRADES.fury.cost;
        this.lives = clamp(this.lives, 1, this.maxLives);
      }
      if (id === 'repair') this.lives = this.maxLives;
    }
    this.offer = null;
    for (const s of this.synergies) if (!before.includes(s)) this.emit('synergy', s);
    this.nextWave(this.bonus);
    this.emit('change');
  }
}
