import { expect, test } from "vitest";
import { z } from "zod";

import { World } from "#/testWorld";

test("basic example", () => {
  using world = new World();

  const timeOfDay = world.component("timeOfDay", z.number());

  world.set(timeOfDay, 0.5);
  expect(world.get(timeOfDay)).toEqual(0.5);
});
