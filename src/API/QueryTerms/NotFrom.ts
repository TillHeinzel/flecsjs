import type { Entity } from "#/index";
import { Filter, SourceType } from "../Query";
import { serializeReference } from "./serialize";

export class NotFromTerm<S extends SourceType> implements Filter<S> {
  _notFromTermBrand: undefined = undefined;

  constructor(private from: Entity) {}

  _getFilter() {
    return {
      _getSourceType: () => {
        throw new Error("not implemented");
      },

      _getAccessorType() {
        return "FilterOnly" as const;
      },
      serialize: () => `not|${serializeReference(this.from)}`,
    };
  }
}

export type AnyNotFromTerm = NotFromTerm<SourceType>;

export function isNotFromTerm(x: unknown): x is AnyNotFromTerm {
  return x instanceof NotFromTerm;
}
