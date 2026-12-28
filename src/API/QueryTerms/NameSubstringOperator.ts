import { Variable } from "../BasicTypes";
import { Filter } from "../Query/makeQuery";
import { quote, serializeReference } from "./serialize";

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
      serialize: () =>
        `${serializeReference(this.lhs)} ~= ${quote(this.rhs)}`,
    };
  }
}

export function isNameSubstringOperator(
  x: unknown,
): x is NameSubstringOperator {
  return x instanceof NameSubstringOperator;
}
