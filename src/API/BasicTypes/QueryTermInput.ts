import * as Tup from "#/Utility/Tuples";

import {
  AnyComponent,
  AnyIndex,
  AnySingleIndex,
  AnyVariableString,
  isAnyIndex,
  isAnyPairIndex,
  isAnySingleIndex,
  isImplicitPair,
  isString,
} from "./";
import { Component, Entity } from "./Entity";
import {
  isVariable,
  isVariableString,
  StringLookup,
  Variable,
} from "./Variable";
import { Wildcard } from "./Wildcard";

export type QueryTermBase =
  | AnyIndex
  | StringLookup
  | Variable
  | Tup.CartesianProductOfTypes<
      [Entity, Component<unknown>, Wildcard, Variable, StringLookup],
      [Entity, Component<unknown>, Wildcard, Variable, StringLookup]
    >;

export function mapStringInputs(i: QueryTermInput): QueryTermBase {
  if (isImplicitPair(i))
    return [
      mapSingleStringInput(i[0]),
      mapSingleStringInput(i[1]),
    ] as QueryTermBase;

  if (isAnyPairIndex(i)) return i;

  return mapSingleStringInput(i);
}

export function mapSingleStringInput(
  i: AnySingleIndex | string | StringLookup | Variable,
) {
  if (isVariableString(i)) return new Variable(i.slice(1));
  else if (isString(i)) return new StringLookup(i);
  else return i;
}

export type QueryTermInput =
  | QueryTermBase
  | string
  | Tup.CartesianProductOfTypes<
      [
        Entity,
        AnyComponent,
        Wildcard,
        Variable,
        StringLookup,
        AnyVariableString,
        string,
      ],
      [
        Entity,
        AnyComponent,
        Wildcard,
        Variable,
        StringLookup,
        AnyVariableString,
        string,
      ]
    >;

export function isQueryTermInput(x: unknown): x is QueryTermInput {
  return (
    isAnyIndex(x) ||
    isString(x) ||
    isVariable(x) ||
    (isImplicitPair(x) &&
      isAnySingleQueryTermInput(x[0]) &&
      isAnySingleQueryTermInput(x[1]))
  );
}

function isAnySingleQueryTermInput(
  x: unknown,
): x is AnySingleIndex | string | Variable {
  return isAnySingleIndex(x) || isString(x) || isVariable(x);
}
