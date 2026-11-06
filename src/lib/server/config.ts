export function isDatabaseConfigured() {
  return Boolean(process.env.NOMU_DATABASE_URL || process.env.DATABASE_URL);
}

export function isBackendConfigured() {
  return Boolean((process.env.NOMU_DATABASE_URL || process.env.DATABASE_URL) && process.env.BETTER_AUTH_SECRET && process.env.PUBLIC_SITE_URL);
}
