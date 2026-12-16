import { test } from "node:test";
import assert from "node:assert/strict";
import {
  dives,
  altitude,
  worldTime,
  phase,
  stops,
  ids,
  impact,
  sample,
  focusHold,
} from "../src/flight.ts";
test("Every menu link centers its chapter", () => {
  assert.equal(new Set(ids).size, 6);
  stops.forEach((t, i) => assert.equal(phase(t), i));
});
test("Camera passes above, below and behind the flacon continuously", () => {
  let prev = sample(0),
    yaw = 0,
    hi = 0,
    lo = 0;
  for (let i = 1; i <= 5000; i++) {
    const pose = sample(i / 5000);
    assert.ok(pose.every(Number.isFinite));
    assert.ok(pose[2] > 0.35 && pose[6] >= 20);
    assert.ok(Math.abs(pose[0] - prev[0]) < 0.019);
    assert.ok(Math.abs(pose[1] - prev[1]) < 0.02);
    assert.ok(Math.abs(pose[2] - prev[2]) < 0.145);
    yaw = Math.max(yaw, pose[0]);
    hi = Math.max(hi, pose[1]);
    lo = Math.min(lo, pose[1]);
    prev = pose;
  }
  assert.ok(yaw >= Math.PI * 4 && hi > 1.41 && lo < -1);
});
test("The world holds still while the camera continues", () => {
  assert.ok(focusHold(0.31) && focusHold(0.37));
  assert.equal(worldTime(0.31), worldTime(0.37));
  assert.equal(altitude(0.31), altitude(0.37));
  assert.notEqual(sample(0.31)[0], sample(0.37)[0]);
});
test("Impact, tiny rebound and rest on the marble", () => {
  assert.ok(altitude(0) > 30);
  assert.ok(altitude(impact) < 1e-8);
  assert.ok(altitude(impact + 0.011) > 0.04);
  assert.ok(altitude(1) < 1e-8);
});

test("Seal fills the lens and the portrait orbit retains its subject", () => {
  const view = sample(0.092);
  assert.ok(view[1] > 1.36 && view[2] < 5.7 && view[4] > 2);
  const out = new Float64Array(7);
  for (let n = 0; n <= 500; n++) {
    sample(n / 500, out, true);
    assert.ok(out.every(Number.isFinite) && out[2] > 0.35);
  }
  assert.ok(sample(0.092, out, true)[2] > view[2]);
  assert.ok(Math.abs(sample(0.389)[0] - sample(0.287)[0]) > 5);
});

import { journey } from "../src/collection.ts";
test("The four cuts cross the liquid and reveal the right edition in both directions", () => {
  for (const t of dives) {
    assert.ok(sample(t)[2] < 0.58 && sample(t)[4] < -0.55);
    assert.ok(sample(t - 0.035)[2] > 10 && sample(t + 0.035)[2] > 10);
  }
  const tour = stops.slice(0, 5);
  assert.deepEqual(tour.map(journey), [0, 1, 2, 3, 4]);
  assert.deepEqual(tour.reverse().map(journey), [4, 3, 2, 1, 0]);
});

import { matchScent } from "../src/match.ts";
test("All five scent matches are reachable. Majority, then note preference, resolve every trio.", () => {
  const counts = [0, 0, 0, 0, 0];
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++)
      for (let k = 0; k < 5; k++) {
        const n = matchScent([i, j, k]);
        counts[n]++;
        assert.equal(n, i === j ? i : k);
      }
  assert.deepEqual(counts, [25, 25, 25, 25, 25]);
  assert.throws(() => matchScent([0, 1, 7]), RangeError);
});
test("Logo close-up comes before the seal, descent and first immersion", () => {
  const hero = sample(0),
    label = sample(0.042),
    seal = sample(0.09);
  assert.ok(label[2] < hero[2] * 0.4 && Math.abs(label[4] + 0.4) < 0.07);
  assert.ok(seal[4] > 2 && dives[0] > 0.09);
});
