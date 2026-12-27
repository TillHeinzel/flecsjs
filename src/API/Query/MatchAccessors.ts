import {
  AnyIdObjectWithData,
  AnyPairIdObject,
  AnySingleId,
  Entity,
} from "../BasicTypes";

type AccessorBase<T> = {
  getSource(): Entity;
  getComponent(): AnySingleId | undefined;
  getPair(): AnyPairIdObject | undefined;

  hasGet(): this is Readable<T>;
  hasSet(): this is Writeable<T>;

  type(): FieldAccessType;
};

type Readable<T> = {
  get(): T;
};

type Writeable<T> = {
  set(t: T): void;
};

export type ReadWrite<T> = AccessorBase<T> &
  Readable<T> &
  Writeable<T> & {
    isSameAs<T>(t: AnyIdObjectWithData<T>): this is ReadWrite<T>;
  };

export type ReadOnly<T> = AccessorBase<T> &
  Readable<T> & {
    isSameAs<T>(t: AnyIdObjectWithData<T>): this is ReadOnly<T>;
  };

export type WriteOnly<T> = AccessorBase<T> &
  Writeable<T> & {
    isSameAs<T>(t: AnyIdObjectWithData<T>): this is WriteOnly<T>;
  };

export type NoAccess<T> = AccessorBase<T> & {
  isSameAs<T>(t: AnyIdObjectWithData<T>): this is NoAccess<T>;
};

export type Accessor<T> =
  | ReadWrite<T>
  | ReadOnly<T>
  | WriteOnly<T>
  | NoAccess<T>;

export type AnyAccessor = Accessor<unknown>;

export type FieldAccessType =
  | "ReadWrite"
  | "ReadOnly"
  | "WriteOnly"
  | "NoAccess";

export type AccessType = FieldAccessType | "FilterOnly";

export type MapToAccessor<A extends AccessType, Type> = A extends "FilterOnly"
  ? undefined
  : A extends "ReadWrite"
    ? ReadWrite<Type>
    : A extends "ReadOnly"
      ? ReadOnly<Type>
      : A extends "WriteOnly"
        ? WriteOnly<Type>
        : A extends "NoAccess"
          ? NoAccess<Type>
          : never;
