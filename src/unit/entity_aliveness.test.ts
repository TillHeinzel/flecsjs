import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

describe.todo("entity aliveness and destruction", () => {
  test("new entities are alive", () => {
    using world = new World();
    const e = world.entity("a");

    expect(e.isAlive()).toBe(true);
  });

  test("destructed entities are not alive", () => {
    using world = new World();
    const e = world.entity("a");
    e.destruct();

    expect(e.isAlive()).toBe(false);
  });

  test("destructed entities cannot be looked up", () => {
    using world = new World();
    const e = world.entity("Bob");
    e.destruct();

    expect(world.lookupEntity("Bob")).toBeUndefined();
  });

  test("destructed entities have no name", () => {
    using world = new World();

    const e = world.entity("Bob");
    e.destruct();
    expect(e.getName()).toBeUndefined();
  });

  test("destructing an entity removes all its tags", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const aiTag = world.tag("ai");
    const e = world.entity("e");
    e.add(playerTag);
    e.add(aiTag);

    e.destruct();

    expect(e.has(playerTag)).toBe(false);
    expect(e.has(aiTag)).toBe(false);
  });

  test("destructing an entity removes all its components", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    const mana = world.component("mana", z.number());
    e.set(health, 100);
    e.set(mana, 50);

    e.destruct();

    expect(e.has(health)).toBe(false);
    expect(e.has(mana)).toBe(false);
    expect(e.get(health)).toBeUndefined();
    expect(e.get(mana)).toBeUndefined();
  });

  test("destructing an entity removes all its pair tags", () => {
    using world = new World();

    const eats = world.tag("eats");

    const apples = world.entity("apples");
    const pears = world.entity("pears");

    const bob = world.entity("bob");
    bob.add([eats, apples]);
    bob.add([eats, pears]);

    expect(bob.has([eats, apples])).toBe(true);
    expect(bob.has([eats, pears])).toBe(true);

    bob.destruct();

    expect(bob.has([eats, apples])).toBe(false);
    expect(bob.has([eats, pears])).toBe(false);
  });
});

describe.todo("entity enabled/disabled", () => {
  test("disabling adds the Disabled tag", () => {
    using world = new World();

    const e = world.entity("e");
    e.disable();
    expect(e.has(world.core.Disabled)).toBe(true);
  });

  test("enabling removes the Disabled tag", () => {
    using world = new World();

    const e = world.entity("e");
    e.disable();
    e.enable();
    expect(e.has(world.core.Disabled)).toBe(false);
  });
});
