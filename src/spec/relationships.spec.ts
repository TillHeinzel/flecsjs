import { expect, test } from "vitest";
import { z } from "zod";

import { wildcard } from "#/index";
import { World } from "#/testWorld";

test("relationship example", () => {
  using world = new World();

  const grows = world.tag("grows");
  const stores = world.component("stores", z.number());
  const describes = world.component("describes", z.string());

  const apples = world.entity("apples");
  const pears = world.entity("pears");

  const bob = world
    .entity("Bob")
    // we can add pair-tags like this, if neither part of the pair has data associated with it
    .add([grows, apples])
    // and we can set the value of a pair-component like this:
    .set([stores, apples], 3)
    // as long as one part of the pair is different, they count as different components (except if the relationship is marked as Exclusive)
    .set([stores, pears], 6)
    // technically, this does the same, but obviously looks weird, and has some differences due to the ordering. But the data can be associated with the second part of the pair:
    .set([pears, describes], "yum")
    // if both parts of the pair have data, its the first part that counts:
    .set([describes, stores], "storing stuff");
  // get works exactly as for components
  expect(bob.get([stores, apples])).toBe(3);
  expect(bob.get([stores, pears])).toBe(6);

  // has also works as for components, except that the wildcard is now useful:
  expect(bob.has([grows, apples])).toBe(true);
  expect(bob.has([grows, wildcard])).toBe(true);
  expect(bob.has([wildcard, apples])).toBe(true);

  // we can also get the first target for a relationship on an entity. Most useful if there is only one relationship of the type
  expect(bob.getTarget(grows)?.isSameAs(apples)).toBe(true);

  // we can also get all targets for a relationship
  expect(bob.getTargets(stores).map((e) => e.getName())).toEqual([
    "apples",
    "pears",
  ]);

  // we can manually create a pair
  const p = world.pair(grows, apples);
  expect(p.isPair()).toBe(true);
});
