import * as Tup from "#/Utility/Tuples";

import {
  AnyTypedId,
  Component,
  Entity,
  isAnyIdWithData,
  isComponent,
  isImplicitPair,
  isPairObject,
  isWildcard,
  mapSourceStringInput,
  mapStringInputs,
  Pair,
  QueryTermInput,
  Variable,
  VariableString,
  Wildcard,
} from "#/API/BasicTypes";
import { AnyField, AnyFilter, isField, isFilter } from "../Query/makeQuery";
import { BasicField } from "./BasicField";
import { BasicFilter } from "./BasicFilter";
import { BasicTermHolder } from "./BasicTermHolder";

export type QueryTermAble = QueryTermInput | AnyField | AnyFilter;

export function mapToTerms<Ts extends QueryTermAble[]>(ts: Ts): MapToTerms<Ts> {
  return ts.map((t) =>
    isField(t) || isFilter(t) ? t : chooseTerm(t),
  ) as MapToTerms<Ts>;
}

export type MapToTerms<Ts extends readonly QueryTermAble[]> = {
  [Index in keyof Ts]: TermType<Ts[Index]>;
};

type TermType<T extends QueryTermAble> = T extends QueryTermInput
  ? DefaultTermType<T>
  : T;

// type TT = Expect<Equal<TermType<Entity>, BasicFilter<"this">>>;

export function chooseTerm(t: QueryTermInput) {
  if (isFieldDefaultInput(t)) return makeField(t);
  return makeFilter(t);
}

type DefaultTermType<T extends QueryTermInput> =
  T extends FieldDefaultInput<infer Type> ? DefaultField<Type> : DefaultFilter;

export type DefaultFilter = BasicFilter<"this">;
export function makeFilter(t: QueryTermInput): DefaultFilter {
  return new BasicFilter(makeFilterData(t));
}

export function makeFilterData(
  t: QueryTermInput,
): BasicTermHolder<"FilterOnly", "this"> {
  return {
    term: mapStringInputs(t),
    accessor: "FilterOnly",
    termSource: mapSourceStringInput("$this"),
    sourceType: "this",
  };
}

export type DefaultField<T> = BasicField<T, "DefaultAccess", "this">;
export function makeField(t: QueryTermInput): DefaultField<unknown> {
  return new BasicField(makeFieldData(t));
}

export function makeFieldData(
  t: QueryTermInput,
): BasicTermHolder<"DefaultAccess", "this"> {
  return {
    term: mapStringInputs(t),
    accessor: "DefaultAccess",
    termSource: mapSourceStringInput("$this"),
    sourceType: "this",
  };
}

export type FieldDefaultInput<T> =
  | AnyTypedId<T>
  | Pair<Component<T>, Wildcard>
  | Tup.CartesianProductOfTypes<
      [Component<T>],
      [
        Entity,
        Wildcard,
        Variable,
        VariableString<string>,
        string,
        Component<unknown>,
      ]
    >;

function isFieldDefaultInput(x: unknown): x is FieldDefaultInput<unknown> {
  return (
    isAnyIdWithData(x) ||
    (isPairObject(x) && isComponent(x.first()) && isWildcard(x.second())) ||
    (isImplicitPair(x) && isComponent(x[0]))
  );
}

export type FilterDefaultInput = Exclude<
  QueryTermInput,
  FieldDefaultInput<unknown>
>;
