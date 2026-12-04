import { Entity, Variable } from "../BasicTypes";
import { Filter } from "../Query/makeQuery";

export class NotEqualsOperator implements Filter<"mixed"> {
  _notEqualsOperatorBrand: undefined = undefined;

  lhs: Variable;
  rhs: Entity | Variable | string;

  constructor(lhs: Variable, rhs: Entity | Variable | string) {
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

export function isNotEqualsOperator(x: unknown): x is NotEqualsOperator {
  return x instanceof NotEqualsOperator;
}
