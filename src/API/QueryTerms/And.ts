import { Filter, SourceType } from "../Query";
import { BasicFilter } from "./BasicFilter";

export class AndTerm<S extends SourceType> implements Filter<S> {
  _andTermBrand: undefined = undefined;

  nested: Filter<S>[];

  constructor(data: BasicFilter<S>[]) {
    this.nested = data;
  }

  _getFilter() {
    return {
      _getSourceType: () => {
        throw new Error("not implemented");
      },

      _getAccessorType() {
        throw new Error("not implemented");
      },
    };
  }
}

export type AnyAndTerm = AndTerm<SourceType>;

export function isAndTerm(x: unknown): x is AnyAndTerm {
  return x instanceof AndTerm;
}
