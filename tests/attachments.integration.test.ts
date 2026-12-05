import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";

const databaseUrl = process.env.TEST_ATTACHMENT_DATABASE_URL;

test("historical attachments remain readable and write routes are absent", {
  skip: !databaseUrl ? "Set TEST_ATTACHMENT_DATABASE_URL to a disposable loopback attachments_test PostgreSQL database" : false,
}, async () => {
  const target = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname), "attachment database must use loopback");
  assert.equal(target.pathname, "/attachments_test", "attachment DB must be named attachments_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1", "explicitly allow empty disposable DB bootstrap");

  const objects = new Map<string, Buffer>();
  let objectGets = 0;
  let storageUnavailable = false;
  const storageServer = createServer((req, res) => {
    const key = decodeURIComponent(new URL(req.url!, "http://localhost").pathname.split("/").slice(2).join("/"));
    if (req.method !== "GET") { res.writeHead(405).end(); return; }
    objectGets += 1;
    if (storageUnavailable) { res.writeHead(503).end(); return; }
    const body = objects.get(key);
    if (!body) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "content-length": String(body.byteLength), "content-type": "application/octet-stream" }).end(body);
  });
  storageServer.listen(0, "127.0.0.1");
  await once(storageServer, "listening");
  const storagePort = (storageServer.address() as { port: number }).port;
  Object.assign(process.env, {
    NODE_ENV: "test", DATABASE_URL: databaseUrl, JWT_SECRET: "attachments-integration-only-secret",
    NEXT_PUBLIC_API_URL: "http://localhost", S3_REGION: "us-east-1", S3_ENDPOINT: `http://127.0.0.1:${storagePort}`,
    S3_BUCKET: "private-attachments", S3_ACCESS_KEY_ID: "attachment-test-key", S3_SECRET_ACCESS_KEY: "attachment-test-secret",
  });

  const { Client } = await import("pg");
  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  let db: (typeof import("../src/server/db/index"))["db"] | undefined;
  let cleanup: (() => Promise<void>) | undefined;
  try {
    const tables = await client.query("select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'");
    if (tables.rowCount === 0) {
      const schema = execFileSync("./node_modules/.bin/drizzle-kit", ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: databaseUrl } });
      await client.query(schema);
    } else {
      const existing = new Set(tables.rows.map((row: { table_name: string }) => row.table_name));
      assert.ok(existing.has("attachments") && existing.has("attachment_object_cleanup_queue"), "historical attachment tables must remain in the schema");
    }

    const [{ db: appDb }, schema, { Elysia }, { jwtPlugin }, { attachmentsController }, { UserRole }] = await Promise.all([
      import("../src/server/db/index"), import("../src/server/db/schema"), import("elysia"), import("../src/server/plugins/jwt"),
      import("../src/models/attachments/mvc/controller"), import("../src/core/constants"),
    ]);
    db = appDb;
    const marker = randomUUID();
    const [company] = await db.insert(schema.companies).values({ name: "Historical attachment integration", country: "PE" }).returning();
    const [foreignCompany] = await db.insert(schema.companies).values({ name: "Foreign historical attachment integration", country: "PE" }).returning();
    assert.ok(company && foreignCompany);
    const [viewer] = await db.insert(schema.users).values({ name: "Attachment viewer", paternalLastName: "Test", maternalLastName: "User", email: `${marker}@example.test`, password: "not-a-login" }).returning();
    assert.ok(viewer);
    await db.insert(schema.memberships).values({ userId: viewer.id, companyId: company.id, role: UserRole.VIEWER });
    const [product] = await db.insert(schema.products).values({ companyId: company.id, sku: `${marker}-sku`, name: "Historical attachment product" }).returning();
    const [foreignProduct] = await db.insert(schema.products).values({ companyId: foreignCompany.id, sku: `${marker}-foreign`, name: "Foreign historical product" }).returning();
    assert.ok(product && foreignProduct);

    const objectKey = `attachments/${marker}-historical-object`;
    const content = Buffer.from("historical private attachment");
    objects.set(objectKey, content);
    const [attachment] = await db.insert(schema.attachments).values({ companyId: company.id, productId: product.id, bucketName: "private-attachments", objectKey, fileName: "historical.pdf", mimeType: "application/pdf", sizeBytes: content.byteLength, status: "ready" }).returning();
    const [foreignAttachment] = await db.insert(schema.attachments).values({ companyId: foreignCompany.id, productId: foreignProduct.id, bucketName: "private-attachments", objectKey: `attachments/${marker}-foreign`, fileName: "foreign.pdf", mimeType: "application/pdf", sizeBytes: 1, status: "ready" }).returning();
    assert.ok(attachment && foreignAttachment);

    cleanup = async () => {
      await db!.delete(schema.attachments).where((await import("drizzle-orm")).inArray(schema.attachments.companyId, [company.id, foreignCompany.id]));
      await db!.delete(schema.companies).where((await import("drizzle-orm")).inArray(schema.companies.id, [company.id, foreignCompany.id]));
      await db!.delete(schema.users).where((await import("drizzle-orm")).eq(schema.users.id, viewer.id));
      objects.clear();
    };

    const signer = new Elysia().use(jwtPlugin).get("/token", async ({ jwt }) => jwt.sign({ userId: viewer.id, email: viewer.email, name: viewer.name, sessionVersion: 0, companyId: company.id }));
    const token = await signer.handle(new Request("http://localhost/token")).then((response) => response.text());
    const app = new Elysia({ prefix: "/api/v1" }).use(attachmentsController);
    const request = (path: string, init?: RequestInit) => app.handle(new Request(`http://localhost/api/v1${path}`, { ...init, headers: { cookie: `session=${token}`, ...init?.headers } }));

    const listing = await request(`/attachments?entityType=product&entityId=${product.id}`);
    assert.equal(listing.status, 200);
    const [metadata] = await listing.json() as Array<Record<string, unknown>>;
    assert.equal(metadata?.id, attachment.id);
    for (const field of ["bucketName", "objectKey", "companyId", "status"]) assert.equal(field in metadata!, false);

    const download = await request(`/attachments/${attachment.id}/download`);
    assert.equal(download.status, 200);
    assert.equal(download.headers.get("x-inventra-attachment-id"), attachment.id);
    assert.deepEqual(Buffer.from(await download.arrayBuffer()), content);
    storageUnavailable = true;
    const failedDownload = await request(`/attachments/${attachment.id}/download`);
    assert.equal(failedDownload.status, 503);
    assert.match((await failedDownload.json()).message, /almacenamiento.*no está disponible/);
    assert.equal(failedDownload.headers.get("content-disposition"), null);
    assert.equal(failedDownload.headers.get("x-inventra-attachment-id"), null);
    storageUnavailable = false;
    const retriedDownload = await request(`/attachments/${attachment.id}/download`);
    assert.equal(retriedDownload.status, 200);
    assert.deepEqual(Buffer.from(await retriedDownload.arrayBuffer()), content);
    const getsBeforeForeignAccess = objectGets;
    assert.equal((await request(`/attachments/${foreignAttachment.id}/download`)).status, 404);
    assert.equal(objectGets, getsBeforeForeignAccess, "tenant denial happens before storage access");

    assert.equal((await request("/attachments", { method: "POST", body: "not accepted" })).status, 404);
    assert.equal((await request(`/attachments/${attachment.id}`, { method: "DELETE" })).status, 404);
    assert.equal((await db.select().from(schema.attachments).where((await import("drizzle-orm")).eq(schema.attachments.id, attachment.id))).length, 1);
    assert.equal(objects.has(objectKey), true, "write attempts must not delete historical objects");
  } finally {
    await cleanup?.();
    await db?.$client.end();
    await client.end();
    storageServer.close();
    await once(storageServer, "close");
  }
});
