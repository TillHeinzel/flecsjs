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
    ...asCoreEntities(["IsA", "Disabled"], this.backend),
    ...asCoreEntities(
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
    ),
    ...asCoreEntities(
      ["OnDelete", "OnDeleteTarget", "Remove", "Delete", "Panic"],
      this.backend,
    ),
    ...asCoreEntities(
      ["OnInstantiate", "Override", "Inherit", "DontInherit"],
      this.backend,
    ),
    ...asCoreEntities(["ChildOf", "OrderedChildren"], this.backend),
    Parent: new Component(
      coreId("Parent", this.backend),
      this.backend,
      z.instanceof(Entity),
    ),
  };

  builtin = {
    ...asBuiltinEntities(["DontSerializeComponentValues"], this.backend),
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
    const fallback = schema.safeParse(undefined);
    const defaultJson = fallback.success
      ? (JSON.stringify(fallback.data) ?? "")
      : "";
    return new Component(
      this.backend.component(name, defaultJson),
      this.backend,
      schema,
    );
  }

  entity(path?: string): Entity {
    return new Entity(this.backend.entity(path ?? ""), this.backend);
  }

  tag(name?: string): Entity {
    return new Entity(this.backend.tag(name ?? ""), this.backend);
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

    if (!name) throw new Error("Module name must not be empty");
    const previousScope = this.backend.enterModule(name);
    try {
      const result = m.register(this as unknown as World<FlecsModule>);
      this.modules.set(name, result);
      return result;
    } finally {
      this.backend.leaveModule(previousScope);
    }
  }

  toJson(): string {
    const json = this.backend.toJson();
    if (!json) throw new Error("Unable to serialize world");
    return json;
  }

  fromJson(json: string) {
    if (!this.backend.fromJson(json)) {
      throw new Error("Unable to deserialize world");
    }
  }

  query<Ts extends QueryTermAble[]>(...terms: Ts): QueryType<MapToTerms<Ts>> {
    return makeQuery(this.backend, "default", mapToTerms(terms));
  }

  uncachedQuery<Ts extends QueryTermAble[]>(
    ...terms: Ts
  ): QueryType<MapToTerms<Ts>> {
    return makeQuery(this.backend, "none", mapToTerms(terms));
  }

  cachedQuery<Ts extends QueryTermAble[]>(
    ...terms: Ts
  ): QueryType<MapToTerms<Ts>> {
    return makeQuery(this.backend, "auto", mapToTerms(terms));
  }

  forceCachedQuery<Ts extends QueryTermAble[]>(
    ...terms: Ts
  ): QueryType<MapToTerms<Ts>> {
    return makeQuery(this.backend, "all", mapToTerms(terms));
  }

  getStage(stageId: number): Stage {
    throw new Error("not implemented");
  }
}

type Stage = {
  merge(): void;
};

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

function asBuiltinEntities<T extends string>(
  names: T[],
  backend: BackendWorld,
): Record<T, Entity> {
  return names.reduce((result, name) => {
    const id = backend.lookup(`.wrapper.builtin.${name}`);
    if (!id) throw new Error(`Unable to resolve wrapper entity: ${name}`);
    return { ...result, [name]: new Entity(id, backend) };
  }, {}) as Record<T, Entity>;
}

function coreId(name: string, backend: BackendWorld): string {
  const id = backend.lookup(`.flecs.core.${name}`);
  if (!id) throw new Error(`Unable to resolve Flecs core entity: ${name}`);
  return id;
}

function asCoreEntities<T extends string>(
  names: T[],
  backend: BackendWorld,
): Record<T, Entity> {
  return names.reduce((result, name) => {
    return { ...result, [name]: new Entity(coreId(name, backend), backend) };
  }, {}) as Record<T, Entity>;
}
