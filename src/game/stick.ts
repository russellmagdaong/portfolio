/**
 * The keypad's stick (src/game/pad.ts) as the game's keys: how far it is pushed from its middle
 * (dx, dy, in px; dy down) out of how far it can go (radius). Inside a quarter of the way, nothing.
 * Left or right past that; up or down only past half way, so a push that is mostly sideways never
 * steps him to the back of a room or onto the stairs. Under 60% of the way, he walks (Shift).
 */
export function stickKeys(dx: number, dy: number, radius: number): string[] {
  const keys: string[] = [];
  const reach = Math.hypot(dx, dy);
  if (reach < radius * 0.25) return keys;
  if (Math.abs(dx) >= radius * 0.25) keys.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
  if (Math.abs(dy) >= radius * 0.5) keys.push(dy > 0 ? 'ArrowDown' : 'ArrowUp');
  if (reach < radius * 0.6) keys.push('ShiftLeft');
  return keys;
}
