import { BackendWorld } from "#/Backend/NativeWorldWrapper";
import { z } from "zod";
import { AnyId, Id } from "./types";

export class Wildcard {
  wildcardBrand_: undefined = undefined;
}

export const wildcard = new Wildcard();

export class Entity {
  entityBrand_: undefined = undefined;

  constructor(
    private path: string,
    private backend: BackendWorld,
  ) {}

  getId(): number {
    throw Error("not implemented");
  }

  set<T>(c: Component<T>, val: T): Entity;
  set<T>(c: [Component<T>, Entity], val: T): Entity;
  set<T>(c: [Entity, Component<T>], val: T): Entity;
  set(c: Entity | [Entity, Entity], val: unknown) {
    return this;
  }

  get<T>(c: Component<T>): T | undefined;
  get<T>(c: [Component<T>, Entity]): T | undefined;
  get<T>(c: [Entity, Component<T>]): T | undefined;
  get(c: Entity | [Entity, Entity]) {
    return undefined;
  }

  add(t: Entity | [Entity, Entity]) {
    return this;
  }

  has(
    e:
      | Entity
      | Wildcard
      | [Entity, Entity]
      | [Entity, Wildcard]
      | [Wildcard, Entity]
      | [Wildcard, Wildcard],
  ): boolean {
    return false;
  }

  type(): string[] {
    return [];
  }

  remove(
    e:
      | Entity
      | Wildcard
      | [Entity, Entity]
      | [Entity, Wildcard]
      | [Wildcard, Entity]
      | [Wildcard, Wildcard],
  ): Entity {
    return this;
  }

  clear() {}

  getName(): string {
    throw new Error("not implemented");
  }

  setName(name: string): void {
    throw new Error("not implemented");
  }

  isAlive(): boolean {
    return false;
  }

  destruct() {}

  disable() {}
  enable() {}

  disableComponent(e: Entity): Entity {
    throw new Error("not implemented");
  }
  enableComponent(e: Entity) {
    throw new Error("not implemented");
  }

  childOf(parent: Entity): Entity {
    throw new Error("not implemented");
  }

  getParent(): Entity {
    throw new Error("not implemented");
  }
  getChildren(): Entity[] {
    throw new Error("not implemented");
  }

  getPath(): string {
    throw new Error("not implemented");
  }

  lookup(subPath: string): Entity | undefined {
    throw new Error("not implemented");
  }

  isSameAs(other: AnyId): boolean {
    throw new Error("not implemented");
  }

  getTarget(relationship: Entity): Entity | undefined {
    throw new Error("not implemented");
  }

  getTargets(relationship: Entity): Entity[] {
    throw new Error("not implemented");
  }

  each(f: (id: Id) => void): void {
    throw new Error("not implemented");
  }

  isPair(): boolean {
    return false;
  }
}

// oxlint-disable-next-line no-unused-vars
export class Component<T> extends Entity {
  componentBrand_: undefined = undefined;

  constructor(
    name: string,
    backend: BackendWorld,
    private schema: z.ZodType,
  ) {
    super(name, backend);
  }
}

export type Tag = Entity;
