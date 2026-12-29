import { BackendWorld } from "#/Backend/NativeWorldWrapper";
import { z } from "zod";
import { Pair } from "./Pair";
import {
  AnyComponent,
  AnyIdWithExternals,
  AnyIndexWithExternals,
  AnyTypedIdWithExternals,
  Id,
} from "./types";
import { Wildcard } from "./Wildcard";

class EntityBase {
  constructor(
    public entityId: string,
    public backend: BackendWorld,
  ) {}

  getId(): number {
    return Number(this.entityId.slice(1));
  }

  set<T>(id: AnyTypedIdWithExternals<T>, newVal: T): this;
  // set(id: AnyUntypedIdWithExternals, newVal: unknown): this;
  set(id: AnyIdWithExternals, newVal: unknown): this {
    const ref = idRef(id);
    if (!this.backend.idHasData(ref)) {
      const name = this.backend.name(ref) || ref;
      throw new Error(`"${name}" has no data to be set`);
    }
    const schema = schemaOf(id);
    if (schema) validateComponentData(schema, newVal);
    return this.writeValue(id, newVal);
  }

  private writeValue(id: AnyIdWithExternals, newVal: unknown): this {
    const value =
      newVal instanceof Entity
        ? JSON.stringify({ __entity: newVal.entityId })
        : JSON.stringify(newVal);
    if (value === undefined) {
      throw new Error("Component data is not JSON-serializable");
    }
    if (!this.backend.set(this.entityId, idRef(id), value)) {
      throw new Error("Unable to set component data");
    }
    return this;
  }

  get<T>(id: AnyTypedIdWithExternals<T>): T | undefined;
  get(id: AnyIdWithExternals): unknown;
  get<T>(id: AnyIdWithExternals) {
    if (!this.backend.has(this.entityId, idRef(id))) return undefined;
    const value = JSON.parse(this.backend.get(this.entityId, idRef(id)));
    const schema = schemaOf(id);
    return schema ? (schema.parse(value) as T) : (value as T);
  }

  add(t: AnyIdWithExternals): this {
    const schema = schemaOf(t);
    if (schema) {
      if (this.backend.owns(this.entityId, idRef(t))) return this;
      return this.writeValue(t, validateComponentData(schema, undefined));
    }
    this.backend.add(this.entityId, idRef(t));
    return this;
  }

  has(e: AnyIndexWithExternals): boolean {
    return this.backend.has(this.entityId, idRef(e));
  }

  type(): string[] {
    return JSON.parse(this.backend.type(this.entityId)).map((id: string) =>
      this.backend.name(id),
    );
  }

  remove(e: AnyIndexWithExternals): this {
    this.backend.remove(this.entityId, idRef(e));
    return this;
  }

  clear() {
    this.backend.clear(this.entityId);
    return this;
  }

  getName(): string {
    return this.backend.name(this.entityId);
  }

  setName(name: string): this {
    this.backend.setName(this.entityId, name);
    return this;
  }

  isAlive(): boolean {
    return this.backend.alive(this.entityId);
  }

  destruct() {
    this.backend.destruct(this.entityId);
  }

  disable() {
    this.backend.enable(this.entityId, false);
  }
  enable() {
    this.backend.enable(this.entityId, true);
  }

  disableComponent(e: Entity | AnyComponent): this {
    this.backend.enableId(this.entityId, idRef(e), false);
    return this;
  }

  enableComponent(e: Entity | AnyComponent): this {
    this.backend.enableId(this.entityId, idRef(e), true);
    return this;
  }

  childOf(parent: Entity | AnyComponent): this {
    return this.add([
      new Entity(".flecs.core.ChildOf", this.backend),
      parent,
    ] as AnyIdWithExternals);
  }

  getParent(): Entity {
    return new Entity(this.backend.parent(this.entityId), this.backend);
  }

  getChildren(): Entity[] {
    return JSON.parse(this.backend.children(this.entityId)).map(
      (id: string) => new Entity(id, this.backend),
    );
  }

  getPath(): string {
    return this.backend.path(this.entityId);
  }

  lookup(subPath: string): Entity | undefined {
    const id = this.backend.lookup(`.${this.getPath()}.${subPath}`);
    return id ? new Entity(id, this.backend) : undefined;
  }

  isSameAs(other: AnyIdWithExternals): boolean {
    return this.backend.same(this.entityId, idRef(other));
  }

  getTarget(relationship: AnyIdWithExternals): Entity | undefined {
    return this.getTargets(relationship)[0];
  }

  getTargets(relationship: AnyIdWithExternals): Entity[] {
    return JSON.parse(
      this.backend.targets(this.entityId, idRef(relationship)),
    ).map((id: string) => new Entity(id, this.backend));
  }

  each(f: (id: Id) => void): void {
    JSON.parse(this.backend.type(this.entityId)).forEach((id: string) =>
      f(new Entity(id, this.backend)),
    );
  }

  isPair(): boolean {
    return false;
  }

  hasData(): boolean {
    return false;
  }

  isA(prototype: Entity | AnyComponent): this {
    return this.add([
      new Entity(".flecs.core.IsA", this.backend),
      prototype,
    ] as AnyIdWithExternals);
  }

  asComponent<Schema extends z.ZodType>(
    schema: Schema,
  ): Component<z.infer<Schema>> {
    return new Component(this.entityId, this.backend, schema);
  }

  asPair(): undefined {
    return undefined;
  }
}

export class Entity extends EntityBase {
  entityBrand_: undefined = undefined;

  asEntity(): Entity {
    return this;
  }
}

// oxlint-disable-next-line no-unused-vars
export class Component<T> extends EntityBase {
  componentBrand_: undefined = undefined;

  public schema: z.ZodType;

  constructor(entityId: string, backend: BackendWorld, schema: z.ZodType) {
    super(entityId, backend);
    this.schema = schema;
  }

  asEntity(): Entity {
    return new Entity(this.entityId, this.backend);
  }

  hasData(): boolean {
    return true;
  }
}

export type Tag = Entity;

export function isEntity(x: unknown): x is Component<unknown> {
  return x instanceof Entity;
}

export function isComponent(x: unknown): x is Component<unknown> {
  return x instanceof Component;
}

function schemaOf(value: AnyIdWithExternals): z.ZodType | undefined {
  if (value instanceof Component) return value.schema;
  const parts =
    value instanceof Pair
      ? [value.first(), value.second()]
      : Array.isArray(value)
        ? value
        : undefined;
  if (parts) {
    const component =
      parts[0] instanceof Component
        ? parts[0]
        : parts[1] instanceof Component
          ? parts[1]
          : undefined;
    if (component?.backend.pairHasData(idRef(value))) return component.schema;
  }
  return undefined;
}

function validateComponentData(schema: z.ZodType, value: unknown): unknown {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new Error("Invalid component data", { cause: result.error });
  }
  return result.data;
}

function idRef(value: AnyIdWithExternals | AnyIndexWithExternals): string {
  if (typeof value === "string") return value;
  if (value instanceof Wildcard) return "*";
  if (value instanceof Pair)
    return `${idRef(value.first())}|${idRef(value.second())}`;
  if (Array.isArray(value)) return `${idRef(value[0])}|${idRef(value[1])}`;
  return value.entityId;
}
