#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };

export interface Difference {
  path: string;
  left?: string;
  right?: string;
  kind: "missing-left" | "missing-right" | "type-changed";
}

function valueType(value: JsonValue): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function recordType(shape: Map<string, string>, path: string, type: string): void {
  const existing = shape.get(path);
  if (!existing) {
    shape.set(path, type);
    return;
  }
  const types = new Set([...existing.split(" | "), type]);
  shape.set(path, [...types].sort().join(" | "));
}

export function describeShape(value: JsonValue): Map<string, string> {
  const shape = new Map<string, string>();

  function visit(current: JsonValue, path: string): void {
    recordType(shape, path, valueType(current));
    if (Array.isArray(current)) {
      for (const item of current) visit(item, `${path}[*]`);
    } else if (current !== null && typeof current === "object") {
      for (const key of Object.keys(current).sort()) {
        visit(current[key] as JsonValue, `${path}.${key}`);
      }
    }
  }

  visit(value, "$");
  return shape;
}

export function diffShapes(left: JsonValue, right: JsonValue): Difference[] {
  const leftShape = describeShape(left);
  const rightShape = describeShape(right);
  const paths = [...new Set([...leftShape.keys(), ...rightShape.keys()])].sort();
  const differences: Difference[] = [];

  for (const path of paths) {
    const leftType = leftShape.get(path);
    const rightType = rightShape.get(path);
    if (leftType === undefined) {
      differences.push({ path, right: rightType!, kind: "missing-left" });
    } else if (rightType === undefined) {
      differences.push({ path, left: leftType, kind: "missing-right" });
    } else if (leftType !== rightType) {
      differences.push({ path, left: leftType, right: rightType, kind: "type-changed" });
    }
  }
  return differences;
}

async function load(path: string): Promise<JsonValue> {
  return JSON.parse(await readFile(path, "utf8")) as JsonValue;
}

async function main(args: string[]): Promise<number> {
  if (args.length !== 2) {
    console.error("Usage: json-shape-diff LEFT.json RIGHT.json");
    return 2;
  }
  const [leftPath, rightPath] = args as [string, string];
  const differences = diffShapes(await load(leftPath), await load(rightPath));
  if (differences.length === 0) {
    console.log("JSON shapes are compatible.");
    return 0;
  }

  console.log(`${"PATH".padEnd(42)} ${"LEFT".padEnd(18)} RIGHT`);
  for (const item of differences) {
    console.log(`${item.path.padEnd(42)} ${(item.left ?? "—").padEnd(18)} ${item.right ?? "—"}`);
  }
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => { process.exitCode = code; },
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 2;
    },
  );
}
