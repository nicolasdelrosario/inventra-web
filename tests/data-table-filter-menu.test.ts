import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("filter menu declares 28px controls for empty and active states", async () => {
  const source = await readFile(
    "src/components/data-table/data-table-filter-menu.tsx",
    "utf8"
  );

  assert.match(source, /filters\.length > 0 \? "size-7" : "h-7"/);
  assert.match(source, /className="flex h-7 items-center rounded-md/);
  assert.match(source, /className="h-full w-24 rounded-none/);
  const operatorTrigger = source.match(
    /<SelectTrigger\s+size="sm"\s+aria-controls=\{operatorListboxId\}\s+className="([^"]+)"/
  );
  assert.ok(operatorTrigger);
  assert.doesNotMatch(operatorTrigger[1]!, /\bh-7\b|data-size:h-7/);
  const booleanTrigger = source.match(
    /<SelectTrigger\s+size="sm"\s+id=\{inputId\}\s+aria-controls=\{inputListboxId\}\s+className="([^"]+)"/
  );
  assert.ok(booleanTrigger);
  assert.doesNotMatch(booleanTrigger[1]!, /\bh-7\b|data-size:h-7/);
  assert.match(
    source,
    /aria-label=\{`Quitar filtro \$\{columnMeta\?\.label \?\? column\.id\}`\}/
  );
});

test("command range inputs override their default height only in filter menu", async () => {
  const [menu, rangeFilter, input] = await Promise.all([
    readFile("src/components/data-table/data-table-filter-menu.tsx", "utf8"),
    readFile("src/components/data-table/data-table-range-filter.tsx", "utf8"),
    readFile("src/components/ui/input.tsx", "utf8"),
  ]);

  assert.match(menu, /\[&_\[data-slot='range-min'\]\]:h-7/);
  assert.match(menu, /\[&_\[data-slot='range-max'\]\]:h-7/);
  assert.match(rangeFilter, /data-slot="range-min"[\s\S]*className="h-8 w-full rounded"/);
  assert.match(rangeFilter, /data-slot="range-max"[\s\S]*className="h-8 w-full rounded"/);
  assert.match(input, /"h-8 w-full min-w-0/);
});
