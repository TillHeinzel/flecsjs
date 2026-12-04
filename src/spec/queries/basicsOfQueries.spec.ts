import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { field, filter, term } from "#/.";

describe("Basic Queries for components and tags", () => {
  test("We can query for a single component", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    // we can create a query for the registered component position
    const query = world.query(position);

    const entity = world.entity().set(position, { x: 1, y: 1 });

    // we can use each to iterate all matched combinations of components
    let text = "";
    let matchedCount = 0;
    query.each((position) => {
      matchedCount++;
      // we can read the data from position
      text = JSON.stringify(position.get());

      // we can also write to it
      position.set({ x: 10, y: 10 });
    });
    expect(matchedCount).toBe(1);
    expect(text).toEqual('{"x":1,"y":1}');
    expect(entity.get(position)).toEqual({ x: 10, y: 10 });
  });

  test("We can also query and get the matched entity as well", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );
    const strength = world.component("strength", z.number());

    const query = world.query(position);
    const entity = world
      .entity("bob")
      .set(position, { x: 0, y: 0 })
      .set(strength, 1);

    // The entity is put before the matched component (s)
    // (some fancy advanced queries cannot use this for reasons)
    let text = "";
    query.eachWithEntity((entity, position) => {
      // we can access properties on the entity
      text = entity.getName() + " is at " + JSON.stringify(position.get());

      // we can set other components on the entity, as long as they are not added
      entity.set(strength, 3);
    });
    expect(text).toEqual('bob is at {"x":0,"y":0}');
    expect(entity.get(strength)).toBe(3);
  });

  test("We can NOT add or remove components during query iteration (can be worked around with deferred operations)", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const query = world.query(position);
    const entity = world.entity("bob").set(position, { x: 0, y: 0 });

    // The entity is put before the matched component (s)
    // (some fancy advanced queries cannot use this for reasons)
    const isPretty = world.tag();
    query.eachWithEntity((entity) => {
      // We cannot add or remove components, because that could lead to moving
      // entities between tables, which would be like changing an array while
      // iterating it and lead to all kinds of weirdness. This can be resolved
      // (see below somewhere) with deferred operations.
      // Iterating by using the getIterators APIs does NOT have this safety.
      // you're on your own there.
      expect(() => entity.add(isPretty)).toThrow("Tables locked");
      expect(() => entity.remove(position)).toThrow("Tables locked");
    });

    expect(entity.has(isPretty)).toBe(false);
    expect(entity.has(position)).toBe(true);
  });

  // test("The iterator APIs do not have the table locking safety feature, but you can activate it manually", () => {
  //   using world = new World();

  //   const position = world.component(
  //     "position",
  //     z.object({ x: z.number(), y: z.number() }),
  //   );

  //   const query = world.query(position);
  //   const entity = world.entity("bob").set(position, { x: 0, y: 0 });

  //   const isPretty = world.tag();
  //   world.lockTables();
  //   query.getIteratorWithEntity().forEach(({ entity }) => {
  //     expect(() => entity.add(isPretty)).toThrow("Tables locked");
  //     expect(() => entity.remove(position)).toThrow("Tables locked");
  //   });
  //   world.unlockTables();

  //   expect(entity.has(isPretty)).toBe(false);
  //   expect(entity.has(position)).toBe(true);
  // });

  test("We can also get a standard TS iterator over matches", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const query = world.query(position);

    const entity = world.entity("bob").set(position, { x: 0, y: 0 });

    let text = "";
    // we can get an iterator
    query.getIterator().forEach(([position]) => {
      text = JSON.stringify(position.get());
      position.set({ x: 10, y: 10 });
    });
    expect(text).toEqual('{"x":0,"y":0}');
    expect(entity.get(position)).toEqual({ x: 10, y: 10 });
  });

  test("We can also get a standard TS iterator with entity", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const query = world.query(position);

    const entity = world.entity("bob").set(position, { x: 0, y: 0 });

    let text = "";
    // we can get an iterator
    query.getIteratorWithEntity().forEach(({ match: [position], entity }) => {
      text = entity.getName() + " is at " + JSON.stringify(position.get());
      position.set({ x: 10, y: 10 });
    });
    expect(text).toEqual('bob is at {"x":0,"y":0}');
    expect(entity.get(position)).toEqual({ x: 10, y: 10 });
  });

  test("We can query for multiple components at once", () => {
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

    const entity = world
      .entity()
      .set(position, { x: 5, y: 4 })
      .set(velocity, { x: 10, y: 10 });

    query.each((position, velocity) => {
      const p = position.get();
      const v = velocity.get();
      position.set({ x: p.x + v.x, y: p.y + v.y });
    });

    expect(entity.get(position)).toEqual({ x: 15, y: 14 });
  });

  test("We can label a component as a filter, so it will filter the matches without being returned", () => {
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

  test("We can also query with a tag, which will be automatically treated as a filter", () => {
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
    expect(untypedVelocity).toEqual(velocity);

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
