// import { expect, test } from "vitest";

// import { World } from "#/testWorld";

// test("We can match reflexive relationships", () => {
//   using world = new World();

//   const myIsA = world.tag("myIsA").add(world.core.Reflexive);

//   const tree = world.entity("tree");
//   world.entity("oak").add([myIsA, tree]);

//   const matches = [] as string[];

//   world.query([myIsA, tree]).eachWithEntity((e) => {
//     matches.push(e.getName());
//   });

//   // without the reflexive property, tree would not be matched
//   expect(matches).toIncludeSameMembers(["tree", "oak"]);
// });
