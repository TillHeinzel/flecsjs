import {
  QueryTermBase,
  TermSource,
  TermSourceIn,
  isVariable,
  mapSourceStringInput,
} from "../BasicTypes";
import { SourceType } from "../Query";

type TypedSource<S extends SourceType> = {
  termSource: TermSource;
  sourceType: S;
};

export type BasicTermHolder<A, S extends SourceType> = {
  term: QueryTermBase;
  accessor: A;
} & TypedSource<S>;

export function getTypedSource(source: "$this"): TypedSource<"this">;
export function getTypedSource(source: TermSourceIn): TypedSource<"other">;
export function getTypedSource(s: TermSourceIn) {
  const source = mapSourceStringInput(s);

  return {
    termSource: source,
    sourceType:
      isVariable(source) && source.varName === "this"
        ? ("this" as const)
        : ("other" as const),
  };
}

export type TraversalFlag = "self" | "up" | "cascade" | "desc";
