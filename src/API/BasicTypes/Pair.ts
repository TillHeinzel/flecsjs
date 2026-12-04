import { AnyIdObject, AnySingleIndex } from "./types";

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
    throw new Error("not implemented");
  }

  isSameAs(other: AnyIdObject): boolean {
    throw new Error("not implemented");
  }

  hasData(): boolean {
    throw new Error("not implemented");
  }

  isPair(): boolean {
    return true;
  }
}

export function isPairObject(
  x: unknown,
): x is Pair<AnySingleIndex, AnySingleIndex> {
  return x instanceof Pair;
}
