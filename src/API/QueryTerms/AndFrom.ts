import type { Entity } from "#/index";
import { Filter, SourceType } from "../Query";
import { serializeReference } from "./serialize";

export class AndFromTerm<S extends SourceType> implements Filter<S> {
  _andFromTermBrand: undefined = undefined;

  constructor(private from: Entity) {}

  _getFilter() {
    return {
      _getSourceType: () => {
        throw new Error("not implemented");
      },

      _getAccessorType() {
        return "FilterOnly" as const;
      },
      serialize: () => `and|${serializeReference(this.from)}`,
    };
  }
}

export type AnyAndFromTerm = AndFromTerm<SourceType>;

export function isAndFromTerm(x: unknown): x is AnyAndFromTerm {
  return x instanceof AndFromTerm;
}
