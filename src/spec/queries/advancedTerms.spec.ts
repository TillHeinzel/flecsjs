import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { not, oneOf, optional } from "#/.";

describe("Advanced Filters", () => {
  test("We can exclude certain things with the not-operator", () => {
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

  describe("-We can combine filters with the and/or operators");
  describe("-and/or operators can be arbitrarily nested");

  test("-We can use AndFrom, OrFrom, and NotFrom operators to filter based on the components of another entity", () => {
    // https://www.flecs.dev/flecs/md_docs_2Queries.html#andfrom-orfrom-notfrom-operators
  });
});

describe("Advanced Fields", () => {
  test("We can add optional fields that may or may not be populated", () => {
    using world = new World();
    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());
    const acceleration = world.component("acceleration", z.number());

    // query position and velocity and acceleration if its there
    const query = world.query(
      position,
      velocity,
      // optional terms are always fields,
      // and cannot be filters, because they don't constrain anything.
      // they are readonly by default
      optional(acceleration),
    );

    const withCaffeine = world
      .entity()
      .set(position, 2)
      .set(velocity, 5)
      .set(acceleration, 3);

    const withoutCaffeine = world.entity().set(position, 2).set(velocity, 5);

    // a.get()  will be number | undefined
    query.each((p, v, a) => {
      const acc = a.get();
      if (acc !== undefined) {
        v.set(v.get() + acc);
      }
      p.set(p.get() + v.get());
    });

    expect(withCaffeine.get(position)).toEqual(2 + 5 + 3);
    expect(withCaffeine.get(velocity)).toEqual(5 + 3);

    expect(withoutCaffeine.get(position)).toEqual(2 + 5);
    expect(withoutCaffeine.get(velocity)).toEqual(5);
  });

  test(`We can use the oneOf operator to create multi-option fields`, () => {
    using world = new World();
    const collects = world.component("collects", z.number());
    const putsIn = world.tag();
    const basket = world.component("basket", z.object({ val: z.number() }));
    const bucket = world.component("bucket", z.number());

    const query = world.query(
      world.pair(collects, world.wildcard),
      oneOf(world.pair(putsIn, basket), world.pair(putsIn, bucket)),
    );

    // oneOf also works with components, tags, etc.
    const apples = world.entity();
    const pears = world.entity();

    const alice = world
      .entity()
      .set([collects, apples], 5)
      .set([putsIn, basket], { val: 0 });

    const bob = world
      .entity()
      .set([collects, apples], 6)
      .set([collects, pears], 14)
      .set([putsIn, basket], { val: 0 })
      .set([putsIn, bucket], 0);
    const mouth = world.entity();

    world.entity("clive").set([collects, apples], 7).add([putsIn, mouth]);

    let lost = 0;

    // Here container.get() will return  {val: number} | number
    query.each((collects, container) => {
      if (container.isSameAs(world.pair(putsIn, basket))) {
        container.set({ val: container.get().val + collects.get() });
      } else if (container.isSameAs(world.pair(putsIn, bucket))) {
        container.set(container.get() + collects.get());
      } else {
        // this now never happens, because clive does not get matched
        lost += collects.get();
      }
    });
    expect(alice.get([putsIn, basket])!.val).toEqual(5);
    expect(bob.get([putsIn, bucket])).toEqual(6 + 14);
    // the two-store bug still happens
    expect(bob.get([putsIn, basket])).toEqual({ val: 6 + 14 });
    // clive does not get matched, so he ends up not eating any apples!
    expect(lost).toBe(0);
  });
});
