import { DatatypePlaceholder, Field } from "../Query";
import { BasicTermHolder } from "./BasicTermHolder";

export type AnyDependentTerm = DependentTerm<unknown>;

export class DependentTerm<T> implements Field<T, "ReadWrite", "this"> {
  _depententTermBrand20_: undefined = undefined;

  datatypePlaceholder: DatatypePlaceholder<T> = {};

  data: BasicTermHolder<T, "ReadWrite", "this">;

  constructor(t: BasicTermHolder<T, "ReadWrite", "this">) {
    this.data = t;
  }

  _getField() {
    return {
      datatypePlaceholder: {} as DatatypePlaceholder<T>,

      _getAccessorType() {
        return "ReadWrite" as const;
      },
      _getSourceType() {
        return "this" as const;
      },
    };
  }
}

export function isDependentTerm(x: unknown): x is AnyDependentTerm {
  return x instanceof DependentTerm;
}
