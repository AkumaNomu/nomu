export function mayPromoteAccount(role: string | undefined): boolean {
  return role === 'member';
}
