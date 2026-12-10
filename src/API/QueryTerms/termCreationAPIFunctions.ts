// import { OneOfType } from "./OneOf";
import {
  Entity,
  isEntity,
  isQueryTermInput,
  isVariable,
  isVariableString,
  mapSourceStringInput,
  mapStringInputs,
  QueryTermInput,
  Variable,
  variableFromString,
  VariableString,
} from "../BasicTypes";
import { Filter, SourceType } from "../Query";
import { AndTerm } from "./And";
import { AndFromTerm } from "./AndFrom";
import { AnyBasicField, BasicField, isBasicField } from "./BasicField";
import { BasicFilter, isBasicFilter } from "./BasicFilter";
import { BasicTermHolder } from "./BasicTermHolder";
import { DependentTerm } from "./DependentTerm";
import { EqualsOperator } from "./EqualsOperator";
import {
  chooseTerm,
  DefaultField,
  DefaultFilter,
  FieldDefaultInput,
  FilterDefaultInput,
  makeField,
  makeFieldData,
  makeFilter,
} from "./MapToTerms";
import { NameSubstringOperator } from "./NameSubstringOperator";
import { NotEqualsOperator } from "./NotEqualsOperator";
import { NotFromTerm } from "./NotFrom";
import { NotScopeTerm } from "./NotScope";
import { AnyNotTerm, NotTerm } from "./NotTerm";
import { OneOfInput, OneOfTerm } from "./OneOf";
import { AnyOptionalTerm, OptionalAccessTypes, OptionalTerm } from "./Optional";
import { OrTerm } from "./Or";
import { OrFromTerm } from "./OrFrom";

export function variable(varName: string) {
  return new Variable(varName);
}

export function term<T>(t: FieldDefaultInput<T>): DefaultField<T>;
export function term(t: FilterDefaultInput): DefaultFilter;
export function term(t: QueryTermInput) {
  return chooseTerm(mapStringInputs(t));
}

export function filter(t: QueryTermInput): BasicFilter<"this"> {
  return makeFilter(mapStringInputs(t));
}

export function field<T>(
  t: FieldDefaultInput<T>,
): BasicField<T, "DefaultAccess", "this">;
export function field<T>(
  t: FilterDefaultInput,
): BasicField<T, "DefaultAccess", "this">;
export function field(
  t: FilterDefaultInput,
): BasicField<unknown, "DefaultAccess", "this">;
export function field(t: QueryTermInput) {
  return makeField(mapStringInputs(t));
}

export function readWrite<T>(
  t: FieldDefaultInput<T>,
): BasicField<T, "ReadWrite", "this">;
export function readWrite<T>(
  t: FilterDefaultInput,
): BasicField<T, "ReadWrite", "this">;
export function readWrite(
  t: FilterDefaultInput,
): BasicField<unknown, "ReadWrite", "this">;
export function readWrite(t: QueryTermInput) {
  return makeField(t).readWrite();
}

export function readOnly<T>(
  t: FieldDefaultInput<T>,
): BasicField<T, "ReadOnly", "this">;
export function readOnly<T>(
  t: FilterDefaultInput,
): BasicField<T, "ReadOnly", "this">;
export function readOnly(
  t: FilterDefaultInput,
): BasicField<unknown, "ReadOnly", "this">;
export function readOnly(t: QueryTermInput) {
  return makeField(t).readOnly();
}

export function writeOnly<T>(
  t: FieldDefaultInput<T>,
): BasicField<T, "WriteOnly", "this">;
export function writeOnly<T>(
  t: FilterDefaultInput,
): BasicField<T, "WriteOnly", "this">;
export function writeOnly(
  t: FilterDefaultInput,
): BasicField<unknown, "WriteOnly", "this">;
export function writeOnly(t: QueryTermInput) {
  return makeField(t).writeOnly();
}

export function noAccess<T>(
  t: FieldDefaultInput<T>,
): BasicField<T, "NoAccess", "this">;
export function noAccess<T>(
  t: FilterDefaultInput,
): BasicField<T, "NoAccess", "this">;
export function noAccess(
  t: FilterDefaultInput,
): BasicField<unknown, "NoAccess", "this">;
export function noAccess(t: QueryTermInput) {
  return makeField(t).noAccess();
}

export function defaultAccess<T>(
  t: FieldDefaultInput<T>,
): BasicField<T, "DefaultAccess", "this">;
export function defaultAccess<T>(
  t: FilterDefaultInput,
): BasicField<T, "DefaultAccess", "this">;
export function defaultAccess(
  t: FilterDefaultInput,
): BasicField<unknown, "DefaultAccess", "this">;
export function defaultAccess(t: QueryTermInput) {
  return makeField(t);
}

