import { z } from "zod";
import { BackendWorld } from "./NativeWorldWrapper";

/** Thrown when the flecs REST API replies with an error. */
export class RemoteApiError extends Error {
  constructor(
    message: string,
    readonly request: string,
  ) {
    super(`${request}: ${message}`);
    this.name = "RemoteApiError";
  }
}

type Method = "GET" | "PUT" | "DELETE";
type Primitive = string | number | boolean | undefined;

const numericId = z.transform((val) => Number.parseInt(String(val)));

const idSchema = z.object({ id: numericId });

const entitySchema = z.looseObject({
  parent: z.string().optional(),
  name: z.string().optional(),
  id: numericId.optional(),
  type_info: z.record(z.string(), z.unknown()).optional(),
  tags: z.array(z.string()).optional(),
  pairs: z.record(z.string(), z.unknown()).optional(),
  inherited: z.record(z.string(), z.unknown()).optional(),
  components: z.record(z.string(), z.unknown()).optional(),
});

const querySchema = z.looseObject({
  results: z.array(z.looseObject({})).optional(),
});

export type Entity = z.infer<typeof entitySchema>;
export type QueryReply = z.infer<typeof querySchema>;

export interface GetEntityOptions {
  /** Serialize numeric entity id (adds `id`). */
  entityId?: boolean;
  /** Serialize flecs doc components. */
  doc?: boolean;
  /** Serialize full tag/pair/component paths. */
  fullPaths?: boolean;
  /** Serialize inherited components. */
  inherited?: boolean;
  /** Serialize component values. */
  values?: boolean;
  /** Serialize builtin components for parent & name. */
  builtin?: boolean;
  /** Serialize type info for components (adds `type_info`). */
  typeInfo?: boolean;
  /** Serialize which queries the entity matches. */
  matches?: boolean;
  /** Serialize active alerts for entity & children. */
  alerts?: boolean;
  /** Serialize back references for this relationship. */
  refs?: string;
}

export interface QueryOptions {
  /** Evaluate an existing, named query. */
  name?: string;
  /** Evaluate a query expression. */
  expr?: string;
  /** Bind values to query variables (named queries). */
  vars?: string;
  offset?: number;
  /** Limit the number of results (flecs default is 1000). */
  limit?: number;
  entityIds?: boolean;
  doc?: boolean;
  fullPaths?: boolean;
  inherited?: boolean;
  values?: boolean;
  builtin?: boolean;
  fields?: boolean;
  table?: boolean;
  /** Disable for a metadata-only request. */
  results?: boolean;
  typeInfo?: boolean;
  fieldInfo?: boolean;
  queryInfo?: boolean;
  queryPlan?: boolean;
  queryProfile?: boolean;
  /** Don't make the request fail on error (REST only). */
  try?: boolean;
}

export interface WorldOptions {
  /** Serialize flecs built-in modules and contents. */
  builtin?: boolean;
  /** Serialize modules and contents. */
  modules?: boolean;
}

export interface ScriptOptions {
  /** Report whether the code differs from the file on disk. */
  checkFile?: boolean;
  /** Save the code to the script's file on disk. */
  saveFile?: boolean;
  /** Don't make the request fail on parse failure (REST only). */
  try?: boolean;
}

const snakeCase = (key: string) =>
  key.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());

/** Converts a flecs path (`Sun.Earth`, with `\.` as literal dot) to a url path, like flecs.js does. */
function escapePath(path: string) {
  return path
    .replaceAll("/", "%5C%2F")
    .replaceAll("\\.", "@@")
    .replaceAll(".", "/")
    .replaceAll("@@", ".")
    .replaceAll("#", "%23");
}

function queryString(params: Record<string, Primitive>) {
  const parts = Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(
      ([key, value]) =>
        `${snakeCase(key)}=${encodeURIComponent(String(value))}`,
    );
  return parts.length ? "?" + parts.join("&") : "";
}

/** Wrapper around the flecs REST API, see https://www.flecs.dev/flecs/FlecsRemoteApi.html */
export class RemoteApi {
  constructor(private backendWorld: BackendWorld) {}

