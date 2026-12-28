import { describe, expect, test } from "vitest";
import { z } from "zod";

import { World } from "#/testWorld";

describe("Tags: create, add, remove and check for", () => {
  test("Creating a tag with a name", () => {
    using world = new World();
    const c = world.tag("c");

    expect(c).toBeDefined();
  });

  test("add can be chained", () => {
    using world = new World();
    const tag = world.tag("tag");
    const e = world.entity("e");

    const e2 = e.add(tag);
    expect(e2).toBe(e);
  });

  test("adding a tag to an entity will show that it has that tag", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const e = world.entity("e");
    e.add(playerTag);

    expect(e.has(playerTag)).toBe(true);
    const aiTag = world.tag("ai");
    expect(e.has(aiTag)).toBe(false);
  });

  test("adding a tag to an entity will show that it has with wildcard", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const e = world.entity("e");
    expect(e.has(world.wildcard)).toBe(false);

    e.add(playerTag);
    expect(e.has(world.wildcard)).toBe(true);
  });

  test("adding a tag does not create pairs with that tag", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const e = world.entity("e");
    expect(e.has([playerTag, world.wildcard])).toBe(false);
    expect(e.has([world.wildcard, playerTag])).toBe(false);

    e.add(playerTag);
    expect(e.has([playerTag, world.wildcard])).toBe(false);
    expect(e.has([world.wildcard, playerTag])).toBe(false);
  });

  test("removing a tag from an entity will show that it no longer has that tag", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const e = world.entity("e");

    e.add(playerTag);
    expect(e.has(playerTag)).toBe(true);

    e.remove(playerTag);
    expect(e.has(playerTag)).toBe(false);
  });

  test("remove can be chained", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const e = world.entity("e");

    e.add(playerTag);
    const e2 = e.remove(playerTag);
    expect(e2).toBe(e);
  });

  test("removing * from an entity will remove any tags", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const aiTag = world.tag("ai");
    const e = world.entity("e");

    e.add(playerTag);
    e.add(aiTag);
    expect(e.has(playerTag)).toBe(true);
    expect(e.has(aiTag)).toBe(true);

    e.remove(world.wildcard);
    expect(e.has(playerTag)).toBe(false);
    expect(e.has(aiTag)).toBe(false);
  });

  test("removing [*,*] from an entity will not remove any tags", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const aiTag = world.tag("ai");
    const e = world.entity("e");

    e.add(playerTag);
    e.add(aiTag);
    expect(e.has(playerTag)).toBe(true);
    expect(e.has(aiTag)).toBe(true);

    e.remove([world.wildcard, world.wildcard]);
    expect(e.has(playerTag)).toBe(true);
    expect(e.has(aiTag)).toBe(true);
  });

  test("removing [tag,*] from an entity will not remove any tags", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const aiTag = world.tag("ai");
    const e = world.entity("e");

    e.add(playerTag);
    e.add(aiTag);
    expect(e.has(playerTag)).toBe(true);
    expect(e.has(aiTag)).toBe(true);

    e.remove([playerTag, world.wildcard]);
    expect(e.has(playerTag)).toBe(true);
    expect(e.has(aiTag)).toBe(true);
  });

  test("removing [*,tag] from an entity will not remove any tags", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const aiTag = world.tag("ai");
    const e = world.entity("e");

    e.add(playerTag);
    e.add(aiTag);
    expect(e.has(playerTag)).toBe(true);
    expect(e.has(aiTag)).toBe(true);

    e.remove([world.wildcard, aiTag]);
    expect(e.has(playerTag)).toBe(true);
    expect(e.has(aiTag)).toBe(true);
  });

  test("adding a tag twice changes nothing", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const aiTag = world.tag("ai");
    const e = world.entity("e");

    e.add(playerTag);
    expect(e.has(playerTag)).toBe(true);

    expect(() => e.add(playerTag)).not.toThrow();
    expect(e.has(playerTag)).toBe(true);
  });

  test("removing tag the entity does not have does nothing", () => {
    using world = new World();
    const aiTag = world.tag("ai");
    const e = world.entity("e");

    expect(() => e.remove(aiTag)).not.toThrow();
  });

  test("clear removes all tags from the entity", () => {
    using world = new World();
    const playerTag = world.tag("player");
    const aiTag = world.tag("ai");
    const e = world.entity("e");
    e.add(playerTag);
    e.add(aiTag);
    e.clear();

    expect(e.has(playerTag)).toBe(false);
    expect(e.has(aiTag)).toBe(false);
  });

  test("clear can be chained", () => {
    using world = new World();
    const e = world.entity("e");

    const e2 = e.clear();

    expect(e2).toBe(e);
  });

  test("entities can be used as tags on other entities, as tags are just entities", () => {
    using world = new World();
    const bob = world.entity("Bob");
    const alice = world.entity("Alice");
    alice.add(bob);

    expect(alice.has(bob)).toBe(true);
  });

  test("Trying to set data on a tag throws", () => {
    using world = new World();
    const tag = world.tag("tag");
    const e = world.entity("e");
    // @ts-expect-error
    expect(() => e.set(tag, 5)).toThrow('"tag" has no data to be set');
    // @ts-expect-error
    expect(() => e.set([tag, tag], 5)).toThrow("has no data to be set");
    const component = world.component("component", z.number());
    expect(() => e.set([world.core.With, component], 5)).toThrow(
      "has no data to be set",
    );
    expect(e.has(tag)).toBe(false);
    e.add(tag);
    expect(e.has(tag)).toBe(true);
  });
});
