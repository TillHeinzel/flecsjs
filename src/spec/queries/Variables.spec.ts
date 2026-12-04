import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";

import {
  equals,
  field,
  filter,
  nameSubstring,
  nequals,
  not,
  variable,
} from "#/.";
import { z } from "zod";

describe("Variables in queries", () => {
  test("We can use variables to constrain sources for matches", () => {
    using world = new World();

    const eats = world.entity("eats");
    const isHealthy = world.entity("isHealthy");

    // The following query is to find all (eats, *) pairs
    // that eat a food labelled as isHealthy
    const query = world.query(
      // this looks for (eats, *) pairs on entities,
      // and then populates the variable "food" with the result of the wildcard
      field([eats, variable("food")]),
      // This checks the sources in the variable "food" and filters if they have
      // isHealthy. If not, the match fails and continues with the next food
      filter(isHealthy).source(variable("food")),
    );

    // We can use a shorthand for the variable by supplying a name starting with $
    world.query([eats, "$food"], filter(isHealthy).source("$food"));

    const apples = world.entity("apples").add(isHealthy);
    const pears = world.entity("pears").add(isHealthy);
    const burger = world.entity("burger");
    const pizza = world.entity("pizza");

    world.entity("alice").add([eats, apples]).add([eats, burger]);
    world.entity("bob").add([eats, pears]);
    world.entity("cleo").add([eats, burger]).add([eats, pizza]);

    const matches = [] as string[];

    query.each((eatsPair) => {
      matches.push(
        `${eatsPair.getSource().getName()} eats healthy ${eatsPair.getPair()?.second().getName()}`,
      );
    });

    expect(matches).toIncludeSameMembers([
      "alice eats healthy apples",
      "bob eats healthy pears",
    ]);
  });

  test("The default source is actually a variable called this", () => {
    using world = new World();

    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());

    // this is the same as query(position, velocity), but with explicit sources
    const query = world.query(
      field(position).source("$this"), // equivalent to just field(position), populates $this
      field(velocity).source("$this"), // further constrains $this for possible matches
    );

    const alice = world.entity("alice").set(position, 0).set(velocity, 5);
    const bob = world.entity("bob").set(position, 0).set(velocity, 3);

    query.each((p, v) => {
      p.set(p.get() + v.get());
    });

    // both move as expected
    expect(alice.get(position)).toBe(5);
    expect(bob.get(position)).toBe(3);

    // But we can do weird shit with this, if we use separate variables

    const query2 = world.query(
      field(position).source("$this"), // same as before
      field(velocity).source("$other"), // does not constrain this, but matches all velocities on any entity
    );

    // matches position on the current matched entity, but velocity from anywhere,
    // so matches separately alice.p + alice.v, alice.p + bob.v, bob.p+alice.v, bob.p+bob.v
    query2.each((p, v) => {
      p.set(p.get() + v.get());
    });

    // the velocities from both alice and bob were matched
    expect(alice.get(position)).toBe(5 + 5 + 3);
    expect(bob.get(position)).toBe(3 + 5 + 3);
  });

  test(`Queries where all sources are other than $this cannot use eachWithEntity 
    or iteratorWithEntity (because entity is populated from $this)`, () => {
    using world = new World();

    const position = world.component("position", z.number());
    const velocity = world.component("velocity", z.number());

    // queries where all terms have sources that are not $this cannot access the entity
    const query = world.query(
      field(position).source("$some"),
      field(velocity).source("$other"),
    );

    world.entity("alice").set(position, 1).set(velocity, 5);
    world.entity("bob").set(position, 2).set(velocity, 3);

    // .each works as expected with different sources for each component
    // so matching all combinations of position and velocity
    const matches = new Array<string>();
    query.each((p, v) => {
      matches.push(`${p.get()};${v.get()}`);
    });

    expect(matches).toIncludeSameMembers(["1;5", "2;3", "2;5", "1;3"]);

    // trying to access the entity will throw
    expect(() => {
      // @ts-expect-error // this is supposed to not exist on this one
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      query.eachWithEntity(() => {});
    }).toThrow();
    expect(() => {
      // @ts-expect-error // this is supposed to not exist on this one
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call
      query.getIteratorWithEntity();
    }).toThrow();
  });

  test("A gameplay-ish example for using variables to constrain matches", () => {
    using world = new World();

    const spaceship = world.component(
      "spaceship",
      z.object({ registry: z.string(), length: z.number() }),
    );
    const isDockedTo = world.tag("isDockedTo");
    const isPlanet = world.tag("isPlanet");

    // finding all spaceships that are docked to location which are planets
    const query = world.query(
      spaceship,
      field([isDockedTo, "$location"]), // the currently checked entity must have (isDockedTo, *), where the result of * populates $location
      filter(isPlanet).source("$location"), // $location must has isPlanet
    );

    const earth = world.entity("earth").add(isPlanet);
    const ds9 = world.entity("ds9"); // not a planet

    world
      .entity("Enterprise-E")
      .set(spaceship, { registry: "NCC-1701-E", length: 685 })
      .add([isDockedTo, earth]);
    world
      .entity("Defiant")
      .set(spaceship, { registry: "NX-74205", length: 120 })
      .add([isDockedTo, ds9]);

    const matches = [] as string[];

    query.each((spaceship, dock) => {
      matches.push(
        `${spaceship.get().registry} is docked at ${dock.getPair()?.second().getName()}`,
      );
    });

    expect(matches).toIncludeSameMembers(["NCC-1701-E is docked at earth"]);
  });

  test("We can manually set variables on queries", () => {
    using world = new World();
    const eats = world.entity("eats");
    const isHealthy = world.entity("isHealthy");

    const query = world.query(
      field([eats, variable("food")]),
      filter(isHealthy).source(variable("food")),
    );

    const apples = world.entity("apples").add(isHealthy);
    const pears = world.entity("pears").add(isHealthy);
    const burger = world.entity("burger");
    const pizza = world.entity("pizza");

    world.entity("alice").add([eats, apples]).add([eats, burger]);
    world.entity("bob").add([eats, pears]);
    world.entity("cleo").add([eats, burger]).add([eats, pizza]);
    {
      const matches = [] as string[];

      // we can create a new query from an existing one by settings some variables.
      query.setVariables([["$food", apples]]).each((eatsPair) => {
        matches.push(
          `${eatsPair.getSource().getName()} eats healthy ${eatsPair.getPair()!.second().getName()}`,
        );
      });

      expect(matches).toIncludeSameMembers([
        "alice eats healthy apples",
        // no bobs pears despite them being healthy
      ]);
    }

    // setting variables does not change the original query
    {
      const matches = [] as string[];

      query.each((eatsPair) => {
        matches.push(
          `${eatsPair.getSource().getName()} eats healthy ${eatsPair.getPair()!.second().getName()}`,
        );
      });

      expect(matches).toIncludeSameMembers([
        "alice eats healthy apples",
        "bob eats healthy pears",
      ]);
    }
  });

  // test(`Terms that use variables set by optional terms must be marked dependent`, () => {
  //   const world = new World();
  //   const spaceship = world.component(
  //     "spaceship",
  //     z.object({ registry: z.string(), length: z.number() }),
  //   );
  //   const isDockedTo = world.tag("isDockedTo");
  //   const planet = world.component("planet", z.object({ radius: z.number() }));
  //   // finding all spaceships that are docked to location which are planets
  //   const query = world.query(
  //     spaceship,
  //     optional([isDockedTo, "$location"]),
  //     dependent(field(planet).source("$location")), // must be dependent, otherwise throws
  //   );
  //   const earth = world.entity("Earth").set(planet, { radius: 6378 });
  //   const ds9 = world.entity("Deep Space 9"); // not a planet
  //   world
  //     .entity("Enterprise-E")
  //     .set(spaceship, { registry: "NCC-1701-E", length: 685 })
  //     .add([isDockedTo, earth]);
  //   world
  //     .entity("Defiant")
  //     .set(spaceship, { registry: "NX-74205", length: 120 })
  //     .add([isDockedTo, ds9]);
  //   const matches = [] as string[];
  //   query.each((spaceship, dock, planet) => {
  //     if (dock !== undefined && planet !== undefined) {
  //       matches.push(
  //         `${spaceship.get().registry} is docked to planet ${dock.getPair()?.second().getName()} with radius ${planet.get()?.radius}`,
  //       );
  //     } else {
  //       matches.push(`${spaceship.get().registry} is not docked at a planet`);
  //     }
  //   });
  //   expect(matches).toIncludeSameMembers([
  //     "NCC-1701-E is docked at planet Earth with radius 6378",
  //     "NX-74205 is not docked at a planet",
  //   ]);
  // });

  test(`Terms that use variables set by subterms of oneOf terms must be marked dependent themselves`, () => {});

  test("not-filters cannot set variables, because they don't match anything to populate the variable with", () => {
    using world = new World();

    const eats = world.entity("eats");
    const produces = world.entity("produces");

    const apples = world.entity("apples");
    const pears = world.entity("pears");

    world.entity("alice").add([eats, apples]);
    world.entity("bob").add([eats, pears]).add([produces, apples]);
    world.entity("cleo").add([eats, apples]).add([produces, apples]);

    // not-terms work fine with variables in queries like this, where the value of the
    // variables is set by another term before it
    {
      const query = world.query(
        field([eats, "$food"]),
        not([produces, "$food"]),
      );

      const matches = [] as string[];

      query.each((eatsPair) => {
        matches.push(
          `${eatsPair.getSource().getName()} eats, but does not produce ${eatsPair.getPair()?.second().getName()}`,
        );
      });

      expect(matches).toIncludeSameMembers([
        "alice eats, but does not produce apples",
        "bob eats, but does not produce pears",
      ]);
    }

    // not-terms do NOT work if they need to populate a variable, because they don't
    // really match anything, they just filter matches
    {
      expect(() => world.query(not([produces, "$food"]))).toThrow(
        "Not-filter cannot set (non-source) variables",
      );
    }
  });

  test("variables can be used on the component-level as well", () => {
    using world = new World();

    const someTrait = world.tag("someTrait");

    // matches all entities that have a component which has the someTrait-tag
    const query = world.query(
      field(variable("component")),
      filter(someTrait).source(variable("component")),
    );

    const comp1 = world.component("c1", z.number()).add(someTrait);
    const comp2 = world.component("c2", z.string()).add(someTrait);

    world.entity().set(comp1, 1);
    world.entity().set(comp1, 3).set(comp2, "hello");

    const matches = [] as string[];

    query.each((val) => {
      matches.push(JSON.stringify(val.get()));
    });

    expect(matches).toIncludeSameMembers(["1", "3", '"hello"']);
  });

  test("We can use equality operators to constrain the values that variables can take", () => {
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
        not(equals("$b", "crabapples")),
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
        not(nameSubstring("$b", "crab")),
      );

      const matches = [] as string[];

      query.eachWithEntity((e) => {
        matches.push(e.getName()!);
      });

      expect(matches).toIncludeSameMembers(["Alice"]);
    }

    // We can use the equals-operator with two variables as well
    {
      const query = world.query(
        [likes, "$a"],
        [eats, "$b"],
        equals("$a", "$b"),
      );

      const matches = [] as string[];

      query.eachWithEntity((e) => {
        matches.push(e.getName()!);
      });

      expect(matches).toIncludeSameMembers(["Alice", "Bob"]);
    }
  });

  test("We can specifically query for cyclic variables", () => {
    // https://github.com/SanderMertens/flecs/blob/master/examples/cpp/queries/cyclic_variables/src/main.cpp

    using world = new World();

    const bob = world.entity("Bob");
    const alice = world.entity("Alice");
    const john = world.entity("John");
    const jane = world.entity("Jane");

    const likes = world.tag("likes");

    bob.add([likes, alice]);
    alice.add([likes, bob]);
    john.add([likes, jane]);
    jane.add([likes, john]);
    bob.add([likes, jane]); // inserting a bit of drama

    // this query checks only for entities with cyclic likes-relationship, so both must like each other
    // because none of the terms use the default "$this" source, it will not be possible to use
    // eachWithEntity or getIteratorWithEntity.
    const query = world.query(
      field([likes, "$Y"]).source("$X"),
      field([likes, "$X"]).source("$Y"),
    );

    // one way to access the contents of this query
    {
      const matches = [] as string[];

      // we use each like normal, and then access the component that the match hits on to get the partners
      query.each((first, second) => {
        matches.push(
          `${first.getPair()!.second().getName()} likes ${second.getPair()!.second().getName()}`,
        );
      });

      expect(matches).toIncludeSameMembers([
        "Bob likes Alice",
        "Alice likes Bob",
        "John likes Jane",
        "Jane likes John",
      ]);
    }

    // another way
    {
      const matches = [] as string[];

      // iterator with access to the final values of the variables for the match.
      // note no $ on the variable-names here. Thats just to indicate a variable, not part of the name
      query.getIteratorWithVariables().forEach(({ variables }) => {
        matches.push(
          `${variables.get("X")?.getName()} likes ${variables.get("Y")?.getName()}`,
        );
      });

      expect(matches).toIncludeSameMembers([
        "Bob likes Alice",
        "Alice likes Bob",
        "John likes Jane",
        "Jane likes John",
      ]);
    }
  });
});
