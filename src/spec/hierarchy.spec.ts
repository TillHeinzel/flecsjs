import { expect, test } from "vitest";
import { z } from "zod";

import { Entity } from "#/index";
import { World } from "#/testWorld";

test("childof hierarchy", () => {
  using world = new World();

  const position = world.component(
    "position",
    z.object({ x: z.number(), y: z.number() }),
  );

  const star = world.tag("Star");
  const planet = world.tag("Planet");
  const moon = world.tag("Moon");

  // Create a simple hierarchy.
  // Hierarchies use ECS relationships and the builtin ChildOf relationship to
  // create entities as children of other entities.
  const sun = world.entity("sun").set(position, { x: 0, y: 0 }).add(star);

  const mercury = world
    .entity("mercury")
    .set(position, { x: 10, y: 0 })
    .add(planet)
    // we can manually add a parent
    .add([world.core.ChildOf, sun]);

  // we can inspect the parent
  expect(mercury.getParent().isSameAs(sun));

  // equivalent to
  expect(mercury.has([world.core.ChildOf, sun])).toBe(true);

  // the parent will become part of the path of the child
  expect(mercury.getPath()).toEqual("sun.mercury");

  const venus = world
    .entity("venus") //
    .set(position, { x: 20, y: 0 })
    .add(planet)
    // shorthand
    .childOf(sun);

  expect(venus.getParent().isSameAs(sun));

  const earth = world
    // we can add the parent by passing a path on creation
    .entity("sun.earth")
    .set(position, { x: 30, y: 0 })
    .add(planet);

  expect(earth.getParent().isSameAs(sun));

  const luna = world
    // path can be nested arbitrarily deep
    .entity("sun.earth.luna")
    .set(position, { x: 40, y: 0 })
    .add(moon);

  expect(luna.getParent().isSameAs(earth)).toBe(true);

  // Lookup the earth by name. This needs to use the namespaced name or it won't work
  const e = world.lookupEntity("sun.earth");
  expect(e).toEqual(earth);

  // Lookup the moon by name relative
  const l = earth.lookup("luna");
  expect(l).toEqual(luna);

  const list = [] as { name: string; pos: { x: number; y: number } }[];

  // Do a depth-first walk of the tree
  const f = (e: Entity, pos: { x: number; y: number }) => {
    const relative_pos = e.get(position) ?? { x: 0, y: 0 };

    const absolute_pos = {
      x: pos.x + relative_pos.x,
      y: pos.y + relative_pos.y,
    };

    list.push({ name: e.getPath(), pos: absolute_pos });
    return absolute_pos;
  };

  iterate_tree(sun, f);

  function iterate_tree(
    e: Entity,
    f: (e: Entity, pos: { x: number; y: number }) => { x: number; y: number },
    pos = { x: 0, y: 0 },
  ) {
    const parent_pos = f(e, pos);

    // getChildren gets a list of all child-entities
    e.getChildren().forEach((child) => {
      iterate_tree(child, f, parent_pos);
    });
  }

  expect(list).toEqual([
    { name: "sun", pos: { x: 0, y: 0 } },
    { name: "sun.mercury", pos: { x: 10, y: 0 } },
    { name: "sun.venus", pos: { x: 20, y: 0 } },
    { name: "sun.earth", pos: { x: 30, y: 0 } },
    { name: "sun.earth.luna", pos: { x: 70, y: 0 } },
  ]);

  // We can also get all the children of the world, which are all objects that are not children of anything else
  const top_level = world.getChildren();
  expect(Array.from(top_level)).toIncludeAllMembers([sun]);
  expect(Array.from(top_level)).not.toIncludeAllMembers([
    mercury,
    venus,
    earth,
    luna,
  ]);

  // Children are recursively destructed when their parent is destructed.
  // Children are destructed before their parent
  sun.destruct();
  expect(earth.isAlive()).toBe(false);
  expect(luna.isAlive()).toBe(false);
  expect(mercury.isAlive()).toBe(false);
  expect(venus.isAlive()).toBe(false);

  // An alternative way to structure children is using the Parent-relationship, which stores the relationship differently and is more useful for "fixed" hierarchies, e.g. with prefabs.

  const spaceship = world.entity("spaceship");
  const cockpit = world.entity("cockpit").set(world.core.Parent, spaceship);

  // this works basically like the other relationship, although differently under the hood
  spaceship.destruct();
  expect(spaceship.isAlive()).toBe(false);
  expect(cockpit.isAlive()).toBe(false);
});

test("dotted paths resolve nested entities, components, and tags in queries", () => {
  using world = new World();
  const root = world.entity("root");
  const leaf = world.entity("root.child.leaf");
  world.entity("other.child.leaf");
  const position = world.component("types.position", z.number());
  const active = world.tag("types.active");
  world.entity("subject").set(position, 3).add(active);

  expect(root.lookup("child.leaf")?.isSameAs(leaf)).toBe(true);
  expect(world.lookupEntity("root.child.leaf")?.isSameAs(leaf)).toBe(true);
  const foundDuringImport = world.importModule({
    name: "module",
    register: (world: World) => {
      world.entity("root.child.leaf");
      return root.lookup("child.leaf");
    },
  });
  expect(foundDuringImport?.isSameAs(leaf)).toBe(true);
  expect(position.getPath()).toBe("types.position");
  expect(active.getPath()).toBe("types.active");

  const matches: string[] = [];
  world.query(position, active).eachWithEntity((entity) => {
    matches.push(entity.getName());
  });
  expect(matches).toEqual(["subject"]);
});
