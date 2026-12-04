// import { expect, test } from "vitest";
// import { z } from "zod";

// import { World } from "#/testWorld";

// test("childof hierarchy", () => {
//   using world = new World();

//   const { position, velocity, acceleration } = world.registerComponents({
//     position: z.number(),
//     velocity: z.number(),
//     acceleration: z.number(),
//   });

//   // we can add systems, which are queries that are run by the world-scheduler.
//   // Systems are entities with a query and an iteration-function attached.
//   const movesystem = world
//     .system("MoveSystem", position, velocity)
//     // iteration functions work just like for queries
//     .each((p, v) => {
//       p.set(p.get() + v.get());
//     });

//   // because systems are entities, we can add tags or even components.
//   movesystem.add(world.tag("DisableSometimes"));
//   expect(movesystem.has(world.tag("DisableSometimes"))).toBe(true);

//   const bob = world.entity("bob").set(position, 0).set(velocity, 4);

//   // to run all systems in the pipeline, call world.progress(deltaTime)
//   world.progress(0);

//   expect(bob.get(position)).toEqual(4);

//   // Systems are per default called in the order they are added, so the accelerationSystem is run after the moveSystem here
//   world.system("AccelerationSystem", velocity, acceleration).each((v, a) => {
//     v.set(v.get() + a.get());
//   });

//   const alice = world
//     .entity("alice")
//     .set(position, 0)
//     .set(velocity, 0)
//     .set(acceleration, 2);

//   world.progress(0);

//   expect(alice.get(position)).toEqual(0);
//   expect(alice.get(velocity)).toEqual(2);
// });