export function not(t: QueryTermInput): NotTerm<"this">;
export function not<S extends SourceType>(t: BasicFilter<S>): NotTerm<S>;
export function not(t: QueryTermInput | BasicFilter<SourceType>): AnyNotTerm {
  if (isQueryTermInput(t)) return new NotTerm(filter(t));
  return new NotTerm(t);
}

export function optional<T>(
  t: FieldDefaultInput<T>,
): OptionalTerm<T | undefined, "DefaultAccess", "this">;
export function optional<T>(
  t: FilterDefaultInput,
): OptionalTerm<T | undefined, "DefaultAccess", "this">;
export function optional(
  t: FilterDefaultInput,
): OptionalTerm<unknown, "DefaultAccess", "this">;
export function optional<
  T,
  A extends OptionalAccessTypes,
  S extends SourceType,
>(t: BasicField<T, A, S>): OptionalTerm<T, A, S>;
export function optional(
  t: QueryTermInput | BasicField<unknown, OptionalAccessTypes, SourceType>,
): AnyOptionalTerm {
  if (isBasicField(t)) return new OptionalTerm(t.data);
  if (isBasicFilter(t)) throw new Error("optional terms cannot be filters");

  return new OptionalTerm(makeFieldData(t));
}

export function dependent(t: QueryTermInput) {
  return new DependentTerm(
    new BasicTermHolder(
      mapStringInputs(t),
      "ReadWrite",
      mapSourceStringInput("$this"),
      "this",
    ),
  );
}

export function oneOf<
  T1 extends OneOfInput | QueryTermInput,
  Ts extends (OneOfInput | QueryTermInput)[],
>(t1: T1, ...ts: Ts) {
  if (t1 === undefined) throw new Error("oneOf needs at least one input");

  return new OneOfTerm<MapToOneOfParts<[T1, ...Ts]>>(
    mapToOneOfTerms([t1, ...ts]),
  );
}

function mapToOneOfTerms<Ts extends (OneOfInput | QueryTermInput)[]>(
  ts: Ts,
): MapToOneOfParts<Ts> {
  return ts.map((t) =>
    isBasicField(t) ? t : makeField(t),
  ) as MapToOneOfParts<Ts>;
}

type MapToOneOfParts<Ts extends (AnyBasicField | QueryTermInput)[]> = {
  [Index in keyof Ts]: TermType<Ts[Index]>;
};

type TermType<T extends AnyBasicField | QueryTermInput> =
  T extends FieldDefaultInput<infer Type>
    ? DefaultField<Type>
    : T extends FilterDefaultInput
      ? DefaultField<undefined>
      : T;

export function equals(
  lhs: Variable | VariableString<string>,
  rhs: Entity | string | Variable,
) {
  return new EqualsOperator(collapseLhs(lhs), collapseRhs(rhs));
}

export function nequals(
  lhs: Variable | VariableString<string>,
  rhs: Entity | string | Variable,
) {
  return new NotEqualsOperator(collapseLhs(lhs), collapseRhs(rhs));
}

function collapseLhs(v: Variable | VariableString<string>): Variable {
  if (isVariable(v)) return v;
  return variableFromString(v);
}

function collapseRhs(
  rhs: Entity | string | Variable,
): Entity | Variable | string {
  if (isEntity(rhs)) return rhs;
  if (isVariable(rhs)) return rhs;
  if (isVariableString(rhs)) return variableFromString(rhs);
  return rhs;
}

export function nameSubstring(
  lhs: Variable | VariableString<string>,
  rhs: string,
) {
  return new NameSubstringOperator(collapseLhs(lhs), rhs);
}

export function and<Ts extends QueryTermInput[]>(...ts: Ts) {
  return new AndTerm(ts.map((t) => filter(t)));
}
export function or<Ts extends QueryTermInput[]>(...ts: Ts) {
  return new OrTerm(ts.map((t) => filter(t)));
}

export function andFrom(typelist: Entity) {
  return new AndFromTerm(typelist);
}
export function orFrom(typelist: Entity) {
  return new OrFromTerm(typelist);
}
export function notFrom(typelist: Entity) {
  return new NotFromTerm(typelist);
}

export function notScope<Ts extends (Filter<SourceType> | QueryTermInput)[]>(
  ...ts: Ts
) {
  return new NotScopeTerm(
    ts.map((input) => (isQueryTermInput(input) ? makeFilter(input) : input)),
  );
}
