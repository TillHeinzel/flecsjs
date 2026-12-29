import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { field, filter } from "#/.";

describe("Queries for Pairs", () => {
  test("Pairs work just like components, if they have known data, they are treated as fields, without it they are treated as filters, unless explicity stated otherwise", () => {
    using world = new World();

    const position = world.component("position", z.number());
    const velocity = world
      .component("velocity", z.number())
      .setName("velocity");

    const acceleration = world.component("acceleration", z.number());
    const xDir = world.entity("xDir");

    const isAllowedToMove = world.tag();

    // get the velocity as an entity
    const untypedVelocity = world.entity("velocity");
    expect(untypedVelocity.isSameAs(velocity)).toEqual(true);

    // Query for the x-position and x-velocity of all entities that are allowed to
    // move in x-dir and have an acceleration in x-direction, but do not access the
    // acceleration, even though it has data. Works the same if the data comes from the
    // target instead of the relationship.
    const query = world.query(
      world.pair(isAllowedToMove, xDir),
      [position, xDir], // can put in pairs like this as well
      filter(world.pair(acceleration, xDir)), // two arguments are treated as pair
      field<number>(world.pair(untypedVelocity, xDir)),
    );

    const matchedEntity = world
      .entity()
      .add([isAllowedToMove, xDir])
      .set([position, xDir], 0)
      .set([velocity, xDir], 5)
      .set([acceleration, xDir], 1);

    // lacks acceleration
    const nonMatchedEntity = world
      .entity()
      .add([isAllowedToMove, xDir])
      .set([position, xDir], 0)
      .set([velocity, xDir], 5);

    // lacks isAllowedToMove
    const nonMatchedEntity2 = world
      .entity()
      .set([position, xDir], 0)
      .set([velocity, xDir], 5)
      .set([acceleration, xDir], 1);

    // isAllowedToMove is not part of the matched components, but still filters,
    // velocity is there with out defined type
    query.each((position, velocity) => {
      position.set(position.get() + velocity.get());
    });

    expect(matchedEntity.get([position, xDir])).toEqual(5);
    expect(nonMatchedEntity.get([position, xDir])).toEqual(0);
    expect(nonMatchedEntity2.get([position, xDir])).toEqual(0);
  });
});
