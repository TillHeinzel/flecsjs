import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";
import { z } from "zod";

describe("Serializing", () => {
  test("We can serialize a world to json, and deserialize it to recreate a world (for save/load)", () => {
    const myModule = {
      name: "myModule",
      register(world: World) {
        // Component and Tags created with world.tag themselves are never serialized, because it is expected that they are set up by the application at runtime.
        const comps = world.registerComponents({
          power: z.number(),
          description: z.string(),
          position: z.object({ x: z.number(), y: z.number() }),
          speed: z.number(),
          calculationCache: z.string(),
        });

        const isPretty = world.tag("isPretty");

        // pairs also work
        const x = world.tag("x");
        const y = world.tag("y");

        // we can register components to not be serializable. This is useful for components that are calculated in systems at runtime
        comps.calculationCache.add(world.builtin.DontSerializeComponentValues);

        return {
          ...comps,
          isPretty,
          x,
          y,
        };
      },
    };

    // assume we did this at some point, created entitites etc and just stored the json
    const json = (() => {
      using world = new World();
      const {
        power,
        description,
        position,
        isPretty,
        calculationCache,
        speed,
        x,
        y,
      } = world.importModule(myModule);

      // Entity names will be saved as well
      world
        .entity("prettyQuick")
        .set(description, "I'm fast and I'm pretty!")
        .add(isPretty)
        .set(power, 9000)
        .set(position, { x: 1, y: 0 })
        .set([speed, x], 6)
        .set([speed, y], 7);

      world
        .entity("withNonSavedCache")
        .set(power, 1)
        .set(calculationCache, "wysiwyg");

      // empty entities will be saved.
      world.entity("DontOpenAllDeadInside");

      // entities that are used in relationships do not need names to be serializable, as long as they are also serialized. The
      const relationship = world.entity("relationship");
      const target = world.entity("target");
      world.entity("withRelationship").add([relationship, target]);

      return world.toJson();
    })();

    using world = new World();

    // normally, all this setup would happen in the startup of your app
    const {
      power,
      description,
      position,
      isPretty,
      calculationCache,
      speed,
      x,
      y,
    } = world.importModule(myModule);

    world.fromJson(json);

    expect(world.entity("prettyQuick").get(power)).toEqual(9000);
    expect(world.entity("prettyQuick").get(position)).toEqual({ x: 1, y: 0 });
    expect(world.entity("prettyQuick").get([speed, x])).toEqual(6);
    expect(world.entity("prettyQuick").get([speed, y])).toEqual(7);
    expect(world.entity("prettyQuick").get(description)).toEqual(
      "I'm fast and I'm pretty!",
    );
    expect(world.entity("prettyQuick").has(isPretty)).toBe(true);

    expect(world.lookupEntity("withNonSavedCache")).toBeDefined();
    expect(world.lookupEntity("withNonSavedCache")!.has(calculationCache)).toBe(
      false,
    );

    expect(world.lookupEntity("DontOpenAllDeadInside")).toBeDefined();

    expect(world.lookupEntity("YouWontSeeMeAgain")).toBeUndefined();

    const relationship = world.entity("relationship");
    const target = world.entity("target");
    expect(world.entity("withRelationship").has([relationship, target])).toBe(
      true,
    );
  });

  test("component exclusions cover pairs without suppressing their entities", () => {
    const setup = (world: World) => {
      const saved = world.component("saved", z.number());
      const excluded = world.component("excluded", z.number());
      const target = world.tag("target");
      const relationship = world.tag("relationship");
      excluded.add(world.builtin.DontSerializeComponentValues);
      return { saved, excluded, target, relationship };
    };

    using source = new World();
    const ids = setup(source);
    source
      .entity("first")
      .set(ids.saved, 1)
      .set(ids.excluded, 2)
      .set([ids.excluded, ids.target], 3)
      .set([ids.relationship, ids.excluded], 4);
    source.entity("onlyExcluded").set(ids.excluded, 5);
    const json = source.toJson();
    const results: { name: string }[] = JSON.parse(json).results;
    expect(results.map((result) => result.name)).not.toContain("saved");
    expect(results.map((result) => result.name)).not.toContain("target");

    using restored = new World();
    restored.component("otherComponent", z.string());
    restored.tag("otherTag");
    const loaded = setup(restored);
    restored.fromJson(json);
    const first = restored.lookupEntity("first")!;
    expect(first.get(loaded.saved)).toBe(1);
    expect(first.has(loaded.excluded)).toBe(false);
    expect(first.has([loaded.excluded, loaded.target])).toBe(false);
    expect(first.has([loaded.relationship, loaded.excluded])).toBe(false);
    expect(restored.lookupEntity("onlyExcluded")).toBeDefined();
    expect(restored.lookupEntity("onlyExcluded")!.has(loaded.excluded)).toBe(
      false,
    );

    ids.excluded.remove(source.builtin.DontSerializeComponentValues);
    using included = new World();
    const includedIds = setup(included);
    included.fromJson(source.toJson());
    expect(included.lookupEntity("first")!.get(includedIds.excluded)).toBe(2);
    expect(
      included
        .lookupEntity("first")!
        .get([includedIds.excluded, includedIds.target]),
    ).toBe(3);
  });

  test("round-trips unnamed entities referenced by relationships", () => {
    using source = new World();
    const relation = source.tag("relation");
    const value = source.component("value", z.number());
    const target = source.entity().set(value, 42);
    source.entity("holder").add([relation, target]);
    source.entity("family.child").set(value, 13);

    using restored = new World();
    restored.tag("extra");
    const restoredRelation = restored.tag("relation");
    const restoredValue = restored.component("value", z.number());
    restored.fromJson(source.toJson());
    const restoredTarget = restored
      .lookupEntity("holder")!
      .getTarget(restoredRelation);
    expect(restoredTarget).toBeDefined();
    expect(restoredTarget!.get(restoredValue)).toBe(42);
    expect(restored.lookupEntity("family.child")!.get(restoredValue)).toBe(13);
  });

  test("invalid serialized worlds fail explicitly", () => {
    using world = new World();
    expect(() => world.fromJson("{")).toThrow("Unable to deserialize world");
  });
});
