import { Filter, SourceType } from "../Query";
import { BasicFilter } from "./BasicFilter";

export class NotTerm<S extends SourceType> implements Filter<S> {
  _notTermBrand: undefined = undefined;

  nested: BasicFilter<S>;

  constructor(data: BasicFilter<S>) {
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

export type AnyNotTerm = NotTerm<SourceType>;

export function isNotTerm(x: unknown): x is AnyNotTerm {
  return x instanceof NotTerm;
}
