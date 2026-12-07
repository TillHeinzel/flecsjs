import { z } from "zod";
import {
  BackendWorld,
  FlecsModule,
  NativeWorldWrapper,
} from "../Backend/NativeWorldWrapper";

import { Component, Entity, wildcard } from "./BasicTypes";
import { Pair } from "./BasicTypes/Pair";
import { AnySingleIndex } from "./BasicTypes/types";
import { makeQuery, QueryType } from "./Query";
import { mapToTerms, MapToTerms, QueryTermAble } from "./QueryTerms";

export class World<
  M extends FlecsModule = FlecsModule,
> extends NativeWorldWrapper<M> {
  constructor(mainModule: M) {
    super(mainModule);
  }

  core = {
    ...asEntities(["IsA", "Disabled"], this.backend, "flecs.core."),
    ...asEntities(
      [
        "Acyclic",
        "CanToggle",
        "DontFragment",
        "Exclusive",
        "Final",
        "Inheritable",
        "OneOf",
        "PairIsTag",
        "Relationship",
        "Reflexive",
        "Singleton",
        "Sparse",
        "Symmetric",
        "Target",
        "Trait",
        "Transitive",
        "Traversable",
        "With",
      ],
      this.backend,
      "flecs.core.",
    ),
    ...asEntities(
      ["OnDelete", "OnDeleteTarget", "Remove", "Delete", "Panic"],
      this.backend,
      "flecs.core.",
    ),
    ...asEntities(
      ["OnInstantiate", "Override", "Inherit", "DontInherit"],
      this.backend,
      "flecs.core.",
    ),
    ...asEntities(["ChildOf", "OrderedChildren"], this.backend, "flecs.core."),
    Parent: new Component(
      "flecs.core.Parent",
      this.backend,
      z.instanceof(Entity),
    ),
  };

  builtin = {
    ...asEntities(
      ["DontSerializeComponentValues"],
      this.backend,
      "wrapper.builtin.",
    ),
  };

  wildcard = wildcard;

  progress(deltaTimeMs: number) {
    return this.backend.progress(deltaTimeMs);
  }

  explorerRequest(method: string, request: string, body: string = "") {
    return this.backend.explorerRequest(method, request, body);
  }

  component<Schema extends z.ZodType>(
    name: string,
    schema: Schema,
  ): Component<z.infer<Schema>> {
    return new Component(this.backend.component(name), this.backend, schema);
  }

  entity(path?: string): Entity {
    return new Entity(this.backend.entity(path ?? ""), this.backend);
  }

  tag(name?: string): Entity {
    return new Entity(this.backend.entity(name ?? ""), this.backend);
  }

  pair<First extends AnySingleIndex, Second extends AnySingleIndex>(
    first: First,
    second: Second,
  ): Pair<First, Second> {
    return new Pair(first, second);
  }

  lookupEntity(name: string): Entity | undefined {
    const id = this.backend.lookup(name);
    return id ? new Entity(id, this.backend) : undefined;
  }

  set<Schema extends z.ZodType>(c: Component<Schema>, val: z.infer<Schema>) {
    c.set(c, val as unknown as Schema);
    return c;
  }

  get<Schema extends z.ZodType>(
    c: Component<Schema>,
  ): z.infer<Schema> | undefined {
    return c.get(c) as z.infer<Schema> | undefined;
  }

  getChildren(): Entity[] {
    return JSON.parse(this.backend.children("")).map(
      (id: string) => new Entity(id, this.backend),
    );
  }

  registerComponents<T extends { [k: string]: z.ZodType }>(components: T) {
    return Object.fromEntries(
      Object.entries(components).map(([name, schema]) => [
        name,
        this.component(name, schema),
      ]),
    ) as MappedComponents<T>;
  }

  private modules = new Map<string, unknown>();

  importModule<T>(m: Module<T>): T {
    const name = m.name;

    if (this.modules.has(name)) return this.modules.get(name) as T;

    const t = m.register(this as unknown as World<FlecsModule>);
    this.modules.set(name, t);

    return t;
  }

  toJson(): string {
    return this.backend.toJson();
  }

  fromJson(json: string) {
    this.backend.fromJson(json);
  }

  query<Ts extends QueryTermAble[]>(...terms: Ts): QueryType<MapToTerms<Ts>> {
    return makeQuery(this.backend, "queryCacheDefault", mapToTerms(terms));
  }

  uncachedQuery<Ts extends QueryTermAble[]>(
    ...terms: Ts
  ): QueryType<MapToTerms<Ts>> {
    return makeQuery(this.backend, "queryCacheNone", mapToTerms(terms));
  }

  cachedQuery<Ts extends QueryTermAble[]>(
    ...terms: Ts
  ): QueryType<MapToTerms<Ts>> {
    return makeQuery(this.backend, "queryCacheAuto", mapToTerms(terms));
  }

  forceCachedQuery<Ts extends QueryTermAble[]>(
    ...terms: Ts
  ): QueryType<MapToTerms<Ts>> {
    return makeQuery(this.backend, "queryCacheAll", mapToTerms(terms));
  }

  getStage(stageId: number): Stage {
    throw new Error("not implemented");
  }
}

class Stage {
  merge() {
    throw new Error("not implemented");
  }
}

export type MappedComponents<T extends { [k: string]: z.ZodType }> = {
  [k in keyof T]: MappedComponent<T[k]>;
};

export type MappedComponent<T extends z.ZodType> = T extends z.ZodType
  ? Component<z.infer<T>>
  : never;

export type Module<T> = {
  name: string;
  register(world: World): T;
};

function asEntities<T extends string>(
  names: T[],
  backend: BackendWorld,
  prefix: string = "",
): Record<T, Entity> {
  return names.reduce((r, key) => {
    return { ...r, [key]: new Entity(prefix + key, backend) };
  }, {}) as Record<T, Entity>;
}
