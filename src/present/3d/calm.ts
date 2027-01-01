/**
 * What is calmed where flashing is reduced (FLASHING in REMAKE OPTION). A blow's effect is no
 * brighter than `brightest` at any point (under white, so none of it blooms), comes to that over
 * `rise` fields rather than in one, and holds its brightness where it would twinkle; its light on
 * the world, and a blow's glow on the fighters, keep `light` of their strength; the Mishimas'
 * lightning shows each of its sheet's frames for `hold` fields; Yoshimitsu's sword glows evenly
 * (`sword-glow.ts`); and a fallen Tekken Force enemy goes once (`heldThroughBlink`). What only
 * moves (dust, blood, a spark's drift) is as it was.
 */
import { SlotState } from '../../sim/fight/force-stage.ts';
import type { FightState } from '../../sim/fight/state.ts';

/** The calmed effects' measures. */
export const CALM = { brightest: 0.7, rise: 6, light: 0.25, hold: 4 } as const;

/** How far an effect has come to its brightness, `fields` into its life (0 its first). */
export const calmRise = (fields: number): number => Math.min(1, (fields + 1) / CALM.rise);

/** A colour no brighter than `CALM.brightest` in any channel, its hue kept. */
export function calmColour(colour: readonly number[]): [number, number, number] {
  const most = Math.max(colour[0]!, colour[1]!, colour[2]!);
  const k = most > CALM.brightest ? CALM.brightest / most : 1;
  return [colour[0]! * k, colour[1]! * k, colour[2]! * k];
}

const TEKKEN_FORCE = 8;

/**
 * Whether a side the field left unposed is drawn all the same, as it was last posed: a fallen
 * Tekken Force enemy through its blinking out, which the game draws on every other field (while
 * the player is drawn); it goes once, as the blinking ends.
 */
export function heldThroughBlink(state: FightState, side: number): boolean {
  return state.mode === TEKKEN_FORCE && 0 < side && (state.posed & 1) !== 0 && state.force.slots[side - 1]?.state === SlotState.FADING;
}
