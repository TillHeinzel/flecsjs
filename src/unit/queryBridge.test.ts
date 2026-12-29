import { describe, expect, test } from "vitest";
import { z } from "zod";

import { field, notFrom, oneOf, optional } from "#/.";
import { World } from "#/testWorld";

describe("query bridge", () => {
  test("notFrom works in any position next to toggleable components", () => {
    using world = new World();
    const position = world.component("position", z.number());
    const frozen = world.tag("frozen");
    const list = world.entity("typelist").add(frozen);
    world.entity("plain").set(position, 1);
    world.entity("iced").set(position, 2).add(frozen);

    const matches: string[] = [];
    world
      .query(position, notFrom(list))
      .eachWithEntity((e, pos) =>
        matches.push(`${e.getName()}: ${pos.get()}`),
      );

    expect(matches).toEqual(["plain: 1"]);
  });

  test("values are readable if the component is only known at match time", () => {
    using world = new World();
    const likes = world.tag("likes");
    const apples = world.component("apples", z.number());
    world.entity("alice").set([likes, apples], 3);

    const values: unknown[] = [];
    world.query(field([likes, "*"])).each((pair) => values.push(pair.get()));

    expect(values).toEqual([3]);
  });

  test("components added without a value read as the schema default", () => {
    using world = new World();
    const health = world.component("health", z.number().default(10));
    const player = world.component("player", z.number());
    player.add([world.core.With, health]);
    const alice = world.entity("alice").set(player, 1);

    expect(alice.get(health)).toBe(10);
    const values: unknown[] = [];
    world.query(health).each((h) => values.push(h.get()));
    expect(values).toEqual([10]);
  });

  test("cascade can be combined with an explicit relationship", () => {
    using world = new World();
    const containedBy = world.entity("containedBy").add(world.core.Traversable);
    const depth = world.component("depth", z.number());
    const inner = world.entity("inner").set(depth, 2);
    const outer = world.entity("outer").set(depth, 1);
    inner.add([containedBy, outer]);
    world.entity("innermost").set(depth, 3).add([containedBy, inner]);

    const order: string[] = [];
    world
      .query(depth, optional(depth).up(containedBy).cascade())
      .eachWithEntity((e) => order.push(e.getName()));

    expect(order).toEqual(["outer", "inner", "innermost"]);

    order.length = 0;
    world
      .query(depth, optional(depth).up(containedBy).cascade().desc())
      .eachWithEntity((e) => order.push(e.getName()));

    expect(order).toEqual(["innermost", "inner", "outer"]);
  });

  test("oneOf matches whichever option an entity has", () => {
    using world = new World();
    const left = world.component("left", z.number());
    const right = world.component("right", z.number());
    world.entity("l").set(left, 1);
    world.entity("r").set(right, 2);
    world.entity("neither");

    const matches: string[] = [];
    world
      .query(oneOf(field(left), field(right)))
      .eachWithEntity((e, value) =>
        matches.push(`${e.getName()}: ${value.get()}`),
      );

    expect(matches).toIncludeSameMembers(["l: 1", "r: 2"]);
  });

  test("setting an unknown variable fails", () => {
    using world = new World();
    const tag = world.tag("tag");
    const query = world.query(tag).setVariable("missing", world.entity("e"));

    expect(() => query.each(() => {})).toThrow("missing");
  });
});
