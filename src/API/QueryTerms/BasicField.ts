import { AnyComponent, Entity, TermSourceIn } from "../BasicTypes";
import { AccessType, DatatypePlaceholder, Field, SourceType } from "../Query";
import { BasicTermHolder, getTypedSource, withTraversal } from "./BasicTermHolder";
import { serializeBasicTerm } from "./serialize";

export type BasicFieldAccessType = AccessType | "DefaultAccess";

export type AnyBasicField = BasicField<
  unknown,
  BasicFieldAccessType,
  SourceType
>;

export class BasicField<
  T,
  A extends BasicFieldAccessType,
  S extends SourceType,
> implements Field<T, DefaultAccessTypeApplied<A, S>, S> {
  _basicFieldBrand49: undefined = undefined;

  data: BasicTermHolder<A, S>;

  constructor(data: BasicTermHolder<A, S>) {
    this.data = data;
  }

  access<A extends BasicFieldAccessType>(accessor: A): BasicField<T, A, S> {
    return new BasicField({ ...this.data, accessor });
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

  source(s: "$this"): BasicField<T, A, "this">;
  source(s: TermSourceIn): BasicField<T, A, "other">;
  source(s: TermSourceIn) {
    return new BasicField({ ...this.data, ...getTypedSource(s) }) as
      | BasicField<T, A, "this">
      | BasicField<T, A, "other">;
  }

  self(): BasicField<T, A, "traversal"> {
    return new BasicField(withTraversal(this.data, "self"));
  }

  up(relationship?: Entity | AnyComponent): BasicField<T, A, "traversal"> {
    return new BasicField(withTraversal(this.data, "up", relationship));
  }

  cascade(): BasicField<T, A, "traversal"> {
    return new BasicField(withTraversal(this.data, "cascade"));
  }

  parentsBeforeChildren(): BasicField<T, A, "traversal"> {
    return this.cascade();
  }

  desc(): BasicField<T, A, "traversal"> {
    return new BasicField(withTraversal(this.data, "desc"));
  }

  childrenBeforeParents(): BasicField<T, A, "traversal"> {
    return this.cascade().desc();
  }

  _getField() {
    return {
      datatypePlaceholder: {} as DatatypePlaceholder<T>,

      _getSourceType: () => {
        return this.data.sourceType;
      },

      _getAccessorType: () => {
        return applyDefaultAccessType(this.data.accessor, this.data.sourceType);
      },
      serialize: () => serializeBasicTerm(this.data),
    };
  }
}

export function isBasicField(x: unknown): x is AnyBasicField {
  return x instanceof BasicField;
}

type DefaultAccessTypeApplied<
  A extends BasicFieldAccessType,
  S extends SourceType,
> = A extends "DefaultAccess"
  ? S extends "this"
    ? "ReadWrite"
    : "ReadOnly"
  : A;

function applyDefaultAccessType<
  A extends BasicFieldAccessType,
  S extends SourceType,
>(a: A, s: S): DefaultAccessTypeApplied<A, S> {
  if (a === "DefaultAccess") {
    if (s === "this") {
      return "ReadWrite" as DefaultAccessTypeApplied<A, S>;
    }
    return "ReadOnly" as DefaultAccessTypeApplied<A, S>;
  }
  return a as DefaultAccessTypeApplied<A, S>;
}
