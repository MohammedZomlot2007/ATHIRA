import { test } from "node:test";
import assert from "node:assert/strict";
import {
  sampleFlight,
  stops,
  sceneTime,
  phaseOf,
  altitude,
  focusHold,
  distance,
  impact,
} from "../src/flight.ts";

const lens = (t) => [...sampleFlight(7 * t, new Float64Array(6))];
test("The chapter links land on the intended copy", () => {
  stops.forEach((t, i) => assert.ok(Math.abs(phaseOf(7 * t) - i) < 1e-8));
});
test("A complete, continuous orbit on either side of the fall", () => {
  assert.ok(lens(0.292)[0] - lens(0)[0] > Math.PI * 2);
  assert.ok(lens(0.381)[1] > 1.43 && lens(0.467)[1] < -1.43);
  const eyeY = (t) =>
    altitude(7 * t) +
    lens(t)[4] +
    (distance / lens(t)[2]) * Math.sin(lens(t)[1]);
  assert.ok(eyeY(0.381) > altitude(7 * 0.381) + 10);
  assert.ok(eyeY(0.467) < altitude(7 * 0.467) - 10);
  const frames = Array.from({ length: 5001 }, (_, i) => lens(i / 5000));
  for (let i = 5000; i >= 0; i--) {
    const now = lens(i / 5000);
    assert.deepEqual(now, frames[i]);
    assert.ok(now.every(Number.isFinite) && now[2] > 0.75);
    if (i)
      assert.ok(now.every((x, j) => Math.abs(x - frames[i - 1][j]) < 0.04));
  }
});
test("Suspension freezes the garden while the camera continues around the bottle", () => {
  const t = 0.647;
  for (let i = 0; i <= 80; i++) {
    const u = t + i * 0.001;
    assert.ok(focusHold(u));
    assert.equal(altitude(7 * u), altitude(7 * t));
    assert.equal(sceneTime(u), sceneTime(t));
  }
  assert.ok(lens(0.727)[0] - lens(0.647)[0] > Math.PI * 1.5);
  assert.ok(altitude(7 * 0.9) < altitude(7 * t));
  assert.ok(altitude(7 * impact) < 0.000001 && Math.abs(altitude(7)) < 1e-12);
});
