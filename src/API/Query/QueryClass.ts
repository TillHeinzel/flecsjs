import { Entity, VariableString } from "../BasicTypes";
import { AnyTerm, isField } from "./makeQuery";
import { mapToAccessor } from "./MatchAccessors";

export type CacheStrategy =
  | "queryCacheDefault"
  | "queryCacheNone"
  | "queryCacheAuto"
  | "queryCacheAll";

export class Query<Ts extends unknown[]> {
  terms: AnyTerm[];
  cacheStrategy: CacheStrategy;
  // fixedVariables: ReadonlyMap<VariableString<string>, Entity>;

  constructor(
    terms: AnyTerm[],
    cacheStrategy: CacheStrategy,
    fixedVariables: ReadonlyMap<VariableString<string>, Entity> = new Map(),
  ) {
    this.terms = terms;
    this.cacheStrategy = cacheStrategy;
    // this.fixedVariables = fixedVariables;

    const accessors = terms
      .map((t) => (isField(t) ? t._getField() : t._getFilter()))
      .map((t) => mapToAccessor(t._getAccessorType()))
      .filter((a) => a !== undefined);
  }

  each(callback: (...ts: Ts) => void) {
    throw new Error("not implemented");
  }

  run(callback: (tables: QueryIterator<Ts>) => void) {
    throw new Error("not implemented");
  }

  // getIterator(): IteratorObject<Ts> {
  //   throw new Error("not implemented");
  // }

  // getIteratorWithVariables(): IteratorObject<{
  //   match: Ts;
  //   variables: ReadonlyMap<string, Entity>;
  // }> {
  //   throw new Error("not implemented");
  // }

  // getVariables() {
  //   return this.fixedVariables;
  // }

  // setVariables(variables: [VariableString<string>, Entity][]): this {
  //   const ctor = this.constructor;

  //   // @ts-expect-error so yeah, not sure how to make this friendlier for typescript
  //   // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call
  //   return new ctor(
  //     this.terms,
  //     this.cacheStrategy,
  //     new Map([...this.fixedVariables, ...variables]),
  //   );
  // }
}

export class QueryWithEntityAccess<Ts extends unknown[]> extends Query<Ts> {
  eachWithEntity(callback: (e: Entity, ...ts: Ts) => void) {
    throw new Error("not implemented");
  }
}

export class QueryIterator<Ts extends unknown[]> implements IteratorObject<
  TableIterator<Ts>
> {
  [Symbol.iterator](): IteratorObject<TableIterator<Ts>, unknown, unknown> {
    throw new Error("Method not implemented.");
  }
  map<U>(
    callbackfn: (value: TableIterator<Ts>, index: number) => U,
  ): IteratorObject<U, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  filter(
    predicate: unknown,
  ): IteratorObject<TableIterator<Ts>, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  take(limit: number): IteratorObject<TableIterator<Ts>, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  drop(count: number): IteratorObject<TableIterator<Ts>, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  flatMap<U>(
    callback: (
      value: TableIterator<Ts>,
      index: number,
    ) => Iterable<U, unknown, undefined> | Iterator<U, unknown, undefined>,
  ): IteratorObject<U, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  reduce(callbackfn: unknown, initialValue?: unknown): TableIterator<Ts> {
    throw new Error("Method not implemented.");
  }
  toArray(): TableIterator<Ts>[] {
    throw new Error("Method not implemented.");
  }
  forEach(callbackfn: (value: TableIterator<Ts>, index: number) => void): void {
    throw new Error("Method not implemented.");
  }
  some(
    predicate: (value: TableIterator<Ts>, index: number) => unknown,
  ): boolean {
    throw new Error("Method not implemented.");
  }
  every(
    predicate: (value: TableIterator<Ts>, index: number) => unknown,
  ): boolean {
    throw new Error("Method not implemented.");
  }
  find(predicate: unknown): TableIterator<Ts> | undefined {
    throw new Error("Method not implemented.");
  }
  [Symbol.toStringTag]: string = "not implemented";
  next(...[value]: [] | [unknown]): IteratorResult<TableIterator<Ts>, unknown> {
    throw new Error("Method not implemented.");
  }
  return?(value?: unknown): IteratorResult<TableIterator<Ts>, unknown> {
    throw new Error("Method not implemented.");
  }
  throw?(e?: any): IteratorResult<TableIterator<Ts>, unknown> {
    throw new Error("Method not implemented.");
  }
  [Symbol.dispose](): void {
    throw new Error("Method not implemented.");
  }
}

export class TableIterator<Ts extends unknown[]> implements IteratorObject<
  QueryMatch<Ts>
> {
  [Symbol.iterator](): IteratorObject<QueryMatch<Ts>, unknown, unknown> {
    throw new Error("Method not implemented.");
  }
  map<U>(
    callbackfn: (value: QueryMatch<Ts>, index: number) => U,
  ): IteratorObject<U, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  filter(
    predicate: unknown,
  ): IteratorObject<QueryMatch<Ts>, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  take(limit: number): IteratorObject<QueryMatch<Ts>, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  drop(count: number): IteratorObject<QueryMatch<Ts>, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  flatMap<U>(
    callback: (
      value: QueryMatch<Ts>,
      index: number,
    ) => Iterable<U, unknown, undefined> | Iterator<U, unknown, undefined>,
  ): IteratorObject<U, undefined, unknown> {
    throw new Error("Method not implemented.");
  }
  reduce(callbackfn: unknown, initialValue?: unknown): QueryMatch<Ts> {
    throw new Error("Method not implemented.");
  }
  toArray(): QueryMatch<Ts>[] {
    throw new Error("Method not implemented.");
  }
  forEach(callbackfn: (value: QueryMatch<Ts>, index: number) => void): void {
    throw new Error("Method not implemented.");
  }
  some(predicate: (value: QueryMatch<Ts>, index: number) => unknown): boolean {
    throw new Error("Method not implemented.");
  }
  every(predicate: (value: QueryMatch<Ts>, index: number) => unknown): boolean {
    throw new Error("Method not implemented.");
  }
  find(predicate: unknown): QueryMatch<Ts> | undefined {
    throw new Error("Method not implemented.");
  }
  [Symbol.toStringTag]: string = "not implemented";
  next(...[value]: [] | [unknown]): IteratorResult<QueryMatch<Ts>, unknown> {
    throw new Error("Method not implemented.");
  }
  return?(value?: unknown): IteratorResult<QueryMatch<Ts>, unknown> {
    throw new Error("Method not implemented.");
  }
  throw?(e?: any): IteratorResult<QueryMatch<Ts>, unknown> {
    throw new Error("Method not implemented.");
  }
  [Symbol.dispose](): void {
    throw new Error("Method not implemented.");
  }
}

export class QueryMatch<Ts extends unknown[]> {
  entity(): Entity {
    throw new Error("Method not implemented.");
  }

  fields: Ts = undefined as unknown as Ts;
}
