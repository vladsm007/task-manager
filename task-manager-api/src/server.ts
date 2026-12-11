import { app } from "./app";
import { config } from "./config/env";
import { prisma } from "./lib/prisma";

const server = app.listen(config.port, () => {
  console.log(`Task Manager API listening on port ${config.port}`);
});

async function shutdown() {
  await prisma.$disconnect();
  server.close(() => process.exit(0));
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
