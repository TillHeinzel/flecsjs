import { AnyIdObject, AnySingleIndex } from "./types";
import { Wildcard } from "./Wildcard";

export class Pair<First extends AnySingleIndex, Second extends AnySingleIndex> {
  #first: First;
  #second: Second;

  constructor(first: First, second: Second) {
    this.#first = first;
    this.#second = second;
  }

  first(): First {
    return this.#first;
  }
  second(): Second {
    return this.#second;
  }

  getName(): string {
    return backendOf(this.#first, this.#second).name(
      idRef(this.#first, this.#second),
    );
  }

  isSameAs(other: AnyIdObject): boolean {
    return (
      other instanceof Pair &&
      backendOf(this.#first, this.#second).same(
        idRef(this.#first, this.#second),
        idRef(other.first(), other.second()),
      )
    );
  }

  hasData(): boolean {
    return backendOf(this.#first, this.#second).pairHasData(
      idRef(this.#first, this.#second),
    );
  }

  isPair(): boolean {
    return true;
  }

  asEntity(): undefined {
    return undefined;
  }

  asPair(): this {
    return this;
  }
}

type EntityLike = {
  backend: import("../../Backend/NativeWorldWrapper").BackendWorld;
  entityId: string;
};

function backendOf(
  first: AnySingleIndex,
  second: AnySingleIndex,
): import("../../Backend/NativeWorldWrapper").BackendWorld {
  return (
    first instanceof Wildcard ? (second as EntityLike) : (first as EntityLike)
  ).backend;
}

function idRef(first: AnySingleIndex, second: AnySingleIndex): string {
  return `${singleRef(first)}|${singleRef(second)}`;
}

function singleRef(value: AnySingleIndex): string {
  if (value instanceof Wildcard) return "*";
  return (value as EntityLike).entityId;
}

export function isPairObject(
  x: unknown,
): x is Pair<AnySingleIndex, AnySingleIndex> {
  return x instanceof Pair;
}
