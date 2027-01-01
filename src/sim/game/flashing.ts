/**
 * The menus' fast blinks where what flashes is calmed (FLASHING in REMAKE OPTION): a line that
 * changes every field or two changes once in about half a second instead.
 */
import type { GameState } from './state.ts';

/** How much slower a fast blink turns where flashing is reduced: the bits its fields are shifted down by, so sixteen times. */
const SLOWER = 4;

/** The fields a fast blink reads its bits from: `fields` as they are, or a sixteenth of them where flashing is reduced. */
export const blinkFields = (game: GameState, fields: number): number => (game.remake.reducedFlashing ? fields >>> SLOWER : fields);
