import { Filter, SourceType } from "../Query";
import { BasicFilter } from "./BasicFilter";
import { serializeTerm } from "./serialize";

export class OrTerm<S extends SourceType> implements Filter<S> {
  _orTermBrand: undefined = undefined;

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
        this.nested.map((term) => serializeTerm(term)).join(" || "),
    };
  }
}

export type AnyOrTerm = OrTerm<SourceType>;

export function isOrTerm(x: unknown): x is AnyOrTerm {
  return x instanceof OrTerm;
}
