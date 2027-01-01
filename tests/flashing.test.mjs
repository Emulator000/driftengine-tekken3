/**
 * Flashing reduced (FLASHING in REMAKE OPTION): an effect's light is no brighter than its cap at
 * any point, a blow's comes to it over a few fields and its light on the world is weaker, what
 * twinkles holds, and what only covers or moves is as it was; the lightning's sheet holds each
 * frame a few fields; Yoshimitsu's sword glows the same every field; a fallen Tekken Force enemy is
 * drawn through its blinking out; and the menus' fast blinks turn about once a second.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CALM, calmColour, calmRise, heldThroughBlink } from '../src/present/3d/calm.ts';
import { effectBuffers, fillEffects } from '../src/present/3d/effects/effect-looks.ts';
import { heldFrame } from '../src/present/3d/effects/effect-pieces.ts';
import { hazeLight, swordLight, swordShades } from '../src/present/3d/fighter/sword-glow.ts';
import { blankFightState } from '../src/sim/fight/blank.ts';
import { SlotState } from '../src/sim/fight/force-stage.ts';
import { blinkFields } from '../src/sim/game/flashing.ts';

const VIEW = { right: [1, 0, 0], up: [0, 1, 0] };
const DESIGNS = ['fire ring', 'swirl', 'bloom', 'gold sphere', 'needles', 'web', 'cyan sphere', 'orbit', 'sparkles', 'lightning', 'fireworks', 'star', 'toxic', 'orbs'];
const LOOKS = ['hit', 'guard', 'guard2', 'dust', 'burst', 'charged', 'breath', 'glow', 'trail', 'sparkle', 'fireball', 'gon fireball', 'ember', 'floor flame', 'burning', 'flame column'];
const SHEET = { strokes: [{ points: [12, 0, 14, 16, 12, 32], brightness: [0.3, 0.67, 0.3] }], mirrored: false, size: 0.75, shade: 1 };
const FRAMES = 30;
/** A piece on a frame of its life (0 its first). */
const piece = (look, design, frame) => ({ look, design, position: [0, 1, 0], velocity: [1, 0.2, 0], age: (frame + 0.5) / FRAMES, frames: FRAMES, colour: [0, 0.75, 1], seed: 12345, ...(design === 'lightning' ? { sheet: SHEET } : {}) });
const every = () => [...DESIGNS.map((design) => ['heavy', design]), ...LOOKS.map((look) => [look, 'fire ring'])];
const lit = (out) => [out.streaks, out.glows, out.shapes];
/** The brightest channel among the light an effect adds. */
const brightest = (out) => Math.max(0, ...lit(out).flatMap((set) => Array.from(set.colors.subarray(0, set.count * 3))));
/** All the light an effect adds, and all it casts on the world. */
const added = (out) => lit(out).reduce((sum, set) => sum + set.colors.subarray(0, set.count * 3).reduce((a, b) => a + b, 0), 0);
const cast = (out) => out.lights.colors.subarray(0, out.lights.count * 3).reduce((a, b) => a + b, 0);
const laid = (look, design, frame, calmed) => {
  const out = effectBuffers();
  fillEffects([piece(look, design, frame)], VIEW, out, calmed);
  return out;
};

test('calmed, no effect adds light brighter than the cap, where the game\'s go well past white', () => {
  let past = 0;
  for (const [look, design] of every()) {
    for (const frame of [0, 1, 3, 8, 15, 25]) {
      assert.ok(brightest(laid(look, design, frame, true)) <= CALM.brightest + 1e-6, `${look} ${design} on frame ${frame}: ${brightest(laid(look, design, frame, true))}`);
      if (brightest(laid(look, design, frame, false)) > 1) past += 1;
    }
  }
  assert.ok(past > 20, `${past} of the game's own go past white`);
  assert.ok(CALM.brightest < 1, 'the cap is under white, so nothing calmed blooms');
});

test('calmed, a blow comes to its brightness over a few fields, and casts a quarter of its light on the world', () => {
  for (const design of DESIGNS) {
    const own = cast(laid('heavy', design, 0, false));
    assert.ok(own > 0, `${design} casts light`);
    const first = cast(laid('heavy', design, 0, true));
    assert.ok(Math.abs(first - own * CALM.light * calmRise(0)) < own * 1e-5, `${design}'s light on its first field: ${first} of ${own}`);
    const later = CALM.rise;
    assert.ok(Math.abs(cast(laid('heavy', design, later, true)) - cast(laid('heavy', design, later, false)) * CALM.light) < 1e-5, `${design}'s light once risen`);
  }
  assert.equal(calmRise(0), 1 / CALM.rise);
  assert.equal(calmRise(CALM.rise - 1), 1);
  assert.equal(calmRise(100), 1);
  /* A blow's light on its first field is a small share of what it comes to; the game's is at its most at once. */
  for (const look of ['hit', 'guard', 'guard2']) {
    const [first, risen] = [added(laid(look, 'fire ring', 0, true)), added(laid(look, 'fire ring', CALM.rise - 1, true))];
    assert.ok(first < risen * 0.5, `${look}: ${first} on its first field, ${risen} risen`);
    assert.ok(added(laid(look, 'fire ring', 0, false)) >= added(laid(look, 'fire ring', CALM.rise - 1, false)), `${look} as the game draws it starts at its most`);
  }
});

