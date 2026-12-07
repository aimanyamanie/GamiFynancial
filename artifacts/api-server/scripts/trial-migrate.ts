import { readFile } from "node:fs/promises";
import { pool } from "@workspace/db";
const client = await pool.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(726381)");
  await client.query(
    await readFile(
      new URL("../src/trial/migration.sql", import.meta.url),
      "utf8",
    ),
  );
  await client.query("COMMIT");
  console.log("Trial schema ready; existing public tables unchanged.");
} catch (e) {
  await client.query("ROLLBACK");
  console.error(
    "Trial migration failed:",
    (e as { code?: string }).code ?? "unknown",
  );
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
