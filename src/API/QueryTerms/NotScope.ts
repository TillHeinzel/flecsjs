import { Filter, SourceType } from "../Query";
import { serializeTerm } from "./serialize";

export class NotScopeTerm<S extends SourceType> implements Filter<S> {
  _notScopeTermBrand: undefined = undefined;

  constructor(private subFilters: Filter<SourceType>[]) {}

  _getFilter() {
    return {
      _getSourceType: () => {
        throw new Error("not implemented");
      },

      _getAccessorType() {
        return "FilterOnly" as const;
      },
      serialize: () =>
        `!{ ${this.subFilters.map((term) => serializeTerm(term)).join(", ")} }`,
    };
  }
}

export type AnyNotScopeTerm = NotScopeTerm<SourceType>;

export function isNotScopeTerm(x: unknown): x is AnyNotScopeTerm {
  return x instanceof NotScopeTerm;
}
