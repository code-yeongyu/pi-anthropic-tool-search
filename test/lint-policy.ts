// Keep the Bun toolchain checks separate from the Node-only npm consumer tests.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

function lint(input: string) {
	return spawnSync(
		"bun",
		[
			"lint",
			"--no-script",
			"--type-aware",
			"--deny-warnings",
			"--format=unix",
			"--stdin",
			"--stdin-filename=test/fixture.test.ts",
		],
		{ input, encoding: "utf8" },
	);
}

// Each violation must fail for the expected reason, not just a parser or config error.
const violations: [rule: string, input: string][] = [
	["eslint(prefer-const)", "export let count = 1;"],
	["typescript(no-explicit-any)", "export type Value = any;"],
	["typescript(no-non-null-assertion)", "export const read = (x?: number) => x!;"],
	["typescript(consistent-type-imports)", 'import { Stats } from "node:fs"; export type Info = Stats;'],
	["typescript(no-import-type-side-effects)", 'import { type Stats } from "node:fs"; export type Info = Stats;'],
	["typescript(no-unnecessary-type-assertion)", "export const read = (x: number) => x as number;"],
	["typescript(ban-ts-comment)", "// @ts-expect-error: deliberately invalid\nexport const n: number = false;"],
	["typescript(ban-ts-comment)", "// @ts-ignore\nexport const n: number = false;"],
	["eslint(eqeqeq)", "export const check = (x: unknown) => x == 1;"],
	["eslint(no-var)", "export var count = 1;"],
	["eslint(no-debugger)", "debugger;"],
	["eslint(no-dupe-keys)", "export const obj = { a: 1, a: 2 };"],
	["eslint(no-restricted-syntax)", "export let untyped;"],
	["eslint(no-restricted-syntax)", "export function set(n: number) { console.log(n, n = 1); }"],
	["eslint(no-restricted-syntax)", "export const text = `plain`;"],
	["eslint(no-restricted-syntax)", "for (const n of [1]) { console.log(n); continue; }"],
	["eslint(no-restricted-syntax)", 'export const check = (s: string) => s.toLowerCase() === "A";'],
	["eslint(no-restricted-syntax)", 'export const check = (s: string) => "a" !== s.toUpperCase();'],
	["eslint(array-callback-return)", "[1].map((n) => { console.log(n); });"],
	["unicorn(no-array-for-each)", "[1].forEach((n) => console.log(n));"],
	["unicorn(no-instanceof-array)", "export const check = (x: unknown) => x instanceof Array;"],
	["vitest(no-focused-tests)", 'import { it, expect } from "vitest"; it.only("a", () => expect(1).toBe(1));'],
	["vitest(no-disabled-tests)", 'import { it, expect } from "vitest"; it.skip("a", () => expect(1).toBe(1));'],
];

for (const [rule, input] of violations) {
	const { status, stdout, stderr } = lint(input);
	assert.equal(status, 1, `${rule}: ${stderr || stdout}`);
	assert.ok(stdout.includes(`[Error/${rule}]`), `${rule}: ${stdout}`);
}

// The four explicit exceptions in the original policy are intentional.
const allowed = lint(String.raw`
	import { join } from "path";
	export interface Empty {}
	export const control = /\x01/;
	export const path = (obj: Record<string, string>) => join(obj["name"] ?? ".");
	export let typed: string;
	export const matches = (s: string) => s.toLowerCase() === "a" || "B" === s.toUpperCase();
	for (let item of ["a", "b"]) {
		if (!item) continue;
		item += "!";
		typed = item;
	}
`);
assert.equal(allowed.status, 0, allowed.stderr || allowed.stdout);

function format(input: string) {
	return spawnSync("bun", ["fmt", "--no-script", "--stdin-filepath=src/fixture.ts"], { input, encoding: "utf8" });
}

const formatted = format(`import { z } from "z";
import { a } from "a";
export function names() {
  return [a, z, "more than eighty columns but within our configured maximum of 120 columns"];
}
`);
assert.equal(formatted.status, 0, formatted.stderr);
assert.equal(
	formatted.stdout,
	`import { a } from "a";
import { z } from "z";
export function names() {
\treturn [a, z, "more than eighty columns but within our configured maximum of 120 columns"];
}
`,
);
const malformed = format("export const invalid = ;");
assert.equal(malformed.status, 2, malformed.stderr);
assert.equal(malformed.stdout, "");

console.log(`Bun policy: ${violations.length} violations rejected, 4 exceptions allowed, 2 format checks passed.`);
