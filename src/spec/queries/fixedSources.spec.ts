import { describe, expect, test } from "vitest";

import { field, filter, readWrite, writeOnly } from "#/.";
import { World } from "#/testWorld";
import { z } from "zod";

describe("Queries with fixed sources", () => {
  test("We can set a fixed source for terms", () => {
    using world = new World();

    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());
    const deltaTime = world.component("deltaTime", z.number());
    const paused = world.component("paused", z.boolean());

    const game = world.entity("game").set(deltaTime, 0.01).set(paused, false);

    const isEnabled = world.tag();
    const player = world.entity();
    // query to get position and velocity from the entity, and deltaTime and paused
    // from the game-entity. If game would not have either of those, the query would
    // not match any entities
    const query = world.query(
      position,
      velocity,
      field(deltaTime).source(game),
      field(paused).source("game"), // we can use the name here as well
      filter(isEnabled).source(player), // we can also set source on a filter
    );

    const e = world.entity().set(position, 0).set(velocity, 3);

    player.add(isEnabled);

    let dtSourceName = "";

    query.each((p, v, dt, paused) => {
      // fields with external sources have ReadOnly access pr default,
      // so only get, not set. This can be overwritten by explicitlt
      // setting access modifier
      if (!paused.get()) {
        p.set(p.get() + dt.get() * v.get());
      }

      // we can access the source for a particular field via the wrapper
      dtSourceName = dt.getSource().getName() ?? "";
    });

    expect(dtSourceName).toEqual("game");
    expect(e.get(position)).toEqual(0.03);
  });

  test("We can make queries with only fixed source terms", () => {
    using world = new World();

    const deltaTime = world.component("deltaTime", z.number());
    const bonuses = world.component(
      "bonuses",
      z.object({ speedup: z.number() }),
    );
    const withBonus = world.tag();

    const game = world
      .entity("game")
      .set(deltaTime, 0.01)
      .set([withBonus, deltaTime], 0);

    const playerStatus = world.entity().set(bonuses, { speedup: 2 });

    const query = world.query(
      field(deltaTime).source(game),
      writeOnly(world.pair(withBonus, deltaTime)).source(game), // fixed source means ReadOnly pr default
      field(bonuses).source(playerStatus),
    );

    // This will match once if the sources have the required components,
    // otherwise it will not match at all
    query.each((dt, dtWithBonus, bonuses) => {
      dtWithBonus.set(dt.get() * bonuses.get().speedup);
    });

    expect(game.get([withBonus, deltaTime])).toEqual(0.02);

    // The matched entity is not populated on purely fixed-source queries, so these do not work
    expect(() => {
      // @ts-expect-error // this is supposed to not exist on this one
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      query.eachWithEntity(() => {});
    }).toThrow();
    expect(() => {
      // @ts-expect-error // this is supposed to not exist on this one
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      query.getIteratorWithEntity();
    }).toThrow();
  });

  test("Fixed source queries with wildcards may match multiple times", () => {
    using world = new World();

    const resourceStore = world.component("resourceStore", z.number());
    const allResourcesBonus = world.component("allResourcesBonus", z.number());

    const game = world.entity("game").set(allResourcesBonus, 3);

    const player = world.entity();

    // the query does not have to match at query creation, only on iteration
    const query = world.query(
      field(allResourcesBonus).source(game),
      readWrite(world.pair(resourceStore, world.wildcard)).source(player),
    );

    const gold = world.entity();
    const poop = world.entity();

    player.set([resourceStore, gold], 10);
    player.set([resourceStore, poop], 1000);

    // This will match once for each resourceStore
    query.each((bonus, store) => {
      store.set(store.get() + bonus.get());
    });

    expect(player.get([resourceStore, gold])).toEqual(13);
    expect(player.get([resourceStore, poop])).toEqual(1003);
  });
});
