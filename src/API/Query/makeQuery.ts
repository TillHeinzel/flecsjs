import * as Tup from "#/Utility/Tuples";
import type { BackendWorld } from "../../Backend/NativeWorldWrapper";
import { Entity, Pair } from "../BasicTypes";
import type { AnyIdObjectWithData } from "../BasicTypes/types";
import { serializeTerm } from "../QueryTerms/serialize";

import {
  AccessType,
  FieldAccessType,
  NoAccess,
  ReadOnly,
  ReadWrite,
  WriteOnly,
} from "./MatchAccessors";

export type QueryType<Ts extends AnyTerm[]> = QueryAccessType<
  Ts,
  FieldAccessors<Ts>
>;

type QueryAccessType<Ts extends AnyTerm[], params extends unknown[]> =
  IsAnySourceThisOrTraversal<Ts> extends true
    ? QueryWithEntityAccess<params>
    : Query<params>;

type IsAnySourceThisOrTraversal<Ts extends AnyTerm[]> = Ts extends [
  infer Head extends AnyTerm,
  ...infer Tail extends AnyTerm[],
]
  ? GetSourceType<Head> extends "this" | "traversal"
    ? "this" extends GetSourceType<Head>
      ? true
      : "traversal" extends GetSourceType<Head>
        ? true
        : IsAnySourceThisOrTraversal<Tail>
    : IsAnySourceThisOrTraversal<Tail>
  : false;

type GetSourceType<T extends AnyTerm> =
  T extends Field<unknown, AccessType, "other">
    ? "other"
    : T extends Field<unknown, AccessType, "this">
      ? "this"
      : T extends Field<unknown, AccessType, "mixed">
        ? "mixed"
        : T extends Field<unknown, AccessType, "traversal">
          ? "traversal"
          : T extends Filter<"mixed">
            ? "mixed"
            : T extends Filter<"other">
              ? "other"
              : T extends Filter<"this">
                ? "this"
                : never;

// eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-object-type
export type DatatypePlaceholder<T> = {};

export type SourceType = "this" | "other" | "mixed" | "traversal";

export type Field<T, A extends AccessType, S extends SourceType> = {
  _getField(): {
    datatypePlaceholder: DatatypePlaceholder<T>;
    _getAccessorType: () => A;
    _getSourceType: () => S;
    serialize: () => string;
  };
};

export type AnyField = Field<unknown, AccessType, SourceType>;

export function isField(x: unknown): x is AnyField {
  return (
    typeof x === "object" &&
    x !== null &&
    "_getField" in x &&
    typeof x._getField === "function"
  );
}

export type Filter<S extends SourceType> = {
  _getFilter(): {
    _getAccessorType: () => "FilterOnly";
    _getSourceType: () => S;
    serialize: () => string;
  };
};

export type AnyFilter = Filter<SourceType>;

export function isFilter(x: unknown): x is AnyFilter {
  return (
    typeof x === "object" &&
    x !== null &&
    "_getFilter" in x &&
    typeof x._getFilter === "function"
  );
}

export type AnyTerm =
  | Field<unknown, AccessType, SourceType>
  | Filter<SourceType>;

type FieldAccessors<Ts extends readonly AnyTerm[]> = Tup.ExcludeFromTuple<
  TermAccessors<Ts>,
  undefined
>;

type TermAccessors<Ts extends readonly AnyTerm[]> = {
  [Index in keyof Ts]: TermAccessor<Ts[Index]>;
};

export type TermAccessor<T extends AnyTerm> =
  T extends Field<infer Type, "ReadWrite", SourceType>
    ? ReadWrite<Type>
    : T extends Field<infer Type, "ReadOnly", SourceType>
      ? ReadOnly<Type>
      : T extends Field<infer Type, "WriteOnly", SourceType>
        ? WriteOnly<Type>
        : T extends Field<infer Type, "NoAccess", SourceType>
          ? NoAccess<Type>
          : never;

export type QueryBase<Ts extends unknown[], Extension> = {
  each(callback: (...ts: Ts) => void): void;

  run(callback: (tables: QueryIterator<Ts>) => void): void;

  setVariable(varName: string, value: Entity): QueryBase<Ts, Extension>;
} & Extension;

export type WithEntityAccess<Ts extends unknown[]> = {
  eachWithEntity(callback: (e: Entity, ...ts: Ts) => void): void;
};

export type Query<Ts extends unknown[]> = QueryBase<Ts, {}>;

export type QueryWithEntityAccess<Ts extends unknown[]> = QueryBase<Ts, {}> &
  WithEntityAccess<Ts>;

export type QueryIterator<Ts extends unknown[]> = IteratorObject<
  TableIterator<Ts>
>;

export type TableIterator<Ts extends unknown[]> = IteratorObject<
  QueryMatch<Ts>
>;

export type QueryMatch<Ts extends unknown[]> = {
  entity(): Entity;

  fields: Ts;

  getVariable(varName: string): Entity | undefined;
};

let nextQueryIdentifier = 0;

export type QueryCacheKind = "default" | "auto" | "all" | "none";

