import { expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

test("disabled entities are not matched", () => {
  using world = new World();

  const position = world.component(
    "position",
    z.object({ x: z.number(), y: z.number() }),
  );

  const query = world.query(position);

  const e1 = world.entity().set(position, { x: 1, y: 1 });
  const e2 = world.entity().set(position, { x: 3, y: 4 });
  e2.disable();

  let text = "";
  let matchedCount = 0;
  query.each((position) => {
    matchedCount++;
    // we can read the data from position
    text = JSON.stringify(position.get());

    // we can also write to it
    position.set({ x: 10, y: 10 });
  });

  // e2 was not matched
  expect(matchedCount).toBe(1);
  expect(text).toEqual('{"x":1,"y":1}');
  expect(e1.get(position)).toEqual({ x: 10, y: 10 });
  expect(e2.get(position)).toEqual({ x: 3, y: 4 });
});
