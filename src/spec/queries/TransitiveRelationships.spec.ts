import { expect, test } from "vitest";

import { filter } from "#/.";
import { World } from "#/testWorld";

test("We can match transitive relationships", () => {
  using world = new World();

  const locatedIn = world.tag("locatedIn").add(world.core.Transitive);

  const europe = world.entity("europe");
  const denmark = world.entity("denmark").add([locatedIn, europe]);
  const aarhus = world.entity("aarhus").add([locatedIn, denmark]);
  world.entity("arwos").add([locatedIn, aarhus]);

  const matches = [] as string[];

  world.query([locatedIn, europe]).eachWithEntity((e) => {
    matches.push(e.getName());
  });

  expect(matches).toIncludeSameMembers(["denmark", "aarhus", "arwos"]);
});

test("We can combine transitive relationships with variables", () => {
  using world = new World();

  const locatedIn = world.tag("locatedIn").add(world.core.Transitive);

  const europe = world.entity("europe");
  const denmark = world.entity("denmark").add([locatedIn, europe]);
  const aarhus = world.entity("aarhus").add([locatedIn, denmark]);
  world.entity("arwos").add([locatedIn, aarhus]);

  const country = world.tag("country");

  denmark.add(country);

  const matches = [] as string[];
  world
    .query([locatedIn, "$Place"], filter(country).source("$Place"))
    .eachWithEntity((e) => {
      matches.push(e.getName());
    });

  expect(matches).toIncludeSameMembers(["aarhus", "arwos"]);
});
