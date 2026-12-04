import assert from "node:assert/strict";
import test from "node:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Toaster } from "../src/components/ui/sonner";

test("the toaster announces updates in Spanish", () => {
  const html = renderToStaticMarkup(createElement(Toaster));

  assert.match(html, /aria-label="Avisos(?: |")/);
  assert.match(html, /aria-live="polite"/);
});
