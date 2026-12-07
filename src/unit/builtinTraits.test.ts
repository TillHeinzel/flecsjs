import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";

describe("core Traits are connected correctly with the backend", () => {
  test("Acyclic", () => {
    using world = new World();

    expect(world.core.Acyclic.has(world.core.Trait)).toBe(true);
    expect(world.core.Acyclic.has(world.core.Final)).toBe(true);
  });

  test("CanToggle", () => {
    using world = new World();

    expect(world.core.CanToggle.has(world.core.Trait)).toBe(true);
    expect(world.core.CanToggle.has(world.core.Final)).toBe(true);
  });

  test("DontFragment", () => {
    using world = new World();

    expect(world.core.DontFragment.has(world.core.Trait)).toBe(true);
    expect(world.core.DontFragment.has(world.core.Final)).toBe(true);
  });

  test("Exclusive", () => {
    using world = new World();

    expect(world.core.Exclusive.has(world.core.Trait)).toBe(true);
    expect(world.core.Exclusive.has(world.core.Final)).toBe(true);
  });

  test("Final", () => {
    using world = new World();

    expect(world.core.Final.has(world.core.Trait)).toBe(true);
    expect(world.core.Final.has(world.core.Final)).toBe(true);
  });

  test("Inheritable", () => {
    using world = new World();

    expect(world.core.Inheritable.has(world.core.Trait)).toBe(true);
    expect(world.core.Inheritable.has(world.core.Final)).toBe(true);
  });

  test("OneOf", () => {
    using world = new World();

    expect(world.core.OneOf.has(world.core.Trait)).toBe(true);
    expect(world.core.OneOf.has(world.core.Final)).toBe(true);
  });

  test("PairIsTag", () => {
    using world = new World();

    expect(world.core.PairIsTag.has(world.core.Trait)).toBe(true);
    expect(world.core.PairIsTag.has(world.core.Final)).toBe(true);
  });

  test("Relationship", () => {
    using world = new World();

    expect(world.core.Relationship.has(world.core.Trait)).toBe(true);
    expect(world.core.Relationship.has(world.core.Final)).toBe(true);
  });

  test("Reflexive", () => {
    using world = new World();

    expect(world.core.Reflexive.has(world.core.Trait)).toBe(true);
    expect(world.core.Reflexive.has(world.core.Final)).toBe(true);
  });

  test("Singleton", () => {
    using world = new World();

    expect(world.core.Singleton.has(world.core.Trait)).toBe(true);
    expect(world.core.Singleton.has(world.core.Final)).toBe(true);
  });

  test("Sparse", () => {
    using world = new World();

    expect(world.core.Sparse.has(world.core.Trait)).toBe(true);
    expect(world.core.Sparse.has(world.core.Final)).toBe(true);
  });

  test("Symmetric", () => {
    using world = new World();

    expect(world.core.Symmetric.has(world.core.Trait)).toBe(true);
    expect(world.core.Symmetric.has(world.core.Final)).toBe(true);
  });

  test("Target", () => {
    using world = new World();

    expect(world.core.Target.has(world.core.Trait)).toBe(true);
    expect(world.core.Target.has(world.core.Final)).toBe(true);
  });

  test("Trait", () => {
    using world = new World();

    expect(world.core.Trait.has(world.core.Trait)).toBe(true);
    expect(world.core.Trait.has(world.core.Final)).toBe(true);
  });

  test("Transitive", () => {
    using world = new World();

    expect(world.core.Transitive.has(world.core.Trait)).toBe(true);
    expect(world.core.Transitive.has(world.core.Final)).toBe(true);
  });

  test("Traversable", () => {
    using world = new World();

    expect(world.core.Traversable.has(world.core.Trait)).toBe(true);
    expect(world.core.Traversable.has(world.core.Final)).toBe(true);
  });

  test("With", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("OnDelete", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("OnDeleteTarget", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("Remove", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("Delete", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("Panic", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("OnInstantiate", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("Override", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("Inherit", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("DontInherit", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("ChildOf", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });

  test("OrderedChildren", () => {
    using world = new World();

    expect(world.core.With.has(world.core.Trait)).toBe(true);
    expect(world.core.With.has(world.core.Final)).toBe(true);
  });
});
