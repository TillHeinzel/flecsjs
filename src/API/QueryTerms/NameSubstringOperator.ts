import { Variable } from "../BasicTypes";
import { Filter } from "../Query/makeQuery";

export class NameSubstringOperator implements Filter<"mixed"> {
  _nameSubstringOperatorBrand: undefined = undefined;

  lhs: Variable;
  rhs: string;

  constructor(lhs: Variable, rhs: string) {
    this.lhs = lhs;
    this.rhs = rhs;
  }

  _getFilter() {
    return {
      _getSourceType: () => {
        return "mixed" as const;
      },

      _getAccessorType() {
        return "FilterOnly" as const;
      },
    };
  }
}

export function isNameSubstringOperator(
  x: unknown,
): x is NameSubstringOperator {
  return x instanceof NameSubstringOperator;
}
