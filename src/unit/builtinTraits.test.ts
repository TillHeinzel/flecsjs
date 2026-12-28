import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";

describe("core Traits are connected correctly with the backend", () => {
  test.each([
    ["Acyclic", true],
    ["CanToggle", true],
    ["DontFragment", true],
    ["Exclusive", true],
    ["Final", true],
    ["Inheritable", true],
    ["OneOf", true],
    ["PairIsTag", true],
    ["Relationship", true],
    ["Reflexive", true],
    ["Singleton", true],
    ["Sparse", true],
    ["Symmetric", true],
    ["Target", true],
    ["Trait", true],
    ["Transitive", true],
    ["Traversable", true],
    ["With", true],
    ["OnDelete", true],
    ["OnDeleteTarget", true],
    ["Remove", false],
    ["Delete", false],
    ["Panic", false],
    ["OnInstantiate", true],
    ["Override", false],
    ["Inherit", false],
    ["DontInherit", false],
    ["ChildOf", true],
    ["OrderedChildren", false],
  ] as const)("%s", (name, isTrait) => {
    using world = new World();

    const builtin = world.core[name];
    expect(builtin.getId()).toBeGreaterThan(0);
    expect(builtin.getName()).toBe(name);
    expect(builtin.has(world.core.Trait)).toBe(isTrait);
    expect(builtin.has(world.core.Final)).toBe(false);
  });

  test("other core entities resolve to native IDs", () => {
    using world = new World();

    for (const name of ["IsA", "Disabled", "Parent"] as const) {
      expect(world.core[name].getId()).toBeGreaterThan(0);
      expect(world.core[name].getName()).toBe(name);
    }
  });
});
