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
export function validUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
export function validComment(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length >= 3 && value.trim().length <= 1500;
}
export const COMMENT_REPORT_REASONS = ['spam', 'harassment', 'private-info', 'other'] as const;
export type CommentReportReason = typeof COMMENT_REPORT_REASONS[number];
export type CommentReportPayload = { reason: CommentReportReason; details?: string };
export function validCommentReport(value: unknown): value is CommentReportPayload {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const report = value as Record<string, unknown>;
  return COMMENT_REPORT_REASONS.some((reason) => reason === report.reason)
    && (report.details === undefined || (typeof report.details === 'string' && report.details.trim().length <= 500));
}
