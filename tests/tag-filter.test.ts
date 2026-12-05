import assert from "node:assert/strict";
import test from "node:test";

import { PgDialect } from "drizzle-orm/pg-core";

test("tag filters scope one or multiple tags to the company and entity", async () => {
  Object.assign(process.env, {
    NODE_ENV: "test",
    DATABASE_URL: "postgres://unused:unused@127.0.0.1:1/tenant_test",
    JWT_SECRET: "unused-test-secret",
    COOKIE_SECURE: "false",
    NEXT_PUBLIC_API_URL: "http://localhost:3000",
  });
  const [{ filterEntityTags }, { products }, { TagEntityType }, { db }] =
    await Promise.all([
      import("../src/models/taggings/filter"),
      import("../src/server/db/schema"),
      import("../src/core/constants"),
      import("../src/server/db"),
    ]);
  try {
    const firstId = "e6eedf64-f438-4e0b-894b-f280768affa7";
    const secondId = "63db994b-d8b7-423e-89b6-d4d7d4d8c04f";
    for (const ids of [[firstId], [firstId, secondId]]) {
      const condition = filterEntityTags(
        {
          id: "tagIds",
          operator: "inArray",
          variant: "multiSelect",
          filterId: "x",
          value: ids,
        },
        products.id,
        TagEntityType.PRODUCT,
        "company-1"
      );
      assert.ok(condition);
      const query = new PgDialect().sqlToQuery(condition);
      assert.ok(query.params.includes("company-1"));
      assert.ok(query.params.includes(TagEntityType.PRODUCT));
      for (const id of ids) assert.ok(query.params.includes(id));
    }
    const malformedExclusion = filterEntityTags(
      {
        id: "tagIds",
        operator: "notInArray",
        variant: "multiSelect",
        filterId: "malformed",
        value: [firstId, "tag-1"],
      },
      products.id,
      TagEntityType.PRODUCT,
      "company-1"
    );
    assert.ok(malformedExclusion);
    assert.equal(new PgDialect().sqlToQuery(malformedExclusion).sql, "false");
    assert.throws(
      () =>
        filterEntityTags(
          {
            id: "tagIds",
            operator: "eq",
            variant: "multiSelect",
            filterId: "x",
            value: "tag-1",
          },
          products.id,
          TagEntityType.PRODUCT,
          "company-1"
        ),
      /no admitido/
    );
  } finally {
    await db.$client.end();
  }
});
