import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { andFrom, notFrom, orFrom } from "#/.";

describe("AndFrom OrFrom and NotFrom operators", () => {
  test("AndFrom-operator", () => {
    using world = new World();

    const position = world.component("position", z.number().default(0));
    const velocity = world.component("velocity", z.number().default(0));
    const matched = world.component("matched", z.boolean().default(false));

    const typelist = world.entity("typelist").add(position).add(velocity);

    const query = world.query(
      andFrom(typelist), // this is a filter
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
  });

  test("OrFrom operator", () => {
    using world = new World();

    const position = world.component("position", z.number().default(0));
    const velocity = world.component("velocity", z.number().default(0));
    const matched = world.component("matched", z.boolean());

    const typelist = world.entity("typelist").add(position).add(velocity);

    const query = world.query(
      orFrom(typelist), // filter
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
  });

  test.skip("NotFrom operator", () => {
    using world = new World();

    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());
    const frozen = world.tag("frozen");

    const typelist = world.entity("typelist").add(frozen);

    // query position and velocity for all non-frozen entities.
    const query = world.query(
      position,
      velocity,
      notFrom(typelist), // not-terms are always filters and cannot be turned to fields, because they don't actually match anything specific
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
