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

test("module scopes are isolated and restored after nested imports or errors", () => {
  using world = new World();
  const inner = {
    name: "inner",
    register: (world: World) => world.component("value", z.number()),
  };
  const outer = {
    name: "outer",
    register(world: World) {
      const before = world.component("value", z.number());
      const nested = world.importModule(inner);
      const after = world.component("after", z.number());
      return { before, nested, after };
    },
  };

  const result = world.importModule(outer);
  expect(result.before.getPath()).toBe("outer.value");
  expect(result.nested.getPath()).toBe("inner.value");
  expect(result.after.getPath()).toBe("outer.after");
  expect(world.component("value", z.number()).getPath()).toBe("value");
  expect(world.importModule(inner)).toBe(result.nested);
  const scoped = world.importModule({
    name: "game.physics",
    register: (world: World) => world.component("speed", z.number()),
  });
  expect(scoped.getPath()).toBe("game.physics.speed");

  expect(() =>
    world.importModule({
      name: "broken",
      register(world: World) {
        world.component("retry", z.number());
        throw new Error("registration failed");
      },
    }),
  ).toThrow("registration failed");
  expect(world.component("afterError", z.number()).getPath()).toBe("afterError");
  expect(
    world.importModule({
      name: "broken",
      register: (world: World) => world.component("retry", z.number()),
    }).getPath(),
  ).toBe("broken.retry");
});
