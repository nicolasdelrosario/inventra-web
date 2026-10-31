import assert from "node:assert/strict";
import test from "node:test";

import { memberFormResetAction } from "@/models/memberships/member-form-state";

test("member form loads defaults on open or selection change, not while editing", () => {
  assert.equal(
    memberFormResetAction(
      { open: false, memberId: null },
      { open: true, memberId: "member-1" }
    ),
    "load"
  );
  assert.equal(
    memberFormResetAction(
      { open: true, memberId: "member-1" },
      { open: true, memberId: "member-1" }
    ),
    "none"
  );
  assert.equal(
    memberFormResetAction(
      { open: true, memberId: "member-1" },
      { open: true, memberId: "member-2" }
    ),
    "load"
  );
  assert.equal(
    memberFormResetAction(
      { open: true, memberId: "member-1" },
      { open: false, memberId: null }
    ),
    "clear"
  );
});
