import {
  AnyComponent,
  Entity,
  QueryTermBase,
  TermSource,
  TermSourceIn,
  Variable,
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
  traversalFlags: TraversalFlag[];
  traversalRelationship?: Entity | AnyComponent;
} & TypedSource<S>;

export function defaultTermHolder<A>(
  term: QueryTermBase,
  accessor: A,
): BasicTermHolder<A, "this"> {
  return {
    term,
    accessor,
    termSource: new Variable("this"),
    sourceType: "this",
    traversalFlags: [],
  };
}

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

export function withTraversal<A, S extends SourceType>(
  data: BasicTermHolder<A, S>,
  flag: TraversalFlag,
  relationship?: Entity | AnyComponent,
): BasicTermHolder<A, "traversal"> {
  return {
    ...data,
    sourceType: "traversal",
    traversalFlags: [...data.traversalFlags, flag],
    traversalRelationship: relationship ?? data.traversalRelationship,
  };
}
