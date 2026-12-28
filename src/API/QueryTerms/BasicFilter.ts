import { TermSourceIn } from "../BasicTypes";
import { Filter, SourceType } from "../Query/makeQuery";
import { BasicTermHolder, getTypedSource } from "./BasicTermHolder";
import { serializeBasicTerm } from "./serialize";

export class BasicFilter<S extends SourceType> implements Filter<S> {
  _basicFilterBrand12: undefined = undefined;

  data: BasicTermHolder<"FilterOnly", S>;

  constructor(data: BasicTermHolder<"FilterOnly", S>) {
    this.data = data;
  }

  source(s: "$this"): BasicFilter<"this">;
  source(s: TermSourceIn): BasicFilter<"other">;
  source(s: TermSourceIn) {
    return new BasicFilter({ ...this.data, ...getTypedSource(s) }) as
      | BasicFilter<"this">
      | BasicFilter<"other">;
  }

  _getFilter() {
    return {
      _getSourceType: () => {
        return this.data.sourceType;
      },

      _getAccessorType() {
        return "FilterOnly" as const;
      },
      serialize: () => serializeBasicTerm(this.data),
    };
  }

  nontransitive(): this {
    throw new Error("not implemented");
  }
}

export type AnyBasicFilter = BasicFilter<SourceType>;

export function isBasicFilter(x: unknown): x is AnyBasicFilter {
  return x instanceof BasicFilter;
}
