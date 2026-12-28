import { expect, test } from "vitest";

import { World } from "#/testWorld";

import { equals, nameSubstring, nequals } from "#/.";

test.skip("We can use equality operators to constrain the values that variables can take", () => {
  using world = new World();

  const likes = world.tag("likes");
  const eats = world.tag("eats");

  const apples = world.entity("apples");
  const crabapples = world.entity("crabapples");

  world.entity("Alice").add([likes, apples]).add([eats, apples]);
  world.entity("Bob").add([likes, crabapples]).add([eats, crabapples]);

  // We can use the equals operator to constrain the value of a variable to a particular entity or name. If the name does not exist at runtime, it will just quietly not match anything.
  {
    const query = world.query(
      [likes, "$a"],
      [eats, "$b"],
      equals("$a", apples),
      equals("$b", "apples"),
    );

    const matches = [] as string[];

    query.eachWithEntity((e) => {
      matches.push(e.getName()!);
    });

    expect(matches).toIncludeSameMembers(["Alice"]);
  }

  // We can use the nequals operator to constrain the value of a variable to NOT be a particular entity or name,
  // which also works by nesting a equals inside a not
  {
    const query = world.query(
      [likes, "$a"],
      [eats, "$b"],
      nequals("$a", crabapples),
    );

    const matches = [] as string[];

    query.eachWithEntity((e) => {
      matches.push(e.getName()!);
    });

    expect(matches).toIncludeSameMembers(["Alice"]);
  }

  // We can also use the nameSubstring operator to constrain the names of the entities that are acceptable by the variable
  {
    const query = world.query(
      [likes, "$a"],
      [eats, "$b"],
      nameSubstring("$a", "apples"),
    );

    const matches = [] as string[];

    query.eachWithEntity((e) => {
      matches.push(e.getName()!);
    });

    expect(matches).toIncludeSameMembers(["Alice"]);
  }

  // We can use the equals-operator with two variables as well
  {
    const query = world.query([likes, "$a"], [eats, "$b"], equals("$a", "$b"));

    const matches = [] as string[];

    query.eachWithEntity((e) => {
      matches.push(e.getName()!);
    });

    expect(matches).toIncludeSameMembers(["Alice", "Bob"]);
  }
});
