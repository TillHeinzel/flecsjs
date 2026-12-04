import { Filter, SourceType } from "../Query";

export class NotTerm<S extends SourceType> implements Filter<S> {
  _notTermBrand: undefined = undefined;

  nested: Filter<S>;

  constructor(data: Filter<S>) {
    this.nested = data;
  }

  _getFilter() {
    const nested = this.nested._getFilter();

    return {
      _getSourceType: () => {
        return nested._getSourceType();
      },

      _getAccessorType() {
        return "FilterOnly" as const;
      },
    };
  }
}

export type AnyNotTerm = NotTerm<SourceType>;

export function isNotTerm(x: unknown): x is AnyNotTerm {
  return x instanceof NotTerm;
}
