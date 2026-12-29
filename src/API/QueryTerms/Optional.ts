import { AnyComponent, Entity, TermSourceIn } from "../BasicTypes";
import { DatatypePlaceholder, Field, SourceType } from "../Query";
import { AccessType } from "../Query/MatchAccessors";
import { BasicTermHolder, getTypedSource, withTraversal } from "./BasicTermHolder";
import { serializeBasicTerm } from "./serialize";

export type OptionalAccessTypes =
  | Exclude<AccessType, "FilterOnly">
  | "DefaultAccess";

export type AnyOptionalTerm = OptionalTerm<
  unknown,
  OptionalAccessTypes,
  SourceType
>;

export class OptionalTerm<
  T,
  A extends OptionalAccessTypes,
  S extends SourceType,
> implements Field<T, DefaultAccessTypeApplied<A>, S> {
  _optionalBrand: undefined = undefined;

  data: BasicTermHolder<A, S>;
  datatypePlaceholder: DatatypePlaceholder<T> = {};

  constructor(data: BasicTermHolder<A, S>) {
    this.data = data;
  }

  access<A extends OptionalAccessTypes>(accessor: A): OptionalTerm<T, A, S> {
    return new OptionalTerm({ ...this.data, accessor });
  }

  readWrite() {
    return this.access("ReadWrite");
  }
  readOnly() {
    return this.access("ReadOnly");
  }
  writeOnly() {
    return this.access("WriteOnly");
  }
  noAccess() {
    return this.access("NoAccess");
  }
  defaultAccess() {
    return this.access("DefaultAccess");
  }

  source(s: "$this"): OptionalTerm<T, A, "this">;
  source(s: TermSourceIn): OptionalTerm<T, A, "other">;
  source(s: TermSourceIn) {
    return new OptionalTerm({ ...this.data, ...getTypedSource(s) }) as
      | OptionalTerm<T, A, "this">
      | OptionalTerm<T, A, "other">;
  }

  self(): OptionalTerm<T, A, "traversal"> {
    return new OptionalTerm(withTraversal(this.data, "self"));
  }

  up(relationship?: Entity | AnyComponent): OptionalTerm<T, A, "traversal"> {
    return new OptionalTerm(withTraversal(this.data, "up", relationship));
  }

  cascade(): OptionalTerm<T, A, "traversal"> {
    return new OptionalTerm(withTraversal(this.data, "cascade"));
  }

  parentsBeforeChildren(): OptionalTerm<T, A, "traversal"> {
    return this.cascade();
  }

  desc(): OptionalTerm<T, A, "traversal"> {
    return new OptionalTerm(withTraversal(this.data, "desc"));
  }

  childrenBeforeParents(): OptionalTerm<T, A, "traversal"> {
    return this.cascade().desc();
  }

  _getField() {
    return {
      datatypePlaceholder: {} as DatatypePlaceholder<T>,

      _getSourceType: () => {
        return this.data.sourceType;
      },

      _getAccessorType: () => {
        return applyDefaultAccessType(this.data.accessor);
      },
      serialize: () => serializeBasicTerm(this.data, "?"),
    };
  }
}

export function isOptionalTerm(x: unknown): x is AnyOptionalTerm {
  return x instanceof OptionalTerm;
}

type DefaultAccessTypeApplied<A extends OptionalAccessTypes> =
  A extends "DefaultAccess" ? "ReadOnly" : A;

function applyDefaultAccessType<A extends OptionalAccessTypes>(
  a: A,
): DefaultAccessTypeApplied<A> {
  if (a === "DefaultAccess") {
    return "ReadOnly" as DefaultAccessTypeApplied<A>;
  }
  return a as DefaultAccessTypeApplied<A>;
}
