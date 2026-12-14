export function mayBanAccount(role: string): boolean {
  return role === 'member' || role === 'banned';
}
