import { Filter, SourceType } from "../Query";

export class NotScopeTerm<S extends SourceType> implements Filter<S> {
  _notScopeTermBrand: undefined = undefined;

  constructor(private subFilters: Filter<SourceType>[]) {}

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

export type AnyNotScopeTerm = NotScopeTerm<SourceType>;

export function isNotScopeTerm(x: unknown): x is AnyNotScopeTerm {
  return x instanceof NotScopeTerm;
}
