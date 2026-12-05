/**
 * The slide: Ctrl while running on a keyboard, the keypad's B while running on a touch screen
 * (src/game/scene.ts and hub.ts start it). He keeps going the way he faces, from his running speed,
 * and slows to a stop by the end, playing the sprite sheet's `slide` tag once.
 */

/** How long a slide lasts, in seconds. */
export const SLIDE_S = 0.5;

/** His speed (art pixels a second) t seconds into a slide that began at v0: easing out to 0. */
export const slideSpeed = (v0: number, t: number) => (t >= SLIDE_S ? 0 : v0 * (1 - t / SLIDE_S) ** 2);

/** How much faster than drawn the `slide` tag plays, so it fits the slide (frame durations in ms). */
export const slideRate = (durations: number[]) => durations.reduce((a, b) => a + b, 0) / (SLIDE_S * 1000);
