import { World } from "#/testWorld";
import { describe, expect, test } from "vitest";
import { z } from "zod";

import { filter, not } from "#/.";

describe("Queries with hierarchies and inheritance", () => {
  test("Variables can be the starting point for name-based lookup in builtin parent-child relationships", () => {
    using world = new World();
    const spaceship = world.component("spaceship", z.string());
    const isPowered = world.tag();
    // The following query finds all spaceships that have a child
    // called "cockpit" which is not powered
    const query = world.query(
      spaceship,
      not(filter(isPowered).source("$this.cockpit")),
    );

    const decadeFalcon = world.entity().set(spaceship, "decade");

    world.entity("cockpit").childOf(decadeFalcon).add(isPowered);
    const centuryFalcon = world.entity().set(spaceship, "century");
    world.entity("cockpit").childOf(centuryFalcon);
    const matches = [] as string[];
    query.each((spaceship) => {
      matches.push(`${spaceship.get()}`);
    });

    expect(matches).toIncludeSameMembers(["century"]);
  });

  test(
    "Components that have the (OnInstantiate, DontInherit) property are ignored while matching AndFrom, OrFrom, NotFrom",
  );

  //https://www.flecs.dev/flecs/md_docs_2Queries.html#relationship-traversal
  test("-Relationship traversal");

  // https://www.flecs.dev/flecs/md_docs_2Queries.html#component-inheritance
  test(
    "We can query for a component and all subclasses of that component, as defined by the isA relationship",
  );
});
