import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import test from "node:test";

const databaseUrl = process.env.TEST_ATTACHMENT_DATABASE_URL;

test("private attachment routes, tenant permissions, cleanup retry and upload/delete race", {
  skip: !databaseUrl ? "Set TEST_ATTACHMENT_DATABASE_URL to a disposable loopback attachments_test PostgreSQL database" : false,
}, async () => {
  const target = new URL(databaseUrl!);
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(target.hostname), "attachment database must use loopback");
  assert.equal(target.pathname, "/attachments_test", "attachment DB must be named attachments_test");
  assert.equal(process.env.INTEGRATION_ALLOW_SCHEMA_RESET, "1", "explicitly allow empty disposable DB bootstrap");

  const objects = new Map<string, Buffer>();
  let objectGets = 0;
  let failPut = false;
  let failGet = false;
  let holdGet: { started: () => void; release: Promise<void> } | undefined;
  let holdPut: { started: () => void; release: Promise<void> } | undefined;
  let holdDelete: { started: () => void; release: Promise<void> } | undefined;
  let failDelete = false;
  let objectDeletes = 0;
  const storageServer = createServer((req, res) => {
    const key = decodeURIComponent(new URL(req.url!, "http://localhost").pathname.split("/").slice(2).join("/"));
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", async () => {
      if (req.method === "PUT") {
        if (holdPut) { holdPut.started(); await holdPut.release; holdPut = undefined; }
        objects.set(key, Buffer.concat(chunks));
        if (failPut) { failPut = false; res.writeHead(500).end(); return; }
        res.writeHead(200, { etag: '"test"' }).end();
      } else if (req.method === "GET") {
        objectGets += 1;
        if (holdGet) {
          holdGet.started();
          await holdGet.release;
          holdGet = undefined;
        }
        if (failGet) {
          failGet = false;
          res.writeHead(500, { "content-type": "text/plain" }).end("private-test-secret");
          return;
        }
        if (!objects.has(key)) { res.writeHead(404).end(); return; }
        const body = objects.get(key)!; res.writeHead(200, { "content-length": String(body.byteLength), "content-type": "application/octet-stream" }).end(body);
      } else if (req.method === "DELETE") {
        if (failDelete) { failDelete = false; res.writeHead(500).end(); return; }
        if (holdDelete) {
          const paused = holdDelete;
          holdDelete = undefined;
          paused.started();
          await paused.release;
        }
        objectDeletes += 1; objects.delete(key); res.writeHead(204).end();
      } else res.writeHead(404).end();
    });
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
  let db: (typeof import("../src/server/db/index"))['db'] | undefined;
  let cleanup: (() => Promise<void>) | undefined;
  let bootstrappedFromExport = false;
  try {
    const tables = await client.query("select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE'");
    if (tables.rowCount === 0) {
      const schema = execFileSync("./node_modules/.bin/drizzle-kit", ["export", "--dialect", "postgresql", "--schema", "./src/server/db/schema.ts"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: databaseUrl } });
      await client.query(schema);
      bootstrappedFromExport = true;
    } else {
      const existing = new Set(tables.rows.map((row: { table_name: string }) => row.table_name));
      assert.ok(existing.has("attachments") && existing.has("attachment_object_cleanup_queue"), "existing database must already have the current exported schema");
    }
    if (bootstrappedFromExport) {
      const bucketTriggers = await client.query("select tgname from pg_trigger where not tgisinternal and tgname in ('attachments_bucket_name_immutable', 'attachment_cleanup_bucket_name_immutable')");
      assert.equal(bucketTriggers.rowCount, 0, "Drizzle export omits SQL migration triggers; do not mistake schema bootstrap for migration verification");
    }
    const [{ db: appDb }, schema, { Elysia }, { jwtPlugin }, { attachmentsController }, { UserRole, MovementType, MovementReason }, { eq }] = await Promise.all([
      import("../src/server/db/index"), import("../src/server/db/schema"), import("elysia"), import("../src/server/plugins/jwt"),
      import("../src/models/attachments/mvc/controller"), import("../src/core/constants"), import("drizzle-orm"),
    ]);
    db = appDb;
    const ownIds: string[] = [];
    cleanup = async () => {
      if (!ownIds.length) return;
      await db!.delete(schema.attachments).where((await import("drizzle-orm")).inArray(schema.attachments.companyId, ownIds));
      const objectKeys = [...objects.keys()];
      if (objectKeys.length) await db!.delete(schema.attachmentObjectCleanupQueue).where((await import("drizzle-orm")).inArray(schema.attachmentObjectCleanupQueue.objectKey, objectKeys));
      objects.clear();
      await db!.delete(schema.companies).where((await import("drizzle-orm")).inArray(schema.companies.id, ownIds));
      await db!.delete(schema.users).where((await import("drizzle-orm")).inArray(schema.users.email, [`${marker}@example.test`, `${marker}-viewer@example.test`]));
    };
    const marker = randomUUID();
    const [company] = await db.insert(schema.companies).values({ name: "Attachment integration", country: "PE" }).returning();
    const [foreignCompany] = await db.insert(schema.companies).values({ name: "Foreign attachment integration", country: "PE" }).returning();
    assert.ok(company && foreignCompany);
    ownIds.push(company.id, foreignCompany.id);
    const [admin] = await db.insert(schema.users).values({ name: "Attachment admin", paternalLastName: "Test", maternalLastName: "User", email: `${marker}@example.test`, password: "not-a-login" }).returning();
    const [viewer] = await db.insert(schema.users).values({ name: "Attachment viewer", paternalLastName: "Test", maternalLastName: "User", email: `${marker}-viewer@example.test`, password: "not-a-login" }).returning();
    assert.ok(admin && viewer);
    await db.insert(schema.memberships).values([{ userId: admin.id, companyId: company.id, role: UserRole.ADMIN }, { userId: viewer.id, companyId: company.id, role: UserRole.VIEWER }]);
    const [product] = await db.insert(schema.products).values({ companyId: company.id, sku: `${marker}-sku`, name: "Attachment product" }).returning();
    const [foreignProduct] = await db.insert(schema.products).values({ companyId: foreignCompany.id, sku: `${marker}-foreign`, name: "Foreign product" }).returning();
    const [supplier] = await db.insert(schema.suppliers).values({ companyId: company.id, name: "Attachment supplier" }).returning();
    const [movement] = await db.insert(schema.movements).values({ companyId: company.id, type: MovementType.ENTRY, reason: MovementReason.PURCHASE }).returning();
    assert.ok(product && foreignProduct && supplier && movement);
    const [purchaseOrder] = await db.insert(schema.purchaseOrders).values({ companyId: company.id, supplierId: supplier.id, number: `${marker}-po` }).returning();
    assert.ok(purchaseOrder);
    const foreignKey = `attachments/${marker}-foreign-object`;
    objects.set(foreignKey, Buffer.from("tenant-private"));
    const [foreignAttachment] = await db.insert(schema.attachments).values({ companyId: foreignCompany.id, productId: foreignProduct.id, bucketName: "private-attachments", objectKey: foreignKey, fileName: "private.jpg", mimeType: "image/jpeg", sizeBytes: 14, status: "ready" }).returning();
    assert.ok(foreignAttachment);

    const signer = new Elysia().use(jwtPlugin).get("/token", async ({ jwt }) => jwt.sign({ userId: admin.id, email: admin.email, name: admin.name, sessionVersion: 0, companyId: company.id }))
      .get("/viewer", async ({ jwt }) => jwt.sign({ userId: viewer.id, email: viewer.email, name: viewer.name, sessionVersion: 0, companyId: company.id }));
    const adminToken = await signer.handle(new Request("http://localhost/token")).then((r) => r.text());
    const viewerToken = await signer.handle(new Request("http://localhost/viewer")).then((r) => r.text());
    const app = new Elysia({ prefix: "/api/v1" }).use(attachmentsController);
    const request = (path: string, token = adminToken, init?: RequestInit) => app.handle(new Request(`http://localhost/api/v1${path}`, { ...init, headers: { cookie: `session=${token}`, ...init?.headers } }));
    const upload = (entityType: string, id: string, token = adminToken) => {
      const form = new FormData();
      form.set("file", new File([Uint8Array.from([0xff, 0xd8, 0xff, 0, 0xff, 0xd9])], "evidence.jpg", { type: "image/jpeg" }));
      form.set("entityType", entityType); form.set("entityId", id);
      return request("/attachments", token, { method: "POST", body: form });
    };
    const invalidSignatureUpload = () => {
      const form = new FormData();
      form.set("file", new File([Uint8Array.from([1, 2, 3, 4])], "spoofed.jpg", { type: "image/jpeg" }));
      form.set("entityType", "product"); form.set("entityId", product.id);
      return request("/attachments", adminToken, { method: "POST", body: form });
    };

    assert.equal((await request(`/attachments?entityType=product&entityId=${product.id}`, viewerToken)).status, 200);
    assert.equal((await request(`/attachments?entityType=supplier&entityId=${supplier.id}`, viewerToken)).status, 200);
    assert.equal((await upload("product", foreignProduct.id)).status, 404);
    assert.equal((await upload("product", product.id, viewerToken)).status, 403);
    assert.equal((await upload("supplier", supplier.id, viewerToken)).status, 403);
    const invalidSignature = await invalidSignatureUpload();
    assert.equal(invalidSignature.status, 400, "invalid file signatures remain client validation errors");
    const denied = await upload("product", product.id);
    assert.equal(denied.status, 201);
    failPut = true;
    const failedUpload = await upload("product", product.id);
    assert.equal(failedUpload.status, 503);
    assert.doesNotMatch(await failedUpload.text(), /private-test-secret|private-attachments|attachments\//);
    const { AttachmentsService } = await import("../src/models/attachments/mvc/service");
    await AttachmentsService.retryCleanup();
    assert.equal((await db.select().from(schema.attachments).where(eq(schema.attachments.productId, product.id))).length, 1);
    const failedUploadTombstone = await db.select().from(schema.attachmentObjectCleanupQueue);
    assert.equal(failedUploadTombstone.length, 1);
    assert.equal(objects.has(failedUploadTombstone[0]!.objectKey), false, "failed upload object is removed");
    for (const [type, id] of [["supplier", supplier.id], ["movement", movement.id], ["purchaseOrder", purchaseOrder.id]] as const) {
      assert.equal((await upload(type, id)).status, 201);
      assert.equal((await request(`/attachments?entityType=${type}&entityId=${id}`)).status, 200);
    }
    const [supplierAttachment] = await db.select().from(schema.attachments).where(eq(schema.attachments.supplierId, supplier.id));
    assert.ok(supplierAttachment);
    await db.update(schema.attachments).set({ supplierId: null, movementId: movement.id }).where(eq(schema.attachments.id, supplierAttachment.id));
    const deletesBeforeDeniedOwner = objectDeletes;
    assert.equal(await AttachmentsService.remove(supplierAttachment.id, company.id, (row) => row.productId !== null), false, "delete permission is evaluated against the locked row's current owner type");
    assert.equal((await db.select().from(schema.attachments).where(eq(schema.attachments.id, supplierAttachment.id))).length, 1);
    assert.equal(objectDeletes, deletesBeforeDeniedOwner, "authorization denial does not touch storage");
    const listResponse = await request(`/attachments?entityType=product&entityId=${product.id}`);
    const [metadata] = await listResponse.json() as Array<Record<string, unknown>>;
    assert.ok(metadata?.id);
    for (const field of ["bucketName", "objectKey", "companyId", "status"]) assert.equal(field in metadata!, false);
    const download = await request(`/attachments/${metadata!.id}/download`, viewerToken);
    assert.equal(download.status, 200);
    assert.equal(download.headers.get("cache-control"), "private, no-store");
    assert.equal(download.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(new Uint8Array(await download.arrayBuffer()), Uint8Array.from([0xff, 0xd8, 0xff, 0, 0xff, 0xd9]));
    assert.equal((await request(`/attachments/${metadata!.id}`, viewerToken, { method: "DELETE" })).status, 404);
    failGet = true;
    const failedDownload = await request(`/attachments/${metadata!.id}/download`);
    assert.equal(failedDownload.status, 503);
    assert.doesNotMatch(await failedDownload.text(), /private-test-secret|private-attachments|attachments\//);
    const getsBeforeForeignAccess = objectGets;
    assert.equal((await request(`/attachments/${foreignAttachment.id}/download`)).status, 404);
    assert.equal(objectGets, getsBeforeForeignAccess, "tenant denial must occur before S3 access");

    // A download holding the row lock completes before deletion can remove the object.
    let signalGetStarted!: () => void;
    let releaseGet!: () => void;
    const getStarted = new Promise<void>((resolve) => { signalGetStarted = resolve; });
    const getRelease = new Promise<void>((resolve) => { releaseGet = resolve; });
    holdGet = { started: signalGetStarted, release: getRelease };
    const racingDownload = request(`/attachments/${metadata!.id}/download`);
    await getStarted;
    let deleteSettled = false;
    const racingDelete = request(`/attachments/${metadata!.id}`, adminToken, { method: "DELETE" }).then((response) => { deleteSettled = true; return response; });
    let waitingForRowLock = 0;
    for (let attempt = 0; attempt < 100 && waitingForRowLock === 0; attempt += 1) {
      const [activity] = (await client.query("select count(*)::int as count from pg_stat_activity where datname = current_database() and cardinality(pg_blocking_pids(pid)) > 0 and query ilike '%attachments%' and query ilike '%for update%'" )).rows;
      waitingForRowLock = activity?.count ?? 0;
      if (!waitingForRowLock) await new Promise((resolve) => setTimeout(resolve, 10));
    }
    assert.equal(waitingForRowLock, 1, "DELETE blocks on the row lock held for the active download");
    assert.equal(deleteSettled, false, "DELETE waits while the authorized download owns the row lock");
    releaseGet();
    const [racingDownloadResponse, racingDeleteResponse] = await Promise.all([racingDownload, racingDelete]);
    assert.equal(racingDownloadResponse.status, 200);
    assert.equal(racingDeleteResponse.status, 204);
    const getsAfterDelete = objectGets;
    assert.equal((await request(`/attachments/${metadata!.id}/download`)).status, 404);
    assert.equal(objectGets, getsAfterDelete, "a completed delete makes later downloads fail before S3 access");

    // Parent deletion cannot pass the composite FK while an upload is pending or ready.
    let signalStarted!: () => void;
    let releasePut!: () => void;
    const putStarted = new Promise<void>((resolve) => { signalStarted = resolve; });
    const putRelease = new Promise<void>((resolve) => { releasePut = resolve; });
    holdPut = { started: signalStarted, release: putRelease };
    const pendingUpload = upload("product", product.id);
    await putStarted;
    await assert.rejects(db.delete(schema.products).where(eq(schema.products.id, product.id)));
    releasePut();
    assert.equal((await pendingUpload).status, 201);

    // Durable cleanup survives an S3 error and succeeds on the next worker pass.
    const allAttachments = await db.select().from(schema.attachments).where(eq(schema.attachments.productId, product.id));
    assert.ok(allAttachments.length >= 1);
    failDelete = true;
    await request(`/attachments/${allAttachments[0]!.id}`, adminToken, { method: "DELETE" });
    const queued = await db.select().from(schema.attachmentObjectCleanupQueue);
    const deletedObjectKey = allAttachments[0]!.objectKey;
    assert.equal(queued.some((job) => job.objectKey === deletedObjectKey), true);
    await db.update(schema.attachmentObjectCleanupQueue).set({ availableAt: new Date(0) }).where(eq(schema.attachmentObjectCleanupQueue.objectKey, deletedObjectKey));
    await AttachmentsService.retryCleanup();
    assert.equal((await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, deletedObjectKey))).length, 1, "successful cleanup retains a tombstone");
    assert.equal(objects.has(deletedObjectKey), false);

    const staleKey = `attachments/${marker}-stale-pending`;
    objects.set(staleKey, Buffer.from("orphan"));
    await db.insert(schema.attachments).values({ companyId: company.id, productId: product.id, bucketName: "private-attachments", objectKey: staleKey, fileName: "stale.jpg", mimeType: "image/jpeg", sizeBytes: 6, status: "pending", createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) });
    await AttachmentsService.retryCleanup();
    assert.equal((await db.select().from(schema.attachments).where(eq(schema.attachments.objectKey, staleKey))).length, 0);
    assert.equal(objects.has(staleKey), false);
    assert.equal((await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, staleKey))).length, 1);

    // A pending PUT can outlive stale cleanup; the retained tombstone removes its late object.
    let signalLatePut!: () => void;
    let releaseLatePut!: () => void;
    const latePutStarted = new Promise<void>((resolve) => { signalLatePut = resolve; });
    const latePutRelease = new Promise<void>((resolve) => { releaseLatePut = resolve; });
    holdPut = { started: signalLatePut, release: latePutRelease };
    const lateUpload = upload("product", product.id);
    await latePutStarted;
    const [pausedRow] = await db.select().from(schema.attachments).where(eq(schema.attachments.status, "pending"));
    assert.ok(pausedRow);
    await db.update(schema.attachments).set({ createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000) }).where(eq(schema.attachments.id, pausedRow.id));
    await AttachmentsService.retryCleanup();
    assert.equal((await db.select().from(schema.attachments).where(eq(schema.attachments.id, pausedRow.id))).length, 0);
    assert.equal(objects.has(pausedRow.objectKey), false, "cleanup runs before the held PUT writes the object");
    const [lateTombstone] = await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, pausedRow.objectKey));
    assert.ok(lateTombstone, "cleanup job remains after a successful early DELETE");

    releaseLatePut();
    assert.equal((await lateUpload).status, 503, "a late PUT cannot publish ready after stale metadata was removed");
    assert.equal((await db.select().from(schema.attachments).where(eq(schema.attachments.objectKey, pausedRow.objectKey))).length, 0, "the pending row was deleted in the same transaction that created its tombstone");
    assert.equal(objects.has(pausedRow.objectKey), true, "held PUT creates the object after the first DELETE");
    const deletesBeforeRetry = objectDeletes;
    await db.update(schema.attachmentObjectCleanupQueue).set({ availableAt: new Date(0) }).where(eq(schema.attachmentObjectCleanupQueue.objectKey, pausedRow.objectKey));
    await Promise.all([AttachmentsService.retryCleanup(), AttachmentsService.retryCleanup()]);
    assert.equal(objectDeletes, deletesBeforeRetry + 1, "concurrent workers lease one tombstone only once");
    assert.equal(objects.has(pausedRow.objectKey), false, "retry deletes the late PUT object");
    assert.equal((await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, pausedRow.objectKey))).length, 1, "tombstone remains for future retries");

    // A worker resuming after its lease was reclaimed cannot overwrite the new worker's state.
    const leasedKey = `attachments/${marker}-expired-lease`;
    objects.set(leasedKey, Buffer.from("lease-test"));
    await db.insert(schema.attachmentObjectCleanupQueue).values({ bucketName: "private-attachments", objectKey: leasedKey, availableAt: new Date(0) });
    let signalFirstDelete!: () => void;
    let releaseFirstDelete!: () => void;
    const firstDeleteStarted = new Promise<void>((resolve) => { signalFirstDelete = resolve; });
    const firstDeleteRelease = new Promise<void>((resolve) => { releaseFirstDelete = resolve; });
    holdDelete = { started: signalFirstDelete, release: firstDeleteRelease };
    const realNow = Date.now;
    const fixedNow = realNow();
    Date.now = () => fixedNow;
    let staleWorker: Promise<void> | undefined;
    let freshWorker: Promise<void> | undefined;
    let releaseSecondDelete!: () => void;
    try {
      staleWorker = AttachmentsService.retryCleanup(1);
      await firstDeleteStarted;
      const [firstClaim] = await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, leasedKey));
      assert.equal(firstClaim?.attempts, 1);
      await db.update(schema.attachmentObjectCleanupQueue).set({ availableAt: new Date(0) }).where(eq(schema.attachmentObjectCleanupQueue.objectKey, leasedKey));
      let signalSecondDelete!: () => void;
      const secondDeleteStarted = new Promise<void>((resolve) => { signalSecondDelete = resolve; });
      const secondDeleteRelease = new Promise<void>((resolve) => { releaseSecondDelete = resolve; });
      holdDelete = { started: signalSecondDelete, release: secondDeleteRelease };
      freshWorker = AttachmentsService.retryCleanup(1);
      await secondDeleteStarted;
      const [secondClaim] = await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, leasedKey));
      assert.equal(secondClaim?.attempts, 2, "each claim advances the generation");
      assert.equal(secondClaim?.availableAt.getTime(), firstClaim?.availableAt.getTime(), "fixed clock gives both leases the same timestamp");
      releaseSecondDelete();
      await freshWorker;
      const [freshLeaseState] = await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, leasedKey));
      assert.ok(freshLeaseState);
      assert.equal(freshLeaseState.attempts, 2);
      const freshAvailableAt = freshLeaseState.availableAt.getTime();
      releaseFirstDelete();
      await staleWorker;
      const [afterStaleWorker] = await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, leasedKey));
      assert.ok(afterStaleWorker);
      assert.equal(afterStaleWorker.attempts, 2, "stale worker cannot change the newer generation");
      assert.equal(afterStaleWorker.availableAt.getTime(), freshAvailableAt, "stale worker cannot overwrite or delay the fresh worker's retry time");
    } finally {
      releaseSecondDelete?.();
      releaseFirstDelete();
      Date.now = realNow;
      await Promise.all([staleWorker, freshWorker].filter((worker): worker is Promise<void> => Boolean(worker)));
    }

    const cappedKey = `attachments/${marker}-generation-cap`;
    objects.set(cappedKey, Buffer.from("generation-cap"));
    await db.insert(schema.attachmentObjectCleanupQueue).values({ bucketName: "private-attachments", objectKey: cappedKey, availableAt: new Date(0), attempts: 2_147_483_647 });
    const deletesBeforeCap = objectDeletes;
    await AttachmentsService.retryCleanup(1);
    const [cappedJob] = await db.select().from(schema.attachmentObjectCleanupQueue).where(eq(schema.attachmentObjectCleanupQueue.objectKey, cappedKey));
    assert.equal(cappedJob?.attempts, 2_147_483_647, "generation is never incremented past PostgreSQL integer max");
    assert.equal(objectDeletes, deletesBeforeCap, "generation-capped tombstone is not claimed");
  } finally {
    await cleanup?.();
    await db?.$client.end();
    await client.end();
    storageServer.close();
    await once(storageServer, "close");
  }
});
