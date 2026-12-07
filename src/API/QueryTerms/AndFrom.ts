import type { Entity } from "#/index";
import { Filter, SourceType } from "../Query";

export class AndFromTerm<S extends SourceType> implements Filter<S> {
  _andFromTermBrand: undefined = undefined;

  constructor(private from: Entity) {}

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

export type AnyAndFromTerm = AndFromTerm<SourceType>;

export function isAndFromTerm(x: unknown): x is AnyAndFromTerm {
  return x instanceof AndFromTerm;
}
