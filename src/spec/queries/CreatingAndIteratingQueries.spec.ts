import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import { field, filter, optional, or } from "#/.";

describe("Creating and iterating queries", () => {
  test("We can query for components using each", () => {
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

  test("We can also query and get the matched entity as well", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );
    const description = world.component("description", z.string());

    const query = world.query(position, description);
    const bob = world
      .entity("bob")
      .set(position, { x: 0, y: 0 })
      .set(description, "");

    // The entity is put before the matched component (s)
    // (some fancy advanced queries cannot use this for reasons that will be explained with those queries)
    query.eachWithEntity((entity, position, description) => {
      // we can access properties on the entity
      description.set(
        entity.getName() + " is at " + JSON.stringify(position.get()),
      );
    });
    expect(bob.get(description)).toBe('bob is at {"x":0,"y":0}');
  });

  test("each and eachWithEntity release their iterators when callbacks throw", () => {
    using world = new World();
    const position = world.component("position", z.number());
    world.entity("bob").set(position, 1);
    const query = world.query(position);
    const error = new Error("callback failed");

    for (const iterate of [
      (callback: () => void) => query.each(callback),
      (callback: () => void) => query.eachWithEntity(callback),
    ]) {
      expect(() =>
        iterate(() => {
          throw error;
        }),
      ).toThrow(error);
      let matches = 0;
      iterate(() => {
        matches++;
      });
      expect(matches).toBe(1);
    }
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

  test("We can also query with more fine control by using the run-function with a callback with an iterator", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );
    const description = world.component("description", z.string());

    const query = world.query(position, description);
    const bob = world
      .entity("bob")
      .set(position, { x: 0, y: 0 })
      .set(description, "");

    query.run((tables) => {
      tables.forEach((table) =>
        table.forEach((match) => {
          match.fields[1].set(
            match.entity().getName() +
              " is at " +
              JSON.stringify(match.fields[0].get()),
          );
        }),
      );
    });
    expect(bob.get(description)).toBe('bob is at {"x":0,"y":0}');
  });

  test("run maps fields around filters and exposes their sources and matched IDs", () => {
    using world = new World();
    const first = world.tag("first");
    const second = world.tag("second");
    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());
    const bob = world
      .entity("bob")
      .add(first)
      .add(second)
      .set(position, 2)
      .set(velocity, 3);
    const alice = world
      .entity("alice")
      .add(first)
      .add(second)
      .set(position, 4)
      .set(velocity, 5);

    world
      .query(filter(first), position, filter(second), velocity)
      .run((tables) => {
        for (const table of tables) {
          for (const match of table) {
            expect(match.fields).toHaveLength(2);
            expect(match.fields[0].getSource().isSameAs(match.entity())).toBe(
              true,
            );
            expect(
              match.fields[1].getMatchedId().asEntity()!.isSameAs(velocity),
            ).toBe(true);
            match.fields[0].set(match.fields[0].get() + match.fields[1].get());
          }
        }
      });

    expect(bob.get(position)).toBe(5);
    expect(alice.get(position)).toBe(9);
  });

  test("run exposes pair IDs and variables from the current match", () => {
    using world = new World();
    const apples = world.entity("apples");
    const amount = world.component("amount", z.number());
    const pair = world.pair(amount, apples);
    world.entity("bob").set(pair, 4);
    let matches = 0;

    world.query([amount, "$food"]).run((tables) => {
      for (const table of tables) {
        for (const match of table) {
          matches++;
          expect(match.getVariable("$food")?.isSameAs(apples)).toBe(true);
          expect(match.fields[0].getMatchedId().asPair()!.isSameAs(pair)).toBe(
            true,
          );
          expect(match.fields[0].get()).toBe(4);
        }
      }
    });
    expect(matches).toBe(1);
  });

  test("run maps fields after OR filters and reads absent optional values", () => {
    using world = new World();
    const first = world.tag("first");
    const second = world.tag("second");
    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());
    world.entity("bob").add(first).set(position, 4);
    let matches = 0;

    world
      .query(or(first, second), position, optional(velocity))
      .run((tables) => {
        for (const table of tables) {
          for (const match of table) {
            matches++;
            expect(match.fields[0].get()).toBe(4);
            expect(match.fields[1].get()).toBeUndefined();
          }
        }
      });
    expect(matches).toBe(1);
  });

  test("run reads fixed sources and rejects accessors after iteration", () => {
    using world = new World();
    const position = world.component("position", z.number());
    const bob = world.entity("bob").set(position, 4);
    let readAfterRun: (() => unknown) | undefined;
    let matches = 0;

    world.query(field(position).source(bob)).run((tables) => {
      for (const table of tables) {
        for (const match of table) {
          matches++;
          expect(match.fields[0].getSource().isSameAs(bob)).toBe(true);
          expect(match.fields[0].get()).toBe(4);
          readAfterRun = () => match.fields[0].get();
        }
      }
    });
    expect(matches).toBe(1);
    expect(readAfterRun).toThrow("Query table is no longer active");
  });

  test("We can NOT add or remove components during query iteration (can be worked around with deferred operations)", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const query = world.query(position);
    const bob = world.entity("bob").set(position, { x: 0, y: 0 });

    const isPretty = world.tag();
    query.eachWithEntity((entity) => {
      // We cannot add or remove components, because that could lead to moving entities between tables, which would be like changing an array while iterating it and lead to all kinds of weirdness. This can be resolved (see below somewhere) with deferred operations.

      expect(() => entity.add(isPretty)).toThrow("C++ code abort");
      expect(() => entity.remove(position)).toThrow("C++ code abort");
    });

    expect(bob.has(isPretty)).toBe(false);
    expect(bob.has(position)).toBe(true);
  });

  test("We can add/remove in queries by staging the operations and only applying them after the query is finished", () => {
    using world = new World();

    const position = world.component(
      "position",
      z.object({ x: z.number(), y: z.number() }),
    );

    const query = world.query(position);
    const bob = world.entity("bob").set(position, { x: 0, y: 0 });

    const isPretty = world.tag();

    const stage = world.getStage(0);

    query.eachWithEntity((entity) => {
      expect(() => entity.add(isPretty)).not.toThrow();
      expect(() => entity.remove(position)).not.toThrow();

      // the effects are not immediate!
      expect(bob.has(isPretty)).toBe(false);
      expect(bob.has(position)).toBe(true);
    });

    stage.merge();

    // after the merge, the effects happen
    expect(bob.has(isPretty)).toBe(true);
    expect(bob.has(position)).toBe(false);
  });
});
