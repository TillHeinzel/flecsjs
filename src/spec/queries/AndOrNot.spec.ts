import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { and, not, or } from "#/.";

describe("And Or and Not operators", () => {
  describe("And-operator");
  {
    using world = new World();

    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());
    const matched = world.component("matched", z.boolean());

    const query = world.query(
      and(position, velocity), // and treats everything as filter, and does not modify the querytype
      matched,
    );

    const matchedEntity = world
      .entity()
      .set(position, 0)
      .set(velocity, 5)
      .set(matched, false);

    const nonMatchedEntity = world
      .entity()
      .set(position, 0)
      .set(matched, false);

    // only matched is a field
    query.each((matched) => {
      matched.set(true);
    });

    expect(matchedEntity.get(matched)).toBe(true);
    expect(nonMatchedEntity.get(matched)).toBe(false);
  }

  describe("Or-operator");
  {
    using world = new World();

    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());
    const matched = world.component("matched", z.boolean());

    const query = world.query(
      or(position, velocity), // or treats everything as filter, and does not modify the querytype. The typed alternative is called oneOf
      matched,
    );

    const matchedEntity1 = world.entity().set(velocity, 5).set(matched, false);

    const matchedEntity2 = world.entity().set(position, 0).set(matched, false);

    const nonMatchedEntity = world.entity().set(matched, false);

    // only matched is a field
    query.each((matched) => {
      matched.set(true);
    });

    expect(matchedEntity1.get(matched)).toBe(true);
    expect(matchedEntity2.get(matched)).toBe(true);
    expect(nonMatchedEntity.get(matched)).toBe(false);
  }

  test("Not-operator", () => {
    using world = new World();

    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());
    const frozen = world.tag("frozen");

    // query position and velocity for all non-frozen entities.
    const query = world.query(
      position,
      velocity,
      not(frozen), // not-terms are always filters and cannot be turned to fields, because they don't actually match anything specific
    );

    const matchedEntity = world.entity().set(position, 0).set(velocity, 5);

    const nonMatchedEntity = world
      .entity()
      .set(position, 0)
      .set(velocity, 5)
      .add(frozen);

    query.each((position, velocity) => {
      position.set(position.get() + velocity.get());
    });

    expect(matchedEntity.get(position)).toEqual(5);
    expect(nonMatchedEntity.get(position)).toEqual(0);
  });
});
