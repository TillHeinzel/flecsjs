import { describe, expect, test } from "vitest";
import { z } from "zod";

import { World } from "#/testWorld";

describe("components: create, add, set, remove, check for", () => {
  test("Create a component", () => {
    using world = new World();
    const c = world.component("comp", z.number());

    expect(c.getName()).toEqual("comp");
  });

  test("getting a non-set component returns undefined", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    expect(e.get(health)).toBeUndefined();
  });

  test("getting a set component returns the set value", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    e.set(health, 11);
    expect(e.get(health)).toBe(11);
  });

  test("attempting to use add without an initializer that can default initialize throws", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());

    expect(() => e.add(health)).toThrow();
    expect(e.get(health)).toBeUndefined();
  });

  test("using add with a default-initializable component sets the value to the default", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number().default(17));

    e.add(health);
    expect(e.get(health)).toBe(17);
  });

  test("components are independent of each other", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    const mana = world.component("mana", z.number());
    e.set(health, 100);
    e.set(mana, 50);
    expect(e.get(health)).toBe(100);
    expect(e.get(mana)).toBe(50);
  });

  test("set can be chained", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    const e2 = e.set(health, 100);
    expect(e2).toBe(e);
  });

  test("a component that has been added can be checked for existence", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    e.set(health, 0);
    expect(e.has(health)).toBe(true);
  });

  test("Setting a component which doesn't fulfill the schema throws an error", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number().min(0).max(100));

    expect(() => e.set(health, -1)).toThrow("Invalid component data");
    expect(() => e.set(health, 101)).toThrow("Invalid component data");
  });

  test("invalid writes and repeated adds preserve existing component data", () => {
    using world = new World();
    const health = world.component("health", z.number().min(0));
    const e = world.entity().set(health, 10);

    expect(() => e.set(health, -1)).toThrow("Invalid component data");
    e.add(health);
    e.disableComponent(health);
    e.add(health);
    e.enableComponent(health);
    expect(e.get(health)).toBe(10);
  });

  test("component pairs validate writes and initialize defaults", () => {
    using world = new World();
    const amount = world.component("amount", z.number().min(0).default(4));
    const relationship = world.tag("relationship");
    const target = world.tag("target");
    const pair = world.pair(relationship, amount);
    const e = world.entity();
    const other = world.entity();
    const firstPair = world.pair(amount, target);

    e.add([amount, target]).add(pair);
    other.add([relationship, amount]).add(firstPair);
    expect(e.get([amount, target])).toBe(4);
    expect(e.get(pair)).toBe(4);
    expect(other.get([relationship, amount])).toBe(4);
    expect(other.get(firstPair)).toBe(4);
    expect(() => e.set([amount, target], -1)).toThrow("Invalid component data");
    expect(() => e.set(pair, -1)).toThrow("Invalid component data");
    expect(e.get([amount, target])).toBe(4);
    expect(e.get(pair)).toBe(4);
  });

  test("pair-is-tag relationships remain tags when the target is a component", () => {
    using world = new World();
    const target = world.component("target", z.number());
    const relation = world.tag("relation");
    const pair = world.pair(world.core.With, target);

    expect(pair.hasData()).toBe(false);
    relation.add(pair);
    expect(relation.has(pair)).toBe(true);
  });

  test("schema transformations are applied once when reading", () => {
    using world = new World();
    const label = world.component(
      "label",
      z.string().transform((s) => `${s}!`),
    );
    const e = world.entity().set(label, "hello");

    expect(e.get(label)).toBe("hello!");
  });

  test("clearing an entity removes all components from the entity", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    const mana = world.component("mana", z.number());
    e.set(health, 100);
    e.set(mana, 50);
    e.clear();
    expect(e.has(health)).toBe(false);
    expect(e.has(mana)).toBe(false);
    expect(e.get(health)).toBeUndefined();
    expect(e.get(mana)).toBeUndefined();
  });

  test("disabling a component makes it not gettable", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    e.set(health, 100);

    e.disableComponent(health);

    expect(e.get(health)).toBeUndefined();
  });

  test("re-enabling a component makes it gettable again with the original value", () => {
    using world = new World();
    const e = world.entity("e");
    const health = world.component("health", z.number());
    e.set(health, 100);

    e.disableComponent(health);
    e.enableComponent(health);

    expect(e.get(health)).toBe(100);
  });
});
