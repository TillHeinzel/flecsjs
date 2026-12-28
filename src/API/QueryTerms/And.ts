import { Filter, SourceType } from "../Query";
import { BasicFilter } from "./BasicFilter";
import { serializeTerm } from "./serialize";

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
        return "FilterOnly" as const;
      },
      serialize: () =>
        this.nested.map((term) => serializeTerm(term)).join(", "),
    };
  }
}

export type AnyAndTerm = AndTerm<SourceType>;

export function isAndTerm(x: unknown): x is AnyAndTerm {
  return x instanceof AndTerm;
}
