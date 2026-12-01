import { describe, expect, test } from "vitest";

import { World } from "#/testWorld";

describe("Access modifiers", () => {
  test(`We can explicitly set the access modifiers for field-terms, which modifies which accessors the wrapper can have on iteration`, () => {
    using world = new World();

    const position = world.component<number>("position");
    const velocity = world.component<number>("velocity");
    const acceleration = world.component<number>("acceleration");
    const cached = world.tag();

    //
    // "ReadWrite"  | Fiecs.readWrite()      | field(...).readWrite()    | get and set
    // "ReadOnly"   | Fiecs.readOnly()       | field(...).readOnly()     | get
    // "WriteOnly"  | Fiecs.writeOnly()      | field(...).writeOnly()    | set
    // "NoAccess"   | Fiecs.noAccess()       | field(...).noAccess()     | neither
    // "FilterOnly" | Fiecs.filter()       | field(...).filterOnly()   | not part of the interface
    // "Default"    | Fiecs.defaultAccess()  |field(...).defaultAccess() |
    //
    // default is normally ReadWrite, but sometimes its ReadOnly,
    // when the source of the field is not the matched entity itself,
    // to encourage keeping changes "local" to the currently matched entity.

    world
      .entity()
      .set(position, 0)
      .set(velocity, 3)
      .set(acceleration, 2)
      .set([cached, velocity], 0);

    let hasCorrectAccessors = false;

    world
      .query(
        field(position).access("ReadWrite"),
        noAccess(velocity), // short for Fiecs.field(velocity).access("in")
        field(acceleration).readOnly(), //
        writeOnly(world.pair(cached, velocity)),
      )
      .eachWithEntity((e, p, v, a, cache) => {
        // NoAccess can still access the underlying component,
        // but we'll have to fiddle to get the type
        const vComp = v.getComponent()!.asComponent<number>()!;

        const velocity = e.get(vComp)!;

        // p has get and set
        p.set(p.get() + velocity);

        // the velocity cache has set
        cache.set(velocity);

        // acceleration has get
        e.set(vComp, velocity + a.get());

        const rp = p.hasGet() && p.hasSet();
        const rv = !v.hasGet() && !v.hasSet();
        const ra = a.hasGet() && !a.hasSet();
        const rh = !cache.hasGet() && cache.hasSet();

        hasCorrectAccessors = rp && rv && ra && rh;
      });

    expect(hasCorrectAccessors).toBe(true);
  });
});
