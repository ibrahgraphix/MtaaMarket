// src/config/index.ts
import dotenv from "dotenv";

dotenv.config();

function toInt(value: string | undefined, fallback: number) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const config = {
  port: Number(process.env.PORT || 4000),

  // Primary: prefer DATABASE_URL (already url-encoded if needed)
  databaseUrl: process.env.DATABASE_URL || "",

  // Secondary: individual DB vars (if you want)
  db: {
    host: process.env.DB_HOST || "",
    port: toInt(process.env.DB_PORT, 5432),
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "postgres",
    maxOpenConns: toInt(process.env.DB_MAX_OPEN_CONNS, 25),
    maxIdleConns: toInt(process.env.DB_MAX_IDLE_CONNS, 5),
    connMaxLifetimeMin: toInt(process.env.DB_CONN_MAX_LIFETIME_MIN, 5),
  },

  jwtSecret: process.env.JWT_SECRET || "change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS || 10),
};
