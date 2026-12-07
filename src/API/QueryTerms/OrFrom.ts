import type { Entity } from "#/index";
import { Filter, SourceType } from "../Query";

export class OrFromTerm<S extends SourceType> implements Filter<S> {
  _orFromTermBrand: undefined = undefined;

  constructor(private from: Entity) {}

  _getFilter() {
    return {
      _getSourceType: () => {
        throw new Error("orFrom implemented");
      },

      _getAccessorType() {
        throw new Error("orFrom implemented");
      },
    };
  }
}

export type AnyOrFromTerm = OrFromTerm<SourceType>;

export function isOrFrom(x: unknown): x is AnyOrFromTerm {
  return x instanceof OrFromTerm;
}
