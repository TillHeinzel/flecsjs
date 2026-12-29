import { AccessType, DatatypePlaceholder, Field, SourceType } from "../Query";
import { AnyBasicField } from "./BasicField";
import { serializeTerm } from "./serialize";

export type AnyOneOfTerm = OneOfTerm<AnyBasicField[]>;

export type OneOfInput = AnyBasicField;

export class OneOfTerm<Ts extends OneOfInput[]> implements Field<
  GetDataType<Ts>,
  GetAccessType<Ts>,
  GetSourceType<Ts>
> {
  _oneOfTermBrand99_: undefined = undefined;

  datatypePlaceholder: DatatypePlaceholder<GetDataType<Ts>> = {};
  sourceType: GetSourceType<Ts>;

  terms: Ts;
  accessType: GetAccessType<Ts>;

  constructor(ts: Ts) {
    this.accessType = checkAllSameAccessType(ts) as GetAccessType<Ts>;

    this.terms = ts;
    this.sourceType = getSourceType(ts);
  }

  _getField() {
    return {
      datatypePlaceholder: {} as DatatypePlaceholder<GetDataType<Ts>>,
      _getSourceType: () => {
        return this.sourceType;
      },

      _getAccessorType: () => {
        return this.accessType;
      },
      serialize: () =>
        this.terms.map((term) => serializeTerm(term)).join(" || "),
    };
  }
}

export function isOneOfTerm(x: unknown): x is AnyOneOfTerm {
  return x instanceof OneOfTerm;
}

type GetDataType<Ts extends OneOfInput[]> = {
  [Index in keyof Ts]: Ts[Index] extends Field<
    infer Type,
    AccessType,
    SourceType
  >
    ? Type
    : never;
}[number];

type GetAccessType<T extends OneOfInput[]> =
  T[0] extends Field<unknown, infer A, SourceType> ? A : never;

type GetSourceType<Ts extends OneOfInput[]> = GetSourceTypeHelper<
  GetSingleSourceType<Ts[0]>,
  {
    [Index in keyof Ts]: GetSingleSourceType<Ts[Index]>;
  }
>;

type GetSourceTypeHelper<
  S extends SourceType,
  Ss extends SourceType[],
> = Ss extends []
  ? S
  : S extends "mixed"
    ? S
    : Ss extends [
          infer Head extends SourceType,
          ...infer Tail extends SourceType[],
        ]
      ? GetSourceTypeHelper<PickSourceType<S, Head>, Tail>
      : never;

type PickSourceType<
  S1 extends SourceType,
  S2 extends SourceType,
> = S1 extends "this"
  ? S2 extends "this"
    ? "this"
    : "mixed"
  : S1 extends "other"
    ? S2 extends "other"
      ? "other"
      : "mixed"
    : "mixed";

type GetSingleSourceType<T extends OneOfInput> =
  T extends Field<unknown, AccessType, infer S> ? S : never;

function getSourceType<Ts extends OneOfInput[]>(ts: Ts): GetSourceType<Ts> {
  const sourceTypes = ts.map((t) => t._getField()._getSourceType());
  const [first] = sourceTypes;
  return (
    sourceTypes.every((s) => s === first) ? first : "mixed"
  ) as GetSourceType<Ts>;
}

function checkAllSameAccessType(ts: OneOfInput[]) {
  const as = ts.map((t) => t._getField()._getAccessorType());

  const aCheck = as[0];

  if (as.some((a) => a !== aCheck))
    throw new Error(
      `subterms of oneOf must all have the same access-type. Current: [${as.join(", ")}]`,
    );

  return aCheck;
}
