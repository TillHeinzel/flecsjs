import { Filter, SourceType } from "../Query";
import { BasicFilter } from "./BasicFilter";
import { prefixOperator, serializeTerm } from "./serialize";

export class NotTerm<S extends SourceType> implements Filter<S> {
  _notTermBrand: undefined = undefined;

  constructor(private nested: BasicFilter<S>) {}

  _getFilter() {
    return {
      _getSourceType: () => {
        throw new Error("not implemented");
      },

      _getAccessorType() {
        return "FilterOnly" as const;
      },
      serialize: () => prefixOperator(serializeTerm(this.nested), "!"),
    };
  }
}

export type AnyNotTerm = NotTerm<SourceType>;

export function isNotTerm(x: unknown): x is AnyNotTerm {
  return x instanceof NotTerm;
}
