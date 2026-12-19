import { BackendWorld } from "#/index";
import * as Tup from "#/Utility/Tuples";
import { Entity } from "../BasicTypes";

import {
  AccessType,
  NoAccess,
  ReadOnly,
  ReadWrite,
  WriteOnly,
} from "./MatchAccessors";

export type QueryType<Ts extends AnyTerm[]> = QueryAccessType<
  Ts,
  FieldAccessors<Ts>
>;

export function makeQuery<Ts extends AnyTerm[]>(
  backend: BackendWorld,
  cacheStrategy: CacheStrategy,
  ts: Ts,
): QueryType<Ts> {
  throw new Error("not implemented");
  // const QueryConstructor = ts
  //   .map((t) => (isField(t) ? t._getField() : t._getFilter()))
  //   .some((t) => t._getSourceType() === "this")
  //   ? QueryWithEntityAccess
  //   : Query;

  // return new QueryConstructor(ts, cacheStrategy) as QueryAccessType<
  //   Ts,
  //   FieldAccessors<Ts>
  // >;
}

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

export type VariableWriteStyle =
  | "DefinitelyWrites"
  | "MaybeWrites"
  | "NoWrite_IgnoresUnset";

export type Field<T, A extends AccessType, S extends SourceType> = {
  _getField(): {
    datatypePlaceholder: DatatypePlaceholder<T>;
    _getAccessorType: () => A;
    _getSourceType: () => S;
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
  T extends Field<unknown, "FilterOnly", SourceType>
    ? undefined
    : T extends Field<infer Type, "ReadWrite", SourceType>
      ? ReadWrite<Type>
      : T extends Field<infer Type, "ReadOnly", SourceType>
        ? ReadOnly<Type>
        : T extends Field<infer Type, "WriteOnly", SourceType>
          ? WriteOnly<Type>
          : T extends Field<infer Type, "NoAccess", SourceType>
            ? NoAccess<Type>
            : never;

export type CacheStrategy =
  | "queryCacheDefault"
  | "queryCacheNone"
  | "queryCacheAuto"
  | "queryCacheAll";

export type QueryBase<Ts extends unknown[], Extension> = {
  each(callback: (...ts: Ts) => void): void;

  run(callback: (tables: QueryIterator<Ts>) => void): void;

  setVariable(varName: string, value: Entity): QueryBase<Ts, Extension>;
} & Extension;

export type WithEntityAccess<Ts extends unknown[]> = {
  eachWithEntity(callback: (e: Entity, ...ts: Ts) => void): void;
};

export type Query<Ts extends unknown[]> = QueryBase<Ts, {}>;

export type QueryWithEntityAccess<Ts extends unknown[]> = QueryBase<
  Ts,
  WithEntityAccess<Ts>
>;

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
