import { test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { field } from "#/.";

test("We can match components on a parent", () => {
  using world = new World();

  const position = world.component("position", z.number());

  const parent = world.entity("parent").set(position, 1);
  const child = world.entity("child").childOf(parent);

  const query1 = world.query(field(position));
});
