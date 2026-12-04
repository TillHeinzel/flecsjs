import { TermSourceIn } from "../BasicTypes";
import { AccessType, DatatypePlaceholder, Field, SourceType } from "../Query";
import { BasicTermHolder } from "./BasicTermHolder";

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

  datatypePlaceholder: DatatypePlaceholder<T> = {};

  data: BasicTermHolder<T, A, S>;

  constructor(data: BasicTermHolder<T, A, S>) {
    this.data = data;
  }

  access<A extends BasicFieldAccessType>(access: A): BasicField<T, A, S> {
    return new BasicField(this.data.access(access));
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
  filterOnly() {
    return this.access("FilterOnly");
  }

  source(s: "$this"): BasicField<T, A, "this">;
  source(s: TermSourceIn): BasicField<T, A, "other">;
  source(s: TermSourceIn) {
    return new BasicField(this.data.source(s)) as
      | BasicField<T, A, "this">
      | BasicField<T, A, "other">;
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
