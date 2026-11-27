/**
 * Top inset for full-screen surfaces that live in a native Modal.
 *
 * A Modal can sit outside the safe-area provider's measured frame, so
 * `useSafeAreaInsets()` reports `top: 0` on Android and the header (a back
 * arrow, usually) ends up under the clock and notification icons. The status
 * bar's own height is the honest floor there; on iOS the inset is reliable.
 */
export function resolveTopInset(
  insetTop: number,
  platform: string,
  statusBarHeight: number | null | undefined,
): number {
  if (platform === 'android') return Math.max(insetTop, statusBarHeight ?? 24);
  return Math.max(insetTop, 0);
}
