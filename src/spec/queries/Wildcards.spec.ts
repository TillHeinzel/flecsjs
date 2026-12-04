import { describe, expect, test } from "vitest";

import { field } from "#/.";
import { World } from "#/testWorld";
import { z } from "zod";

describe("Queries with wildcards", () => {
  test(`Querying for wildcard-pairs works similarly to querying without wildcard: if we know that there is data and what 
    type the data is, the term is treated like a field, otherwise it's treated as a 
    filter unless otherwise specified by user.`, () => {
    using world = new World();

    const collects = world.component("collects", z.number());
    const putsIn = world.tag();

    const query = world.query(
      world.pair(collects, world.wildcard), // (component, *) -> has type of component -> field
      field(world.pair(putsIn, world.wildcard)), // (tag, *) manually set to field, but data type unpredictable, so handled in user code
    );

    const apples = world.entity();
    const pears = world.entity();

    const basket = world.component("basket", z.object({ val: z.number() }));
    const bucket = world.component("bucket", z.number());

    const alice = world
      .entity()
      .set([collects, apples], 5)
      .set([putsIn, basket], { val: 0 });

    const bob = world
      .entity()
      .set([collects, apples], 6)
      .set([collects, pears], 14)
      .set([putsIn, basket], { val: 0 })
      .set([putsIn, bucket], 0);

    const mouth = world.entity();
    // const clive =
    world.entity().set([collects, apples], 7).add([putsIn, mouth]);

    let lost = 0;

    query.each((collects, container) => {
      // the accessors have a type predicate to check and constrain them
      if (container.isSameAs(world.pair(putsIn, basket))) {
        container.set({ val: container.get().val + collects.get() });
      } else if (container.isSameAs(world.pair(putsIn, bucket))) {
        container.set(container.get() + collects.get());
      } else {
        lost += collects.get();
      }
    });

    expect(alice.get([putsIn, basket])!.val).toEqual(5);
    // the one query matches bob for both (collect, apples) and (collects, pears).
    expect(bob.get([putsIn, bucket])).toEqual(6 + 14);
    // this is a potential danger of multiple wildcard, as all possible combinations
    // are matched, so both the basket and the bucket get filled (the same amount),
    // which would probably be a bug
    expect(bob.get([putsIn, basket])?.val).toEqual(6 + 14);

    // clive gets matched, but his apples just get eaten :(
    expect(lost).toBe(7);
  });

  test(`Target-queries (*, target) are always treated as filters, because we cannot know 
        the type beforehand (even if target is a component), and otherwise work the same as everything else`, () => {
    using world = new World();

    const apples = world.entity();

    const query = world.query(field(world.pair(world.wildcard, apples)));

    const likes = world.tag();
    world.entity("jack").add([likes, apples]);

    const grows = world.tag();
    world.entity("tree").add([grows, apples]);

    const poops = world.component("poops", z.number());
    world.entity("horse").set([poops, apples], 5000);

    let matches = 0;
    let poopies = 0;
    query.each((smthgWithApples) => {
      matches += 1;
      if (smthgWithApples.getPair()?.hasData()) {
        poopies += 1;
      }
    });

    expect(matches).toBe(3);
    expect(poopies).toBe(1);
  });

  test(`Plain wildcard queries are treated as fields by default, because they barely
         constrain anything, but there are probably not a lot of actual use-cases for these
         kinds of query. You can do it though. Things get weird`, () => {
    // const world = new World();
    // const collect = world.component(z.array(z.string())).setName("collect");
    // const query = world.query2(
    //   collect,
    //   world.wildcard, // field matching any , but with an unknown type
    //   world.pair(world.wildcard, world.wildcard), // also field, with unknown type
    // );
    // const isThirsty = world.tag("isThirsty");
    // const eats = world.entity("eats");
    // const apples = world.entity("apples");
    // const pears = world.entity("pears");
    // const alice = world
    //   .entity()
    //   .set(collect, [])
    //   .add(isThirsty)
    //   .add([eats, apples])
    //   .add([eats, pears]);
    // // even though collect is matched in the first term, it is also matched by the wildcard
    // // in the second term.
    // query.each((collect, someMatch, somePair) => {
    //   collect.set([
    //     ...collect.get(),
    //     `${someMatch.getComponent()?.getName()}|(${somePair.getPair()?.first().getName()},${somePair.getPair()?.second().getName()})`,
    //   ]);
    // });
    // expect(alice.get(collect)).toIncludeSameMembers([
    //   "collect|(eats,apples)",
    //   "collect|(eats,pears)",
    //   "isThirsty|(eats,apples)",
    //   "isThirsty|(eats,pears)",
    // ]);
  });
});
