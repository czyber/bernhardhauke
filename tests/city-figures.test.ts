import assert from "node:assert/strict";
import test from "node:test";
import { cheapestCut } from "../src/lib/seam-cut.ts";
import { tramPosition } from "../src/lib/tram-position.ts";

const stops = [
  { name: "A", at: 0, leaves: 10 },
  { name: "B", at: 400, leaves: 90 },
  { name: "C", at: 800, leaves: 170 },
];

test("a tram waits at its first stop and never passes the last one", () => {
  assert.equal(tramPosition(stops, 0), 0);
  assert.equal(tramPosition(stops, 10), 0);
  assert.equal(tramPosition(stops, 999), 800);
});

test("a tram stands at a stop at the reported time and moves evenly between", () => {
  assert.equal(tramPosition(stops, 90), 400);
  assert.equal(tramPosition(stops, 50), 200);
  assert.equal(tramPosition(stops, 130), 600);
});

test("a cut follows the cheap column", () => {
  const cost = [
    [5, 1, 5],
    [5, 1, 5],
    [5, 1, 5],
  ];
  assert.deepEqual(cheapestCut(cost), [
    [0, 1],
    [1, 1],
    [2, 1],
  ]);
});

test("a cut goes around what must not be cut", () => {
  const cost = [
    [5, 1, 5],
    [5, Infinity, Infinity],
    [5, 1, 5],
  ];
  const cut = cheapestCut(cost);
  assert.ok(cut);
  assert.ok(cut.some(([r, c]) => r === 1 && c === 0));
  assert.ok(cut.every(([r, c]) => cost[r][c] < Infinity));
});

test("a fully blocked grid has no cut", () => {
  assert.equal(
    cheapestCut([
      [1, 1],
      [Infinity, Infinity],
      [1, 1],
    ]),
    null,
  );
});