export function makeQuery<Ts extends AnyTerm[]>(
  backend: BackendWorld,
  cacheKind: QueryCacheKind,
  terms: Ts,
): QueryType<Ts> {
  const identifier = `query-${nextQueryIdentifier++}`;
  const serializedTerms = terms.map((term) => serializeTerm(term));
  // Flecs returns no results if a `not|` term follows a term with a toggleable
  // component, so those filters go first.
  const nativeOrder = [...serializedTerms.keys()].sort(
    (a, b) =>
      Number(isNotFrom(serializedTerms[b])) -
      Number(isNotFrom(serializedTerms[a])),
  );
  const expression = nativeOrder.map((i) => serializedTerms[i]).join(", ");
  // Flecs only supports cascade for cached queries.
  const effectiveCacheKind =
    cacheKind === "default" && /[(|]cascade\b/.test(expression)
      ? "auto"
      : cacheKind;
  if (
    !backend.queryCreate(
      identifier,
      expression,
      cacheKindToNative(effectiveCacheKind),
    )
  ) {
    throw new Error(`Unable to create query: ${expression}`);
  }

  const termIndices: number[] = [];
  let nextTermIndex = 0;
  for (const i of nativeOrder) {
    termIndices[i] = nextTermIndex;
    nextTermIndex += countNativeTerms(serializedTerms[i]);
  }

  const fields: { accessType: FieldAccessType; colId: number }[] = [];
  for (const [index, term] of terms.entries()) {
    if (isField(term)) {
      const accessType = term._getField()._getAccessorType();
      if (accessType !== "FilterOnly") {
        const termIndex = termIndices[index];
        const colId = backend.queryTermField(identifier, termIndex);
        if (colId < 0) {
          throw new Error(`Unable to resolve query field ${termIndex}`);
        }
        fields.push({ accessType, colId });
      }
    }
  }

  const buildAccessors = (
    backendIterator: number,
    rowIndex: number,
    assertCurrent: () => void,
  ) => {
    return fields.map(
      ({ accessType, colId }) =>
        new runtimeAccessor(
          accessType,
          colId,
          backend,
          backendIterator,
          rowIndex,
          assertCurrent,
        ),
    );
  };

  return new RuntimeQuery(backend, buildAccessors, identifier) as unknown as QueryType<Ts>;
}

function isNotFrom(serializedTerm: string): boolean {
  return /^(\[[^\]]+\]\s*)?not\|/.test(serializedTerm);
}

function countNativeTerms(expression: string): number {
  let count = 1;
  let parentheses = 0;
  let quoted = false;
  let escaped = false;
  for (let i = 0; i < expression.length; i++) {
    const character = expression[i];
    if (quoted) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') quoted = false;
    } else if (character === '"') quoted = true;
    else if (character === "(") parentheses++;
    else if (character === ")") parentheses--;
    else if (parentheses === 0) {
      if (character === "," || character === "{" || character === "}") count++;
      else if (character === "|" && expression[i + 1] === "|") {
        count++;
        i++;
      }
    }
  }
  return count;
}

function cacheKindToNative(cacheKind: QueryCacheKind): number {
  switch (cacheKind) {
    case "default":
      return 0;
    case "auto":
      return 1;
    case "all":
      return 2;
    case "none":
      return 3;
  }
}

class RuntimeQuery {
  constructor(
    private readonly backend: BackendWorld,
    private buildAccessors: (
      backendIterator: number,
      rowIndex: number,
      assertCurrent: () => void,
    ) => runtimeAccessor[],
    readonly identifier: string,
    private readonly variables: ReadonlyMap<string, Entity> = new Map(),
  ) {}

  each(callback: (...fields: unknown[]) => void): void {
    this.run((tables) => {
      for (const table of tables) {
        for (const match of table) callback(...match.fields);
      }
    });
  }

  eachWithEntity(
    callback: (entity: Entity, ...fields: unknown[]) => void,
  ): void {
    this.run((tables) => {
      for (const table of tables) {
        for (const match of table) callback(match.entity(), ...match.fields);
      }
    });
  }

  run(callback: (tables: QueryIterator<unknown[]>) => void): void {
    const pointer = this.backend.queryIter(this.identifier);
    if (!pointer) {
      throw new Error(`Unable to create iterator for query ${this.identifier}`);
    }
    const state = { pointer, generation: 0 };
    const iterator = runtimeQueryIterator(
      this.backend,
      this.buildAccessors,
      state,
    );
    try {
      for (const [name, value] of this.variables) {
        if (!this.backend.queryIterSetVar(pointer, name, value.entityId)) {
          throw new Error(`Unable to set query variable "${name}"`);
        }
      }
      callback(iterator);
    } finally {
      state.pointer = 0;
      if (!this.backend.queryIterFini(pointer)) {
        // oxlint-disable-next-line no-unsafe-finally
        throw new Error(
          `Unable to release iterator for query ${this.identifier}`,
        );
      }
    }
  }

