import assert from "node:assert/strict";
import { type ChildProcessByStdio, execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer, type ServerResponse } from "node:http";
import type { Readable, Writable } from "node:stream";
import test from "node:test";

const databaseUrl = process.env.TEST_ATTACHMENT_WORKER_DATABASE_URL;
type WorkerProcess = ChildProcessByStdio<Writable, Readable, Readable>;

function waitUntil(check: () => Promise<boolean>, timeoutMs: number, message: string) {
  const deadline = Date.now() + timeoutMs;
  return (async () => {
    while (Date.now() < deadline) {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    assert.fail(message);
  })();
}

function respondOnce(res: ServerResponse, status: number) {
  if (!res.destroyed && !res.writableEnded) res.writeHead(status).end();
}

test("real attachment worker preserves tombstones across SIGKILL/restart and exits cleanly on SIGTERM", {
  skip: !databaseUrl ? "Set TEST_ATTACHMENT_WORKER_DATABASE_URL to an isolated loopback attachments_worker_test PostgreSQL 16 database" : false,
}, async () => {
  const target = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(target.hostname), "worker test database must use loopback");
  assert.equal(target.pathname, "/attachments_worker_test", "worker test DB must be named attachments_worker_test");
  assert.equal(target.username, "test", "use only the test-only PostgreSQL user");
  assert.equal(target.password, "test-only", "use only the test-only PostgreSQL password");
  assert.ok(target.port, "worker test database must use an explicit loopback port");

  const objects = new Set<string>();
  const children: WorkerProcess[] = [];
  let pauseNextDelete: { started: () => void; release: Promise<void> } | undefined;
  let releaseDelete = () => {};
  const server = createServer((req, res) => {
    const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
    const [, bucket, ...keyParts] = pathname.split("/");
    const key = keyParts.map(decodeURIComponent).join("/");
    req.resume();
    if (req.method !== "DELETE" || bucket !== "private-attachments") {
      respondOnce(res, 404);
      return;
    }
    if (pauseNextDelete) {
      const paused = pauseNextDelete;
      pauseNextDelete = undefined;
      paused.started();
      void paused.release.then(() => respondOnce(res, 500));
      return;
    }
    objects.delete(key);
    respondOnce(res, 204);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");

  const clientModule = await import("pg");
  const client = new clientModule.Client({ connectionString: databaseUrl });
  let jobId: string | undefined;
  let childOutput = "";
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH ?? "",
    HOME: process.env.HOME ?? "",
    NODE_ENV: "test",
    DATABASE_URL: databaseUrl,
    JWT_SECRET: "attachment-worker-integration-only-secret",
    NEXT_PUBLIC_API_URL: "http://localhost",
    S3_REGION: "us-east-1",
    S3_ENDPOINT: `http://127.0.0.1:${(server.address() as { port: number }).port}`,
    S3_BUCKET: "private-attachments",
    S3_ACCESS_KEY_ID: "attachment-worker-test-key",
    S3_SECRET_ACCESS_KEY: "attachment-worker-test-secret",
  };
  const startWorker = () => {
    const child = spawn(process.execPath, ["--import", "tsx", "src/models/attachments/worker.ts"], {
      cwd: process.cwd(),
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });
    children.push(child);
    child.stdout?.on("data", (chunk: Buffer) => { childOutput += chunk.toString(); });
    child.stderr?.on("data", (chunk: Buffer) => { childOutput += chunk.toString(); });
    return child;
  };

  try {
    await client.connect();
    const version = Number((await client.query("select current_setting('server_version_num') as version")).rows[0]?.version);
    assert.ok(version >= 160000 && version < 170000, "worker integration must run against PostgreSQL 16");
    const tables = await client.query("select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'");
    if (tables.rowCount === 0) {
      const schema = execFileSync("./node_modules/.bin/drizzle-kit", ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"], { encoding: "utf8", env });
      await client.query(schema);
    } else {
      const existing = new Set(tables.rows.map((row: { table_name: string }) => row.table_name));
      assert.ok(existing.has("attachments") && existing.has("attachment_object_cleanup_queue"), "existing test DB must have the exported attachment schema");
    }

    const key = `attachments/worker-integration-${randomUUID()}`;
    objects.add(key);
    const inserted = await client.query(
      "insert into attachment_object_cleanup_queue (bucket_name, object_key, available_at) values ('private-attachments', $1, now() - interval '1 second') returning id",
      [key],
    );
    jobId = inserted.rows[0]?.id;
    assert.ok(jobId);

    let signalDelete!: () => void;
    const deleteStarted = new Promise<void>((resolve) => { signalDelete = resolve; });
    const deleteRelease = new Promise<void>((resolve) => { releaseDelete = resolve; });
    pauseNextDelete = { started: signalDelete, release: deleteRelease };
    const killedWorker = startWorker();
    let startupTimeout: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        deleteStarted,
        once(killedWorker, "exit").then(() => assert.fail(`worker exited before S3 request: ${childOutput}`)),
        new Promise<never>((_, reject) => {
          startupTimeout = setTimeout(() => reject(new Error(`worker did not reach fake S3: ${childOutput}`)), 15_000);
          startupTimeout.unref();
        }),
      ]);
    } finally {
      if (startupTimeout) clearTimeout(startupTimeout);
    }
    const killedExit = once(killedWorker, "exit", { signal: AbortSignal.timeout(10_000) });
    assert.equal(killedWorker.kill("SIGKILL"), true, "SIGKILL must target the child started by this test");
    const [, killedBy] = await killedExit;
    assert.equal(killedBy, "SIGKILL");
    releaseDelete();

    const firstClaim = await client.query("select attempts, available_at from attachment_object_cleanup_queue where id = $1", [jobId]);
    assert.equal(firstClaim.rows[0]?.attempts, 1, "claim is durable even when the worker is killed in flight");
    assert.ok(new Date(firstClaim.rows[0].available_at).getTime() > Date.now());
    assert.equal(objects.has(key), true, "the interrupted fake S3 request did not complete the delete");

    // Simulate lease expiry instead of waiting five minutes; keep the durable job itself untouched.
    await client.query("update attachment_object_cleanup_queue set available_at = now() - interval '1 second' where id = $1", [jobId]);
    const restartedWorker = startWorker();
    await waitUntil(async () => {
      const state = await client.query("select attempts, available_at from attachment_object_cleanup_queue where id = $1", [jobId]);
      return state.rows[0]?.attempts === 2 && new Date(state.rows[0].available_at).getTime() > Date.now() + 23 * 60 * 60 * 1000 && !objects.has(key);
    }, 15_000, `restarted worker did not delete and reschedule tombstone: ${childOutput}`);
    const tombstone = await client.query("select attempts from attachment_object_cleanup_queue where id = $1", [jobId]);
    assert.equal(tombstone.rowCount, 1, "successful DELETE keeps its durable tombstone");
    assert.equal(tombstone.rows[0]?.attempts, 2);

    const gracefulExit = once(restartedWorker, "exit", { signal: AbortSignal.timeout(8_000) });
    assert.equal(restartedWorker.kill("SIGTERM"), true, "SIGTERM must target the restarted child started by this test");
    const [exitCode, exitSignal] = await gracefulExit;
    assert.equal(exitSignal, null);
    assert.equal(exitCode, 0, `worker should close its DB pool on SIGTERM: ${childOutput}`);
  } finally {
    releaseDelete();
    for (const child of children) {
      if (child.exitCode === null && child.signalCode === null) {
        const exit = once(child, "exit", { signal: AbortSignal.timeout(5_000) }).catch(() => undefined);
        child.kill("SIGKILL");
        await exit;
      }
    }
    if (jobId) await client.query("delete from attachment_object_cleanup_queue where id = $1", [jobId]).catch(() => undefined);
    await client.end().catch(() => undefined);
    server.close();
    await once(server, "close");
  }
});