  /** Sends a request and returns the parsed JSON body, or undefined for an empty body. */
  private request(
    method: Method,
    path: string,
    params: Record<string, Primitive> = {},
    body = "",
  ): unknown {
    const request = `${method} ${path}`;
    const response = this.backendWorld.explorerRequest(
      method,
      path + queryString(params),
      body,
    );

    if (response.trim() === "") return undefined;

    let json: unknown;
    try {
      json = JSON.parse(response);
    } catch {
      throw new RemoteApiError(response.trim(), request);
    }

    if (
      typeof json === "object" &&
      json !== null &&
      !Array.isArray(json) &&
      "error" in json
    ) {
      throw new RemoteApiError(String(json.error), request);
    }

    return json;
  }

  /** Creates the entity if it doesn't exist yet, and returns its id. */
  putEntity(path: string) {
    return idSchema.parse(this.request("PUT", "/entity/" + escapePath(path)));
  }

  /** Throws if the entity does not exist. */
  getEntity(path: string, options: GetEntityOptions = {}): Entity {
    return entitySchema.parse(
      this.request("GET", "/entity/" + escapePath(path), { ...options }),
    );
  }

  deleteEntity(path: string) {
    this.request("DELETE", "/entity/" + escapePath(path));
  }

  /** Reads a component; the reply is the serialized component value. */
  getComponent(path: string, component: string): unknown {
    return this.request("GET", "/component/" + escapePath(path), {
      component,
    });
  }

  /** Adds a component, or sets its value when `value` is given. */
  putComponent(path: string, component: string, value?: unknown) {
    this.request("PUT", "/component/" + escapePath(path), {
      component,
      value: value === undefined ? undefined : JSON.stringify(value),
    });
  }

  deleteComponent(path: string, component: string) {
    this.request("DELETE", "/component/" + escapePath(path), { component });
  }

  /** Enables or disables an entity, or one of its components when `component` is given. */
  toggle(path: string, enable: boolean, component?: string) {
    this.request("PUT", "/toggle/" + escapePath(path), { enable, component });
  }

  query(options: QueryOptions): QueryReply {
    return querySchema.parse(this.request("GET", "/query", { ...options }));
  }

  /** All serializable data in the world. */
  world(options: WorldOptions = {}): QueryReply {
    return querySchema.parse(this.request("GET", "/world", { ...options }));
  }

  /** Reflection schema of a component type; undefined if the component has no reflection data. */
  typeInfo(path: string): unknown {
    return this.request("GET", "/type_info/" + escapePath(path));
  }

  /** Components and their reflection metadata. */
  components(): unknown[] {
    return z.array(z.unknown()).parse(this.request("GET", "/components"));
  }

  /** Named queries in the world. */
  queries(): unknown[] {
    return z.array(z.unknown()).parse(this.request("GET", "/queries"));
  }

  /** Information about all tables in the world. */
  tables(): unknown[] {
    return z.array(z.unknown()).parse(this.request("GET", "/tables"));
  }

  /** Aggregated world statistics. `period` is a sampling period such as `1s`, `1m`, `1h`. */
  statsWorld(options: { period?: string } = {}): Record<string, unknown> {
    return z
      .record(z.string(), z.unknown())
      .parse(this.request("GET", "/stats/world", { ...options }));
  }

  /** Aggregated pipeline and system statistics; `name` selects a pipeline (default: all systems). */
  statsPipeline(options: { period?: string; name?: string } = {}): unknown {
    return this.request("GET", "/stats/pipeline", { ...options });
  }

  /** Starts capturing deferred commands; returns the current frame. */
  commandsCapture() {
    return z
      .object({ frame: z.number() })
      .parse(this.request("GET", "/commands/capture"));
  }

  /** Captured deferred commands of one frame; requires commandsCapture() first. */
  commandsFrame(frame: number): unknown {
    return this.request("GET", "/commands/frame/" + frame);
  }

  /** Runs a server-side action, currently only `shrink_memory`. */
  action(action: "shrink_memory") {
    this.request("PUT", "/action/" + action);
  }

  /** Calls a flecs script function; argument names must match the function's parameter names. */
  call(path: string, args: Record<string, string | number | boolean> = {}) {
    return this.request("GET", "/call/" + escapePath(path), args);
  }

  /** Updates the code of the flecs script entity at `path`. */
  putScript(path: string, code: string, options: ScriptOptions = {}) {
    return this.request(
      "PUT",
      "/script/" + escapePath(path),
      { ...options },
      code,
    );
  }
}
