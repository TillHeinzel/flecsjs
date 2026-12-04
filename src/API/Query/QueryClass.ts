import { Entity, VariableString } from "../BasicTypes";
import { AnyTerm, isField } from "./makeQuery";
import { mapToAccessor } from "./MatchAccessors";

export type CacheStrategy = "noCache" | "cached";

export class Query<Ts extends unknown[]> {
  terms: AnyTerm[];
  cacheStrategy: CacheStrategy;
  fixedVariables: ReadonlyMap<VariableString<string>, Entity>;

  constructor(
    terms: AnyTerm[],
    cacheStrategy: CacheStrategy,
    fixedVariables: ReadonlyMap<VariableString<string>, Entity> = new Map(),
  ) {
    this.terms = terms;
    this.cacheStrategy = cacheStrategy;
    this.fixedVariables = fixedVariables;

    const accessors = terms
      .map((t) => (isField(t) ? t._getField() : t._getFilter()))
      .map((t) => mapToAccessor(t._getAccessorType()))
      .filter((a) => a !== undefined);
  }

  each(callback: (...ts: Ts) => void) {
    throw new Error("not implemented");
  }

  getIterator(): IteratorObject<Ts> {
    throw new Error("not implemented");
  }

  getIteratorWithVariables(): IteratorObject<{
    match: Ts;
    variables: ReadonlyMap<string, Entity>;
  }> {
    throw new Error("not implemented");
  }

  getVariables() {
    return this.fixedVariables;
  }

  setVariables(variables: [VariableString<string>, Entity][]): this {
    const ctor = this.constructor;

    // @ts-expect-error so yeah, not sure how to make this friendlier for typescript
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call
    return new ctor(
      this.terms,
      this.cacheStrategy,
      new Map([...this.fixedVariables, ...variables]),
    );
  }
}

export class QueryWithEntityAccess<Ts extends unknown[]> extends Query<Ts> {
  eachWithEntity(callback: (e: Entity, ...ts: Ts) => void) {
    throw new Error("not implemented");
  }

  getIteratorWithEntity(): IteratorObject<{ match: Ts; entity: Entity }> {
    throw new Error("not implemented");
  }
}
