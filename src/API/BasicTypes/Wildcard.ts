export class Wildcard {
  _wildcardBrand: undefined = undefined;
}

export function isWildcard(x: unknown): x is Wildcard {
  return x instanceof Wildcard;
}

export const wildcard = new Wildcard();
