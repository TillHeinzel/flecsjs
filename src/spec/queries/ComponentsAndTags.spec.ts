import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { field, filter, term } from "#/.";

describe("Queries for Components and Tags", () => {
  test("We can query for components", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const velocity = world.component(
      "velocity",
      z.object({ x: z.number(), y: z.number() }),
    );

    const query = world.query(position, velocity);

    const bob = world
      .entity("bob")
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    query.each((position, velocity) => {
      const p = position.get();
      const v = velocity.get();
      position.set({ x: p.x + v.x, y: p.y + v.y });
    });

    expect(bob.get(position)).toEqual({ x: 15, y: 14 });
  });

  test("We can label a component as a filter, so it will filter the matches without being added to the query-type", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const velocity = world.component(
      "velocity",
      z.object({ x: z.number(), y: z.number() }),
    );

    // get the velocities of all entities that also have a position, but do not access the position
    const query = world.query(filter(position), velocity);

    const entity = world
      .entity()
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    const nonMatchedEntity = world.entity().set(velocity, { x: -10, y: -20 });

    // the filter is not accessed in the iteration
    query.each((velocity) => {
      velocity.set({ x: 0, y: 0 });
    });

    // but the filter still constrains which entities are affected
    expect(entity.get(velocity)).toEqual({ x: 0, y: 0 });
    expect(nonMatchedEntity.get(velocity)).toEqual({ x: -10, y: -20 });
  });

  test("We can query with a tag, which will be automatically treated as a filter", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const velocity = world.component(
      "velocity",
      z.object({ x: z.number(), y: z.number() }),
    );

    const isAllowedToMove = world.tag();
    // tags are just entities, so this is equivalent to
    // const isAllowedToMove = world.entity();

    // get the velocities of all entities that are allowed to move
    const query = world.query(isAllowedToMove, position, velocity);

    const matchedEntity = world
      .entity()
      .add(isAllowedToMove)
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    const nonMatchedEntity = world
      .entity()
      .set(position, { x: 0, y: 0 })
      .set(velocity, { x: -10, y: -20 });

    // The tag is not part of the matched components, but still constrains matched entities
    query.each((position, velocity) => {
      const p = position.get();
      const v = velocity.get();

      position.set({ x: p.x + v.x, y: p.y + v.y });
    });

    expect(matchedEntity.get(position)).toEqual({ x: 15, y: 14 });
    expect(nonMatchedEntity.get(position)).toEqual({ x: 0, y: 0 });
  });

  test("We can treat a tag as a field as well, but type information is then lost", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const velocity = world.component(
      "velocity",
      z.object({ x: z.number(), y: z.number() }),
    );

    // this is interpreted as an entity, because we do not know the type of the component-operation
    const unTypedVelocity = world.lookupEntity("velocity")!;

    const query = world.query(position, field(unTypedVelocity));

    const entity = world
      .entity()
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    // fields are part of the interface
    query.each((position, velocity) => {
      const p = position.get();
      // we need to manually add the type information here
      const v = velocity.get() as { x: number; y: number };

      position.set({ x: p.x + v.x, y: p.y + v.y });
    });

    expect(entity.get(position)).toEqual({ x: 15, y: 14 });
  });

  test("filter and field functions are shorthand for the more general term-function", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const velocity = world.component(
      "velocity",
      z.object({ x: z.number(), y: z.number() }),
    );

    const unTypedVelocity = world.lookupEntity("velocity")!;

    // here position will be considered a field, while velocity will be a filter
    const query = world.query(term(position), term(unTypedVelocity));

    world.entity("notMatched").set(position, { x: 5, y: 4 });

    const entity = world
      .entity()
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    // fields are part of the interface
    query.each((position) => {
      const p = position.get();

      position.set({ x: p.x + 1, y: p.y + 2 });
    });

    expect(entity.get(position)).toEqual({ x: 6, y: 6 });
  });

  test("We can manually add type information for a field", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );
    const velocity = world.component(
      "velocity",
      z.object({ x: z.number(), y: z.number() }),
    );

    // this is interpreted as an entity, because we do not know the type of the component-operation
    const unTypedVelocity = world.lookupEntity("velocity")!;

    const query = world.query(
      position,
      field<{ x: number; y: number }>(unTypedVelocity),
    );

    const entity = world
      .entity()
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    query.each((position, velocity) => {
      const p = position.get();
      // no need to cast
      const v = velocity.get();

      position.set({ x: p.x + v.x, y: p.y + v.y });
    });

    expect(entity.get(position)).toEqual({ x: 15, y: 14 });
  });

  test("We can also just straight up query by component name (treated as a filter by default, not a field)", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const velocity = world.component(
      "velocity",
      z.object({ x: z.number(), y: z.number() }),
    );

    const isAllowedToMove = world.tag("isAllowedToMove");

    const query = world.query(
      "isAllowedToMove",
      position,
      field<{ x: number; y: number }>("velocity"),
    );

    const matchedEntity = world
      .entity()
      .add(isAllowedToMove)
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    const nonMatchedEntity = world
      .entity()
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    // isAllowedToMove is not part of the matched components, but still filters,
    // velocity is there with out defined type
    query.each((position, velocity) => {
      const p = position.get();
      const v = velocity.get();

      position.set({ x: p.x + v.x, y: p.y + v.y });
    });

    expect(matchedEntity.get(position)).toEqual({ x: 15, y: 14 });
    expect(nonMatchedEntity.get(position)).toEqual({ x: 5, y: 4 }); // did not move
  });
});
