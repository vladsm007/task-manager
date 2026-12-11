export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? "",
  accessSecret: process.env.JWT_ACCESS_SECRET ?? "development-access-secret",
  refreshSecret: process.env.JWT_REFRESH_SECRET ?? "development-refresh-secret",
  webOrigins: (process.env.WEB_ORIGIN ?? "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
};
