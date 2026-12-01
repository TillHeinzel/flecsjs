import { expect, test } from "vitest";
import { z } from "zod";

import { World } from "#/testWorld";
import { Id, wildcard } from "../index";

test("basic example", () => {
  using world = new World();

  // component with data
  const position = world.component(
    "position",
    z.object({ x: z.number(), y: z.number() }),
  );

  // tag (no data)
  const walking = world.tag("walking");

  // Create an entity with name Bob
  const bob = world
    .entity("Bob")
    .set(position, { x: 10, y: 20 })
    // The add operation adds a component without setting a value. This is
    // useful for tags, or when adding a component with its default value.
    .add(walking);

  // Get the value for the Position component
  const pos = bob.get(position);
  expect(pos).toEqual({ x: 10, y: 20 });

  // Overwrite the value of the Position component
  bob.set(position, { x: 15, y: 25 });
  expect(bob.get(position)).toEqual({ x: 15, y: 25 });

  // Create another named entity
  const alice = world.entity("Alice").set(position, { x: 10, y: 20 });

  // Add a tag after entity is created
  alice.add(walking);

  // check type
  expect(alice.has(position)).toBe(true);
  expect(alice.has(walking)).toBe(true);

  //remove tag
  alice.remove(walking);
  expect(alice.has(position)).toBe(true);
  expect(alice.has(walking)).toBe(false);

  // we can also check by wildcard, which is a little useless but more useful for relationships
  expect(alice.has(wildcard)).toBe(true);

  // we can clear an entity, which removes all tags and components
  alice.clear();
  expect(alice.has(wildcard)).toBe(false);

  // we can also delete an entity
  alice.destruct();
  expect(alice.isAlive()).toBe(false);

  // entities can be created without a name
  const e = world.entity();
  expect(e.isAlive()).toBe(true);

  // we can still reference them by their id by writing #id instead of the name
  const eId = e.getId();
  expect(world.entity(`#${eId}`).isSameAs(e)).toBe(true);

  // we can lookup entities by name
  const maybeBob = world.lookupEntity("Bob");
  expect(maybeBob).toBeDefined();

  // we can check if two ids are the same (ids are entities or pairs)
  expect(maybeBob?.isSameAs(bob)).toBe(true);

  // we can also get the name of an entity
  expect(maybeBob?.getName()).toEqual(bob.getName());

  // names must be unique. When we request another entity with the same name as an existing entity, the world will return the existing entity
  const bob3 = world.entity("Bob");
  expect(bob3.isSameAs(bob)).toBe(true);

  // we can change an entity's name, as long as the name is still unique in its scope (see hierarchy example for what scope means)
  e.setName("henry");
  expect(e.getName()).toEqual("henry");

  // if the name is already in use, setName does quietly fails:
  e.setName("Bob");
  expect(e.getName()).toEqual("henry");

  // we can disable or enable entities, which means it won't be matched by queries (see queries spec for details) and allows disabling systems (see systems spec for details). It is included here for completeness:
  e.disable();
  expect(e.has(world.core.Disabled)).toBe(true);

  e.enable();
  expect(e.has(world.core.Disabled)).toBe(false);

  // we can also disable a component on an entity, which makes it behave as if it doesn't have it without moving it to another table
  bob.disableComponent(position);
  expect(bob.get(position)).toBeUndefined();

  // if we reenable the component, it will have its original value
  bob.enableComponent(position);
  expect(bob.get(position)).toEqual({ x: 15, y: 25 });

  // we can also iterate all components of an entity
  const names = [] as string[];
  bob.each((id: Id) => {
    names.push(id.getName());
  });
});
