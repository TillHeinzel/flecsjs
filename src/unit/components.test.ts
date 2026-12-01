import { describe, expect, test } from "vitest";
import { z } from "zod";

import { World } from "#/testWorld";

describe.todo("components: create, add, set, remove, check for", () => {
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
