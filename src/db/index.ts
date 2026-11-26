import mysql from "mysql2/promise";
import { SCHEMA_STATEMENTS } from "./schema";

declare global {
  var __sipinatPool: mysql.Pool | undefined;
  var __sipinatSchemaReady: Promise<void> | undefined;
}

function getDbConfig() {
  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "db_sipinat_draf",
  };
}

export function getPool(): mysql.Pool {
  if (!globalThis.__sipinatPool) {
    const cfg = getDbConfig();
    globalThis.__sipinatPool = mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: 10,
      namedPlaceholders: false,
      decimalNumbers: true,
    });
  }
  return globalThis.__sipinatPool;
}

export async function ensureDatabaseAndSchema(): Promise<void> {
  if (!globalThis.__sipinatSchemaReady) {
    globalThis.__sipinatSchemaReady = (async () => {
      const cfg = getDbConfig();
      const bootstrap = await mysql.createConnection({
        host: cfg.host,
        port: cfg.port,
        user: cfg.user,
        password: cfg.password,
      });
      try {
        await bootstrap.query(
          `CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
      } finally {
        await bootstrap.end();
      }

      const pool = getPool();
      for (const stmt of SCHEMA_STATEMENTS) {
        await pool.query(stmt);
      }
    })();
  }
  return globalThis.__sipinatSchemaReady;
}
