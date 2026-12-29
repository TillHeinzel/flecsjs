import { Component, Entity } from "../BasicTypes/Entity";
import { Pair } from "../BasicTypes/Pair";
import { StringLookup, Variable } from "../BasicTypes/Variable";
import { Wildcard } from "../BasicTypes/Wildcard";
import { isImplicitPair } from "../BasicTypes/isType";
import type { FieldAccessType } from "../Query/MatchAccessors";
import type { SourceType } from "../Query/makeQuery";
import type { BasicTermHolder } from "./BasicTermHolder";

type SerializableTerm = {
  _getField?(): { serialize(): string };
  _getFilter?(): { serialize(): string };
};

export function serializeTerm(term: SerializableTerm): string {
  if (term._getField) return term._getField().serialize();
  if (term._getFilter) return term._getFilter().serialize();
  throw new Error("Unsupported query term");
}

export function serializeBasicTerm<A, S extends SourceType>(
  data: BasicTermHolder<A, S>,
  operator = "",
): string {
  const traversal = serializeTraversal(data);
  const pair = pairParts(data.term);
  const source = serializeReference(data.termSource);
  const hasExplicitSource = source !== "$this";
  let serialized: string;

  if (pair) {
    if (hasExplicitSource || traversal.length) {
      serialized = `${pair[0]}(${joinParts([
        hasExplicitSource ? source : undefined,
        ...traversal,
      ])}, ${pair[1]})`;
    } else {
      serialized = `(${pair[0]}, ${pair[1]})`;
    }
  } else if (hasExplicitSource || traversal.length) {
    serialized = `${serializeReference(data.term)}(${joinParts([
      hasExplicitSource ? source : undefined,
      ...traversal,
    ])})`;
  } else {
    serialized = serializeReference(data.term);
  }

  return [serializeAccess(data.accessor), operator, serialized]
    .filter(Boolean)
    .join(" ");
}

export function serializeReference(value: unknown): string {
  if (value instanceof Entity || value instanceof Component) {
    const path = value.backend.path(value.entityId);
    return path || value.entityId;
  }
  if (value instanceof Variable) return `$${value.varName}`;
  if (value instanceof StringLookup) return value.s;
  if (value instanceof Wildcard) return "*";

  const pair = pairParts(value);
  if (pair) return `(${pair[0]}, ${pair[1]})`;

  if (typeof value === "string") return value;
  throw new Error("Unsupported query term reference");
}

export function quote(value: string): string {
  return `"${value.replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
}

export function prefixOperator(serialized: string, operator: string): string {
  return serialized.replace(/^(\[[^\]]+\]\s*)?/, `$1${operator}`);
}

function pairParts(value: unknown): [string, string] | undefined {
  if (value instanceof Pair) {
    return [
      serializeReference(value.first()),
      serializeReference(value.second()),
    ];
  }
  if (isImplicitPair(value)) {
    return [serializeReference(value[0]), serializeReference(value[1])];
  }
  return undefined;
}

// The relationship follows the complete list of flags, e.g. `up|cascade ChildOf`.
function serializeTraversal<A, S extends SourceType>(
  data: BasicTermHolder<A, S>,
): string[] {
  const flags: string[] = [...data.traversalFlags];
  if (data.traversalRelationship && flags.length) {
    flags[flags.length - 1] +=
      ` ${serializeReference(data.traversalRelationship)}`;
  }
  return flags;
}

function serializeAccess(accessor: unknown): string {
  switch (accessor as FieldAccessType | "FilterOnly" | "DefaultAccess") {
    case "ReadWrite":
      return "[inout]";
    case "ReadOnly":
      return "[in]";
    case "WriteOnly":
      return "[out]";
    case "NoAccess":
      return "[none]";
    case "FilterOnly":
      return "[filter]";
    case "DefaultAccess":
      return "";
    default:
      throw new Error(`Unsupported query access type: ${String(accessor)}`);
  }
}

function joinParts(parts: Array<string | undefined>): string {
  return parts.filter((part): part is string => Boolean(part)).join("|");
}
