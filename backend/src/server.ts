import app from "./app.js";
import prisma from "./lib/prisma.js";
const port = Number(process.env.PORT ?? 5000);
const key = process.env.JWT_SECRET;
if (!key || key.trim().length < 32 || key.startsWith("replace-with"))
  throw new Error("Set a random JWT_SECRET of at least 32 characters");
if (!/^postgres(ql)?:\/\//.test(process.env.DATABASE_URL ?? "")) throw new Error("Set DATABASE_URL");
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
const server = app.listen(port, "0.0.0.0", () => console.log("Discover API listening on port", port));
function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
  });
  server.closeIdleConnections();
}
process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
