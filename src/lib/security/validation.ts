/** Pure helpers; keep these dependency-free so they can be tested. */
export const USERNAME_PATTERN = /^[a-z0-9][a-z0-9_-]{2,23}$/;
export function normalizeUsername(input: unknown): string {
  return typeof input === 'string' ? input.trim().toLowerCase() : '';
}
export function validUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value);
}
export function validPassword(value: unknown): value is string {
  return typeof value === 'string' && value.length >= 12 && value.length <= 128;
}
export function validSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,95}$/.test(value);
}
export function validComment(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length >= 3 && value.trim().length <= 1500;
}
