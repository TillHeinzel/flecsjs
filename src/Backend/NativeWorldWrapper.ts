export class NativeWorldWrapper<M extends FlecsModule = FlecsModule> {
  protected backend: BackendWorld;
  protected mainModule: M;
  private deleted = false;

  constructor(mainModule: M) {
    this.mainModule = mainModule;
    this.backend = new mainModule.World();
    // The registry must not reference `this`, so it only holds the native handle.
    finalizer.register(this, this.backend, this);
  }

  /** Runs a native function of the wasm image against this world. */
  callNative(name: NativeFunctionName<M>): boolean {
    const getAddress = this.mainModule[name] as unknown as () => number;
    return this.backend.callNative(getAddress());
  }

  /** Frees the native world. Optional: `using world = new World()` or garbage collection also do it. */
  delete() {
    if (this.deleted) return;
    this.deleted = true;
    finalizer.unregister(this);
    this.backend.delete();
  }

  [Symbol.dispose]() {
    this.delete();
  }
}

export interface BackendWorld {
  delete(): void;
  progress(deltaTimeMs: number): boolean;
  explorerRequest(method: string, request: string, body: string): string;
  registerStringComponent(name: string): boolean;
  callNative(fn: number): boolean;
  entity(path: string): string;
  tag(path: string): string;
  lookup(path: string): string;
  component(name: string, defaultJson: string): string;
  enterModule(name: string): string;
  leaveModule(previousScope: string): void;
  pair(first: string, second: string): string;
  name(id: string): string;
  same(a: string, b: string): boolean;
  pairHasData(id: string): boolean;
  idHasData(id: string): boolean;
  isPair(id: string): boolean;
  add(entity: string, id: string): boolean;
  remove(entity: string, id: string): boolean;
  has(entity: string, id: string): boolean;
  owns(entity: string, id: string): boolean;
  set(entity: string, id: string, value: string): boolean;
  get(entity: string, id: string): string;
  alive(id: string): boolean;
  destruct(id: string): boolean;
  clear(id: string): boolean;
  setName(id: string, name: string): string;
  path(id: string): string;
  enable(id: string, enabled: boolean): boolean;
  enableId(entity: string, id: string, enabled: boolean): boolean;
  parent(id: string): string;
  children(id: string): string;
  targets(entity: string, relationship: string): string;
  type(id: string): string;
  toJson(): string;
  fromJson(json: string): boolean;
  queryCreate(
    identifier: string,
    expression: string,
    cacheKind: number,
  ): boolean;
  queryIter(identifier: string): number;
  queryIterSetVar(pointer: number, name: string, entity: string): boolean;
  queryIterNext(pointer: number): number;
  queryIterFini(pointer: number): boolean;
  queryTermField(identifier: string, termIndex: number): number;
  queryIterCount(pointer: number): number;
  queryIterGetEntityId(pointer: number, row: number): string;
  queryIterGetVar(pointer: number, name: string): string;
  queryIterSource(pointer: number, field: number, row: number): string;
  queryIterMatchedId(pointer: number, field: number, row: number): string;
  queryIterFieldIsSet(pointer: number, field: number, row: number): number;
  getQueryValueAsJson(pointer: number, field: number, row: number): string;
  setQueryValueFromJson(
    pointer: number,
    field: number,
    row: number,
    json: string,
  ): boolean;
}

/** The part of a wasm image's module that flecsjs relies on. */
export interface FlecsModule {
  World: new () => BackendWorld;
}

/** Names of the module's exports that return the address of a native `bool(flecs::world&)` function. */
export type NativeFunctionName<M> = {
  [K in keyof M]: M[K] extends () => number ? K : never;
}[keyof M] &
  string;

// Safety net: frees native worlds that were dropped without being disposed.
const finalizer = new FinalizationRegistry<BackendWorld>((backend) =>
  backend.delete(),
);
