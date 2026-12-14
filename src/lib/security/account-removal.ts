export function mayRemoveAccount(role: string, administratorCount: number): boolean {
  if (!Number.isInteger(administratorCount) || administratorCount < 0) return false;
  return role !== 'admin' || administratorCount > 1;
}
