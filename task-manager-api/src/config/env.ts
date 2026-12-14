function requiredSecret(name: string): string {
  const secret = process.env[name];
  if (!secret) {
    throw new Error(`${name} must be configured`);
  }
  return secret;
}

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? "",
  accessSecret: requiredSecret("JWT_ACCESS_SECRET"),
  refreshSecret: requiredSecret("JWT_REFRESH_SECRET"),
  webOrigins: (process.env.WEB_ORIGIN ?? "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
};
