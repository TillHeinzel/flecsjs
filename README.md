# flecsjs
js/ts wrapper for flecs

Entity, component, tag, and module paths use dots, such as `parent.child`.
Entity lookups are relative to the entity; world lookups accept full paths.

## World snapshots

Register components and tags before calling `fromJson`. Module contents and
component and tag definitions are not saved. To omit a component's values,
including data-bearing pairs, add `world.builtin.DontSerializeComponentValues`
to the component before calling `toJson`.
