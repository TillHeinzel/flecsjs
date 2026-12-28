import { Entity, Variable } from "../BasicTypes";
import { Filter } from "../Query/makeQuery";
import { quote, serializeReference } from "./serialize";

export class EqualsOperator implements Filter<"mixed"> {
  _equalsOperatorBrand: undefined = undefined;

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
      serialize: () =>
        `${serializeReference(this.lhs)} == ${
          typeof this.rhs === "string"
            ? quote(this.rhs)
            : serializeReference(this.rhs)
        }`,
    };
  }
}

export function isEqualsOperator(x: unknown): x is EqualsOperator {
  return x instanceof EqualsOperator;
}
