import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";

describe("entity creation and names", () => {
  test("default constructor", () => {
    using world = new World();

    expect(world).toBeInstanceOf(World);
  });

  test("create new entity with name", () => {
    using world = new World();
    const e = world.entity("Bob");

    expect(e.getName()).toBe("Bob");
  });

  test("lookup nonexistent name is undefined", () => {
    using world = new World();

    expect(world.lookupEntity("Bob")).toBeUndefined();
  });
});