test('calmed, what twinkles holds: a charged hand\'s glow is the same size every field', () => {
  const sizes = (calmed) => new Set([2, 4, 6, 8, 10, 12, 14].map((frame) => laid('glow', 'fire ring', frame, calmed).glows.sizes[0]));
  assert.ok(sizes(false).size > 1, 'the game\'s shimmers');
  assert.equal(sizes(true).size, 1);
});

test('calmed, dust and breath are as they were, every effect lies where it did, and the next frame uncalmed is the game\'s own', () => {
  const puffs = (out) => JSON.stringify([out.puffs.count, Array.from(out.puffs.colors.subarray(0, out.puffs.count * 3)), Array.from(out.puffs.alphas.subarray(0, out.puffs.count))]);
  for (const look of ['dust', 'breath']) assert.equal(puffs(laid(look, 'fire ring', 5, true)), puffs(laid(look, 'fire ring', 5, false)), look);
  const places = (out) => JSON.stringify([out.glows, out.shapes].map((set) => [set.count, Array.from(set.positions.subarray(0, set.count * 3))]));
  for (const [look, design] of every()) assert.equal(places(laid(look, design, 7, true)), places(laid(look, design, 7, false)), `${look} ${design}`);
  const whole = (out) => JSON.stringify(lit(out).map((set) => [set.count, Array.from(set.colors.subarray(0, set.count * 3)), Array.from(set.sizes.subarray(0, set.count))]));
  const out = effectBuffers();
  const pieces = every().map(([look, design]) => piece(look, design, 3));
  fillEffects(pieces, VIEW, out, false);
  const before = whole(out);
  fillEffects(pieces, VIEW, out, true);
  assert.notEqual(whole(out), before);
  fillEffects(pieces, VIEW, out);
  assert.equal(whole(out), before);
});

test('a calmed colour keeps its hue under the cap', () => {
  assert.deepEqual(calmColour([0.1, 0.2, 0.3]), [0.1, 0.2, 0.3]);
  const [r, g, b] = calmColour([0, 2.1, 4.2]);
  assert.ok(Math.abs(b - CALM.brightest) < 1e-9 && Math.abs(g - CALM.brightest / 2) < 1e-9 && r === 0);
});

test('the lightning\'s sheet holds each frame for its fields', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((frame) => heldFrame(frame, 1)), [0, 1, 2, 3, 4, 5, 6, 7, 8], 'as the game shows them');
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((frame) => heldFrame(frame, CALM.hold)), [0, 0, 0, 0, 4, 4, 4, 4, 8]);
  assert.equal(heldFrame(-1, CALM.hold), -1, 'before the sheet\'s first frame, which the game shows as its first');
});

test('the sword\'s glow held: the light between its two shades, the same every field', () => {
  const yoshimitsu = { roster: 4, character: 4, costume: 8 };
  const [a, b] = swordShades(yoshimitsu).map(hazeLight);
  assert.deepEqual(swordLight(yoshimitsu, 0), a);
  assert.deepEqual(swordLight(yoshimitsu, 1), b);
  const steady = swordLight(yoshimitsu, 0, true);
  assert.deepEqual(swordLight(yoshimitsu, 1, true), steady);
  steady.forEach((c, k) => assert.ok(Math.abs(c - (a[k] + b[k]) / 2) < 1e-12 && Math.min(a[k], b[k]) < c && c < Math.max(a[k], b[k])));
  assert.equal(swordLight({ roster: 0, character: 0, costume: 0 }, 0, true), null);
});

test('a fallen Tekken Force enemy is drawn through its blinking out, and only then', () => {
  const state = blankFightState();
  state.mode = 8;
  state.posed = 1;
  state.force.slots[0].state = SlotState.FADING;
  state.force.slots[1].state = SlotState.FIGHTING;
  assert.ok(heldThroughBlink(state, 1), 'the first enemy, fading');
  assert.ok(!heldThroughBlink(state, 2), 'the second, fighting');
  assert.ok(!heldThroughBlink(state, 0), 'never the player');
  state.force.slots[0].state = SlotState.FREE;
  assert.ok(!heldThroughBlink(state, 1), 'gone once its blinking ends');
  state.force.slots[0].state = SlotState.FADING;
  state.posed = 0;
  assert.ok(!heldThroughBlink(state, 1), 'not while nothing is drawn');
  state.posed = 1;
  state.mode = 0;
  assert.ok(!heldThroughBlink(state, 1), 'not in another mode');
});

test('the menus\' fast blinks turn about once a second where flashing is reduced', () => {
  const game = (reducedFlashing) => ({ remake: { reducedFlashing } });
  const turns = (reduced, lit) => {
    let count = 0;
    for (let field = 1; field < 120; field += 1) if (lit(blinkFields(game(reduced), field)) !== lit(blinkFields(game(reduced), field - 1))) count += 1;
    return count;
  };
  for (const lit of [(f) => (f & 3) === 0, (f) => (f & 3) !== 0, (f) => (f & 2) !== 0]) {
    assert.ok(turns(false, lit) >= 59, `${turns(false, lit)} turns in two seconds as the game blinks`);
    assert.ok(turns(true, lit) <= 4, `${turns(true, lit)} turns in two seconds reduced`);
    assert.ok(turns(true, lit) >= 2, 'it still blinks');
  }
  assert.equal(blinkFields(game(false), 0x1234), 0x1234);
});
