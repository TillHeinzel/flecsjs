import { BackendWorld } from "#/Backend/NativeWorldWrapper";
import { z } from "zod";
import {
  AnyComponent,
  AnyIdWithExternals,
  AnyIndexWithExternals,
  AnyTypedIdWithExternals,
  Id,
} from "./types";

class EntityBase {
  constructor(
    private path: string,
    private backend: BackendWorld,
  ) {}

  getId(): number {
    throw Error("not implemented");
  }

  set<T>(id: AnyTypedIdWithExternals<T>, newVal: T): this;
  // set(id: AnyUntypedIdWithExternals, newVal: unknown): this;
  set(id: AnyIdWithExternals, newVal: unknown): this {
    return this;
  }

  get<T>(id: AnyTypedIdWithExternals<T>): T | undefined;
  get(id: AnyIdWithExternals): unknown;
  get<T>(id: AnyIdWithExternals) {
    return undefined;
  }

  add(t: AnyIdWithExternals): this {
    return this;
  }

  has(e: AnyIndexWithExternals): boolean {
    return false;
  }

  type(): string[] {
    return [];
  }

  remove(e: AnyIndexWithExternals): this {
    return this;
  }

  clear() {}

  getName(): string {
    throw new Error("not implemented");
  }

  setName(name: string): this {
    throw new Error("not implemented");
  }

  isAlive(): boolean {
    return false;
  }

  destruct() {}

  disable() {}
  enable() {}

  disableComponent(e: Entity | AnyComponent): this {
    throw new Error("not implemented");
  }

  enableComponent(e: Entity | AnyComponent): this {
    throw new Error("not implemented");
  }

  childOf(parent: Entity | AnyComponent): this {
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

  isSameAs(other: AnyIdWithExternals): boolean {
    throw new Error("not implemented");
  }

  getTarget(relationship: AnyIdWithExternals): Entity | undefined {
    throw new Error("not implemented");
  }

  getTargets(relationship: AnyIdWithExternals): Entity[] {
    throw new Error("not implemented");
  }

  each(f: (id: Id) => void): void {
    throw new Error("not implemented");
  }

  isPair(): boolean {
    return false;
  }

  hasData(): boolean {
    throw new Error("not implemented");
  }

  asComponent<Schema extends z.ZodType>(
    schema: Schema,
  ): Component<z.infer<Schema>> {
    throw new Error("not implemented");
  }
}

export class Entity extends EntityBase {
  entityBrand_: undefined = undefined;
}

// oxlint-disable-next-line no-unused-vars
export class Component<T> extends EntityBase {
  componentBrand_: undefined = undefined;

  private schema: z.ZodType;

  constructor(name: string, backend: BackendWorld, schema: z.ZodType) {
    super(name, backend);
    this.schema = schema;
  }
}

export type Tag = Entity;

export function isEntity(x: unknown): x is Component<unknown> {
  return x instanceof Entity;
}

export function isComponent(x: unknown): x is Component<unknown> {
  return x instanceof Component;
}
