import {
  QueryTermBase,
  TermSource,
  TermSourceIn,
  isVariable,
  mapSourceStringInput,
} from "../BasicTypes";
import { DatatypePlaceholder, SourceType } from "../Query/makeQuery";

export class BasicTermHolder<T, A, S extends SourceType> {
  _basicTermHolderBrand: undefined = undefined;
  term: QueryTermBase;
  accessor: A;
  _source: TermSource;
  sourceType: S;
  datatypePlaceholder: DatatypePlaceholder<T> = {};

  constructor(
    t: QueryTermBase,
    accessor: A,
    source: TermSource,
    sourceType: S,
  ) {
    this.term = t;
    this.accessor = accessor;
    this._source = source;
    this.sourceType = sourceType;
  }

  access<A>(access: A): BasicTermHolder<T, A, S> {
    return new BasicTermHolder(
      this.term,
      access,
      this._source,
      this.sourceType,
    );
  }

  source(s: "$this"): BasicTermHolder<T, A, "this">;
  source(s: TermSourceIn): BasicTermHolder<T, A, "other">;
  source(s: TermSourceIn) {
    const source = mapSourceStringInput(s);

    return new BasicTermHolder(
      this.term,
      this.accessor,
      mapSourceStringInput(s),
      isVariable(source) && source.varName === "this"
        ? ("this" as S)
        : ("other" as S),
    ) as BasicTermHolder<T, A, "this"> | BasicTermHolder<T, A, "other">;
  }
}