  /** Returns a copy of this query with the variable set; `this` is unchanged. */
  setVariable(name: string, value: Entity): RuntimeQuery {
    return new RuntimeQuery(
      this.backend,
      this.buildAccessors,
      this.identifier,
      new Map(this.variables).set(name.replace(/^\$/, ""), value),
    );
  }
}

type QueryIteratorState = {
  pointer: number;
  generation: number;
};

function* runtimeQueryIterator(
  backend: BackendWorld,
  buildAccessors: (
    backendIterator: number,
    rowIndex: number,
    assertCurrent: () => void,
  ) => runtimeAccessor[],
  state: QueryIteratorState,
): QueryIterator<unknown[]> {
  while (true) {
    if (!state.pointer) throw new Error("Query iterator has been released");
    const generation = ++state.generation;
    const result = backend.queryIterNext(state.pointer);
    if (result < 0) throw new Error("Unable to advance query iterator");
    if (result === 0) return;
    yield runtimeTableIterator(backend, buildAccessors, state, generation);
  }
}

function* runtimeTableIterator(
  backend: BackendWorld,
  buildAccessors: (
    backendIterator: number,
    rowIndex: number,
    assertCurrent: () => void,
  ) => runtimeAccessor[],
  state: QueryIteratorState,
  generation: number,
): TableIterator<unknown[]> {
  const assertCurrent = () => {
    if (!state.pointer || state.generation !== generation) {
      throw new Error("Query table is no longer active");
    }
  };
  assertCurrent();

  const rowCount = backend.queryIterCount(state.pointer);
  if (rowCount < 0) throw new Error("Unable to read query iterator count");

  for (let rowIndex = 0; rowIndex < Math.max(rowCount, 1); ++rowIndex) {
    assertCurrent();
    yield new runtimeQueryMatch(
      backend,
      state.pointer,
      rowIndex,
      buildAccessors,
      assertCurrent,
    );
  }
  return;
}

class runtimeQueryMatch implements QueryMatch<runtimeAccessor[]> {
  constructor(
    private backend: BackendWorld,
    private backendIterator: number,
    private rowIndex: number,
    buildAccessors: (
      backendIterator: number,
      rowIndex: number,
      assertCurrent: () => void,
    ) => runtimeAccessor[],
    private assertCurrent: () => void,
  ) {
    this.fields = buildAccessors(backendIterator, rowIndex, assertCurrent);
  }

  fields: runtimeAccessor[];

  entity(): Entity {
    this.assertCurrent();
    const entityId = this.backend.queryIterGetEntityId(
      this.backendIterator,
      this.rowIndex,
    );

    if (!entityId) throw new Error("Unable to read query entity");
    return new Entity(entityId, this.backend);
  }

  getVariable(varName: string): Entity | undefined {
    this.assertCurrent();
    const varId = this.backend.queryIterGetVar(this.backendIterator, varName);
    if (!varId) return undefined;

    return new Entity(varId, this.backend);
  }
}

class runtimeAccessor {
  constructor(
    private accessType: FieldAccessType,
    private colId: number,
    private backend: BackendWorld,
    private backendIterator: number,
    private rowId: number,
    private assertCurrent: () => void,
  ) {}

  getSource(): Entity {
    this.assertCurrent();
    const sourceId = this.backend.queryIterSource(
      this.backendIterator,
      this.colId,
      this.rowId,
    );
    if (!sourceId) throw new Error("Unable to read query field source");
    return new Entity(sourceId, this.backend);
  }

  getMatchedId(): Entity | Pair<Entity, Entity> {
    this.assertCurrent();
    const matched = this.backend.queryIterMatchedId(
      this.backendIterator,
      this.colId,
      this.rowId,
    );
    if (!matched) throw new Error("Unable to read matched query field ID");
    const parts = matched.split("|");
    if (parts.length === 2) {
      return new Pair(
        new Entity(parts[0], this.backend),
        new Entity(parts[1], this.backend),
      );
    }
    return new Entity(matched, this.backend);
  }

  isSameAs<T>(value: AnyIdObjectWithData<T>): boolean {
    return this.getMatchedId().isSameAs(value);
  }

  hasGet() {
    return this.accessType === "ReadOnly" || this.accessType === "ReadWrite";
  }
  hasSet() {
    return this.accessType === "ReadWrite" || this.accessType === "WriteOnly";
  }

  type(): FieldAccessType {
    return this.accessType;
  }

  get(): unknown {
    this.assertCurrent();
    const isSet = this.backend.queryIterFieldIsSet(
      this.backendIterator,
      this.colId,
      this.rowId,
    );
    if (isSet < 0) throw new Error("Unable to read query field state");
    if (!isSet) return undefined;
    const backendValue = this.backend.getQueryValueAsJson(
      this.backendIterator,
      this.colId,
      this.rowId,
    );

    if (!backendValue) throw new Error("Unable to read query field value");
    return JSON.parse(backendValue);
  }

  set(t: unknown): void {
    this.assertCurrent();
    if (
      !this.backend.setQueryValueFromJson(
        this.backendIterator,
        this.colId,
        this.rowId,
        JSON.stringify(t),
      )
    ) {
      throw new Error("Unable to write query field value");
    }
  }
}
