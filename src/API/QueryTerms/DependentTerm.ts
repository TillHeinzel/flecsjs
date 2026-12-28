import { DatatypePlaceholder, Field } from "../Query";
import { BasicTermHolder } from "./BasicTermHolder";
import { serializeBasicTerm } from "./serialize";

export type AnyDependentTerm = DependentTerm<unknown>;

export class DependentTerm<T> implements Field<T, "ReadWrite", "this"> {
  _depententTermBrand20_: undefined = undefined;

  datatypePlaceholder: DatatypePlaceholder<T> = {};

  data: BasicTermHolder<"ReadWrite", "this">;

  constructor(t: BasicTermHolder<"ReadWrite", "this">) {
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
      serialize: () => serializeBasicTerm(this.data),
    };
  }
}

export function isDependentTerm(x: unknown): x is AnyDependentTerm {
  return x instanceof DependentTerm;
}
