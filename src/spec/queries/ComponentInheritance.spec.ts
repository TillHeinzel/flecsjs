import { expect, test } from "vitest";

import { World } from "#/testWorld";

test.skip("We can match components that are inherited from other components", () => {
  using world = new World();

  const unit = world.tag("unit");
  const meleeUnit = world.tag("meleeUnit").isA(unit);
  const rangedUnit = world.tag("rangedUnit").isA(unit);

  world.entity("Brute01").add(meleeUnit);
  world.entity("Archer01").add(rangedUnit);

  const matches = [] as string[];

  world.query(unit).eachWithEntity((e) => {
    matches.push(e.getName());
  });

  expect(matches).toIncludeSameMembers(["Brute01", "Archer01"]);
});
