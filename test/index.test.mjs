import assert from "node:assert/strict";
import test from "node:test";

import { describeShape, diffShapes } from "../dist/index.js";

test("collects mixed array item types", () => {
  const shape = describeShape({ values: [1, "two", null] });
  assert.equal(shape.get("$.values[*]"), "null | number | string");
});

test("reports added, removed and changed paths", () => {
  const differences = diffShapes(
    { id: 1, profile: { active: true } },
    { id: "1", name: "Ada" },
  );
  assert.deepEqual(differences, [
    { path: "$.id", left: "number", right: "string", kind: "type-changed" },
    { path: "$.name", right: "string", kind: "missing-left" },
    { path: "$.profile", left: "object", kind: "missing-right" },
    { path: "$.profile.active", left: "boolean", kind: "missing-right" },
  ]);
});
