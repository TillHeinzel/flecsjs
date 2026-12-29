import { expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { filter, notScope, QueryWithEntityAccess } from "#/.";

test("We can use NotScope to negate the combination of any number of terms", () => {
  using world = new World();

  const position = world.component("position", z.number());

  world.entity("childless");

  const p1 = world.entity("noChildrenWithPosition").set(position, 0);
  world.entity("childWithoutPosition").childOf(p1);

  const p2 = world.entity("someChildrenWithoutPosition").set(position, 1);
  world.entity("childWithoutPosition2").childOf(p2);

  world.entity("childWithPosition").childOf(p2).set(position, 1.1);

  const getMatchedNames = (query: QueryWithEntityAccess<any>) => {
    const matched = [] as string[];

    query.eachWithEntity((e) => matched.push(e.getName()));

    return matched;
  };

  // this finds all entities that have position, but don't have any children with position
  expect(
    getMatchedNames(
      world.query(
        position,
        notScope(
          filter([world.core.ChildOf, "$this"]).source("$child"),
          filter(position).source("$child"),
        ),
      ),
    ),
  ).toIncludeSameMembers(["noChildrenWithPosition", "childWithPosition"]);

  // // In contract, this finds all entities that have at least one child without position
  // expect(
  //   getMatchedNames(
  //     world.query(
  //       position,
  //       notScope(
  //         filter([world.core.ChildOf, "$this"]).source("$child"),
  //         filter(position).source("$child"),
  //       ),
  //     ),
  //   ),
  // ).toIncludeSameMembers([
  //   "noChildrenWithPosition",
  //   "someChildrenWithoutPosition",
  // ]);
});
