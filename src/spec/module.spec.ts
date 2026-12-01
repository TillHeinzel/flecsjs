import { expect, test } from "vitest";
import { z } from "zod";

import { World } from "#/testWorld";

test("childof hierarchy", () => {
  using world = new World();

  const movementModule = {
    name: "movementModule",
    register(world: World) {
      // convenience to register a bunch of components with the same name as the variable name inside comps
      const comps = world.registerComponents({
        position: z.number(),
        velocity: z.number(),
        acceleration: z.number(),
      });

      // we can do whatever in here
      const description = world.component("description", z.string());

      const { position, velocity, acceleration } = comps;

      comps.position.set(description, "position");

      // // including adding systems:
      // world.system(position, velocity, acceleration).each((p, v, a) => {
      //   v.set(v.get() + a.get());
      //   p.set(p.get() + v.get());
      // });

      // typically return the components for easy access
      return comps;
    },
  };

  // importing returns the values returned from register, so generally the components for later use.
  const movement = world.importModule(movementModule);

  // The return value is just what was returned from the register function
  expect(movement.position.getPath()).toEqual("movementModule.position");

  const e = world.entity("e");

  e.set(movement.position, 0);
  e.set(movement.velocity, 0);
  e.set(movement.acceleration, 1);

  // importing the same module again does not actuall import again, it just returns the (cached) value of the previous import
  const movementAgain = world.importModule(movementModule);
  expect(movement).toBe(movementAgain);
});
