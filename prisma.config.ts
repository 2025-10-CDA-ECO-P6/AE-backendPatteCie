import "dotenv/config";
import { defineConfig, env } from "prisma/config";

// Prisma 7 : l'URL de connexion (migrations, db execute) est lue ici, et non dans schema.prisma.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: env("DATABASE_URL"),
  },
  migrations: {
    seed: "node prisma/seed.js",
  },
});
