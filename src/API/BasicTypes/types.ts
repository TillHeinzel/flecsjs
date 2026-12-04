import { z } from "zod";
import { Component, Entity, Tag } from "./Entity";
import { Pair } from "./Pair";
import { Wildcard } from "./Wildcard";

export type AnyComponent = Component<z.ZodType>;

export type AnySingleId = Entity | AnyComponent;

export type AnyPairIdObjectWithoutData = Pair<Entity, Entity>;

export type AnyPairIdObjectWithData<T> =
  | Pair<Component<T>, Entity>
  | Pair<Entity, Component<T>>
  | Pair<Component<T>, Component<unknown>>;

export type AnyPairIdObject =
  | AnyPairIdObjectWithoutData
  | AnyPairIdObjectWithData<unknown>;

export type AnyImplicitPairId =
  | [Entity, Entity]
  | [Entity, Component<unknown>]
  | [Component<unknown>, Entity]
  | [Component<unknown>, Component<unknown>];

export type AnyPairId = AnyPairIdObject | AnyImplicitPairId;

export type AnyIdObject = Tag | Component<unknown> | AnyPairIdObject;

export type Id = AnyIdObject;

export type AnyIdObjectWithData<T> =
  | Component<T>
  | Pair<Component<T>, Entity>
  | Pair<Entity, Component<T>>
  | Pair<Component<T>, Component<unknown>>;

export type AnyId = AnySingleId | AnyPairId;

export type AnyTypedId<T> =
  | AnyIdObjectWithData<T>
  | [Component<T>, Entity]
  | [Entity, Component<T>]
  | [Component<T>, Component<unknown>];

export type AnyIdWithExternals =
  | AnyId
  | [AnySingleId, string]
  | AnyUntypedIdWithExternals
  | AnyTypedIdWithExternals<unknown>;

export type AnyUntypedIdWithExternals =
  | Entity
  | string
  | [string, AnySingleId]
  | [string, string];

export type AnyTypedIdWithExternals<T> = AnyTypedId<T> | [Component<T>, string];

export type AnySingleIndex = Entity | AnyComponent | Wildcard;

export type AnyPairIndexObject =
  | Pair<Entity, Entity>
  | Pair<Component<unknown>, Entity>
  | Pair<Entity, Component<unknown>>
  | Pair<Component<unknown>, Component<unknown>>
  | Pair<Wildcard, Wildcard>
  | Pair<Entity, Wildcard>
  | Pair<Wildcard, Entity>
  | Pair<Component<unknown>, Wildcard>
  | Pair<Wildcard, Component<unknown>>;

export type AnyImplicitPairIndex =
  | AnyImplicitPairId
  | [Entity, Wildcard]
  | [Component<unknown>, Wildcard]
  | [Wildcard, Wildcard]
  | [Wildcard, Entity]
  | [Wildcard, Component<unknown>];

export type AnyPairIndex = AnyPairIndexObject | AnyImplicitPairIndex;

export type AnyIndexObject = AnySingleIndex | AnyPairIndexObject;

export type AnyIndex = AnySingleIndex | AnyPairIndex;

export type AnyIndexWithExternals =
  | AnyIndex
  | string
  | [AnySingleIndex, string]
  | [string, AnySingleIndex]
  | [string, string];
