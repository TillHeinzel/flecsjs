import { expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

import {
  field,
  optional,
  QueryWithEntityAccess,
  readOnly,
  ReadOnly,
} from "#/.";

test("We can match components on a parent as well as the entity itself", () => {
  using world = new World();

  const position = world.component("position", z.number());

  const parent = world.entity("parent").set(position, 1);

  const childWithPos = world
    .entity("childWithPos")
    .childOf(parent)
    .set(position, 2);
  const childWithoutPos = world.entity("childWithoutPos").childOf(parent);

  const serializedMatches = (
    // note that components matched through traversal default to read-only, but still allow access to the entity
    query: QueryWithEntityAccess<[ReadOnly<number>]>,
  ) => {
    const matches = [] as string[];

    query.eachWithEntity((e, pos) => {
      matches.push(`${e.getName()}: ${pos.get()}`);
    });

    return matches;
  };

  // the self-marker means the component is matched on the entity itself. It is the default, so unneccessary to include in most cases.
  // matches parent and childWithPos, because those have their own position component
  expect(
    serializedMatches(world.query(field(position).self())),
  ).toIncludeSameMembers(["childWithPos: 2", "parent: 1"]);

  // up means only lookup on parent, but NOT on the entity itself. The parent is not matched, because it doesn't have a parent with position. The children are matched with the parent's value.
  expect(
    serializedMatches(world.query(field(position).up())),
  ).toIncludeSameMembers(["childWithPos: 1", "childWithoutPos: 1"]);

  // self and up means looup on self first, otherwise on parent. Parent and ChildWithPos match with their own values, while childWithouPos matches with the parent's value
  expect(
    serializedMatches(world.query(field(position).self().up())),
  ).toIncludeSameMembers([
    "parent: 1",
    "childWithPos: 2",
    "childWithoutPos: 1",
  ]);

  world.entity("grandChildOfChildWithPos").childOf(childWithPos);
  world.entity("grandChildOfChildWithout").childOf(childWithoutPos);

  // traversal goes up the chain until it hits the component, not just the immediate parent. So the grandchild of the child the child with pos matches on its immediate parent, while the grandchild derived from the childWithoutPos matches with the value from the parent
  expect(
    serializedMatches(world.query(field(position).up())),
  ).toIncludeAllMembers([
    "grandChildOfChildWithPos: 2",
    "grandChildOfChildWithout: 1",
  ]);
});

test("Components with (OnInstantiate, Inherit) are pr default matched traversing the IsA relationship", () => {
  using world = new World();

  const position = world
    .component("position", z.number())
    .add([world.core.OnInstantiate, world.core.Inherit]);

  const prototype = world.entity("prototype").set(position, 1);

  world
    .entity("concreteWithOwn")
    .add([world.core.IsA, prototype])
    .set(position, 2);
  world.entity("concreteWithout").add([world.core.IsA, prototype]);

  const matches = [] as string[];

  // this will pr default traverse the isA relationship with self|up
  world.query(field(position)).eachWithEntity((e, pos) => {
    matches.push(`${e.getName()}: ${pos.get()}`);
  });

  expect(matches).toIncludeAllMembers([
    "concreteWithOwn: 2", // matched on itself
    "concreteWithout: 1", // matched on the prototype
  ]);
});

test("Custom relationships can be traversed as well", () => {
  using world = new World();

  const containedBy = world.entity("containedBy").add(world.core.Traversable);

  const position = world.component("position", z.number());

  const container = world.entity("container").set(position, 1);

  world.entity("containee").add([containedBy, container]);

  const matches = [] as string[];

  // we specify the relationship by passing it to up. It just defaults to ChildOf
  world.query(field(position).up(containedBy)).eachWithEntity((e, pos) => {
    matches.push(`${e.getName()}: ${pos.get()}`);
  });

  expect(matches).toIncludeSameMembers(["containee: 1"]);
});

test("We can ensure parents are iterated before children", () => {
  using world = new World();

  const relativePosition = world.component("relPos", z.number().default(0));
  const worldPosition = world.component("worldPos", z.number().default(0));

  // every entity that gets a localposition also gets a globalposition
  relativePosition.add([world.core.With, worldPosition]);

  const sun = world.entity("sun").set(relativePosition, 1);
  world.entity("mercury").set(relativePosition, 1).childOf(sun);
  world.entity("venus").set(relativePosition, 2).childOf(sun);
  const earth = world.entity("earth").set(relativePosition, 3).childOf(sun);
  world.entity("luna").set(relativePosition, 0.1).childOf(earth);

  // the parentsBeforeChildren-modifier ensures parents are matched before children, so that their worldposition is up to date for when the children are matched. In flecs, this is called cascade, so cascade() works as well.
  const q = world.query(
    readOnly(relativePosition),
    optional(worldPosition).readOnly().up().parentsBeforeChildren(),
    worldPosition,
  );

  q.each((relativeToParent, parentWorld, thisWorld) => {
    const parentPos = parentWorld.get();

    if (parentPos !== undefined)
      thisWorld.set(parentPos + relativeToParent.get());
    else thisWorld.set(relativeToParent.get());
  });

  const matches = [] as string[];

  world.query(worldPosition).eachWithEntity((e, pos) => {
    matches.push(`${e.getName()}: ${pos.get()}`);
  });

  expect(matches).toIncludeAllMembers([
    "sun: 1",
    "mercury: 2",
    "venus: 3",
    "earth: 4",
    "luna: 4.1",
  ]);
});

test("We can ensure children are iterated before parents", () => {
  using world = new World();

  const ownMass = world.component("relPos", z.number().default(0));
  const fullMass = world.component("worldPos", z.number().default(0));

  // every entity that gets a localposition also gets a globalposition
  ownMass.add([world.core.With, fullMass]);

  const sun = world.entity("sun").set(ownMass, 10);
  world.entity("mercury").set(ownMass, 0.2).childOf(sun);
  world.entity("venus").set(ownMass, 1).childOf(sun);
  const earth = world.entity("earth").set(ownMass, 1).childOf(sun);
  world.entity("luna").set(ownMass, 0.1).childOf(earth);

  // the childrenBeforeParents-modifier ensures children are matched before their parents, so that their fullMass is up to date for when the parents are matched. In flecs, this would be done by calling cascade().desc(), so that works as well.
  const q = world.query(
    readOnly(ownMass),
    fullMass,
    optional(fullMass).readWrite().up().childrenBeforeParents(),
  );

  q.each((ownMass, thisFull, parentFullMass) => {
    // at this point, all the children are guaranteed to have added their own fullMass to thisFull, so we just add own
    thisFull.set(thisFull.get() + ownMass.get());

    const parentsMass = parentFullMass.get();

    // each child adds its own mass to the parent before the parent gets matched by the query
    if (parentsMass !== undefined)
      parentFullMass.set(parentsMass + thisFull.get());
  });

  const matches = [] as string[];

  world.query(fullMass).eachWithEntity((e, pos) => {
    matches.push(`${e.getName()}: ${pos.get()}`);
  });

  expect(matches).toIncludeAllMembers([
    "luna: 0.1",
    "earth: 1.1", // 1 + 0.1
    "venus: 1",
    "mercury: 0.2",
    "sun: 12.3", // 10 + 1.1 + 1 + 0.2
  ]);
});
