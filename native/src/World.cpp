#include <emscripten/bind.h>

#include "flecs.h"

#include <cstdint>
#include <cstdlib>
#include <cctype>
#include <memory>
#include <sstream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

namespace {

class World {
 public:
  World() : restServer(ecs_rest_server_init(world, nullptr)) {
    world.import<flecs::stats>();

        world.component<std::string>()
        .opaque(flecs::String) // Opaque type that maps to string
            .serialize([](const flecs::serializer *s, const std::string *data) {
                const char *str = data->c_str();
                return s->value(flecs::String, &str); // Forward to serializer
            })
            .assign_string([](std::string* data, const char *value) {
                *data = value; // Assign new value to std::string
            });

    world.entity("wrapper::builtin").add(flecs::Module);
    definitionTag = world.entity("wrapper::builtin::Definition").id();
    excludeTag = world.entity("wrapper::builtin::DontSerializeComponentValues").id();
  }

  ~World() {
    while (!queryIterators.empty()) {
      auto& it = queryIterators.back();
      if (it->query) ecs_iter_fini(it.get());
      queryIterators.pop_back();
    }
    for (const auto& [identifier, query] : queries) {
      ecs_query_fini(query);
    }
    if (restServer != nullptr) ecs_rest_server_fini(restServer);
  }

  World(const World&) = delete;
  World& operator=(const World&) = delete;

  std::string explorerRequest(const std::string& method,
                              const std::string& request,
                              const std::string& body) {
    ecs_http_reply_t reply = ECS_HTTP_REPLY_INIT;
    ecs_http_server_request(restServer, method.c_str(), request.c_str(),
                            body.empty() ? nullptr : body.c_str(), &reply);

    char* raw = ecs_strbuf_get(&reply.body);
    std::string result;
    if (raw != nullptr) {
      result = raw;
      ecs_os_free(raw);
    } else if (reply.code != 200) {
      result = "{\"error\": \"bad request\", \"status\": " +
               std::to_string(reply.code) + "}";
    }
    return result;
  }

  bool registerStringComponent(const std::string& name) {
    auto component = world.component(name.c_str(), ".", ".");
    component.add(flecs::CanToggle);
    component.add(definitionTag);
    component.member<std::string>("value");
    stringComponents.insert(component.id());
    return true;
  }

  bool progress(double deltaTime) { return world.progress(static_cast<float>(deltaTime)); }

  std::string entity(const std::string& path) {
    if (!path.empty() && path[0] == '#') return path;
    return id(world.entity(path.c_str(), ".", ".").id());
  }

  std::string tag(const std::string& path) {
    auto result = world.entity(path.c_str(), ".", ".");
    result.add(definitionTag);
    return id(result.id());
  }

  std::string lookup(const std::string& path) {
    auto e = world.lookup(path.c_str(), ".", ".");
    return e ? id(e.id()) : "";
  }

  std::string component(const std::string& name, const std::string& defaultJson) {
    registerStringComponent(name);
    auto component = world.lookup(name.c_str(), ".", ".").id();
    componentDefaults[component] = defaultJson;
    return id(component);
  }

  std::string enterModule(const std::string& name) {
    auto previous = ecs_set_scope(world.c_ptr(), 0);
    auto module = world.entity(name.c_str(), ".", ".");
    module.add(flecs::Module);
    ecs_set_scope(world.c_ptr(), module.id());
    return id(previous);
  }

  void leaveModule(const std::string& previousScope) {
    ecs_set_scope(world.c_ptr(), previousScope.empty() ? 0 : resolveId(previousScope));
  }

  std::string pair(const std::string& first, const std::string& second) {
    return first + "|" + second;
  }

  std::string name(const std::string& value) {
    auto i = resolveId(value);
    if (isPair(value)) {
      auto p = splitPair(value);
      return "(" + name(p[0]) + ", " + name(p[1]) + ")";
    }
    if (!i || !ecs_is_alive(world.c_ptr(), i)) return "";
    const char* n = ecs_get_name(world.c_ptr(), i);
    return n ? n : "";
  }

  bool same(const std::string& a, const std::string& b) {
    return resolveValue(a) == resolveValue(b);
  }

  bool pairHasData(const std::string& value) {
    return isPair(value) && idHasData(value);
  }

  bool idHasData(const std::string& value) {
    auto component = resolveValue(value);
    return component && ecs_id_is_valid(world.c_ptr(), component) &&
           ecs_get_typeid(world.c_ptr(), component) != 0;
  }

  bool isPairValue(const std::string& value) { return isPair(value); }

  bool add(const std::string& entityValue, const std::string& value) {
    ecs_add_id(world.c_ptr(), resolveId(entityValue), resolveValue(value));
    return true;
  }
  bool remove(const std::string& entityValue, const std::string& value) {
    ecs_remove_id(world.c_ptr(), resolveId(entityValue), resolveValue(value));
    return true;
  }
  bool has(const std::string& entityValue, const std::string& value) {
    auto entity = resolveId(entityValue);
    auto component = resolveValue(value);
    if (!ecs_has_id(world.c_ptr(), entity, component)) return false;
    return value.find('*') != std::string::npos ||
           ecs_is_enabled_id(world.c_ptr(), entity, component);
  }
  bool owns(const std::string& entityValue, const std::string& value) {
    return ecs_owns_id(world.c_ptr(), resolveId(entityValue), resolveValue(value));
  }
  bool set(const std::string& entityValue, const std::string& value, const std::string& json) {
    auto component = resolveValue(value);
    if (component == ecs_id(EcsParent)) {
      auto marker = json.find("\"__entity\":\"");
      if (marker != std::string::npos) {
        auto start = marker + 12;
        auto end = json.find('"', start);
        EcsParent parent{resolveId(json.substr(start, end - start))};
        ecs_set_id(world.c_ptr(), resolveId(entityValue), component,
                   sizeof(EcsParent), &parent);
        return true;
      }
    }
    std::string data = json;
    ecs_set_id(world.c_ptr(), resolveId(entityValue), component,
               sizeof(std::string), &data);
    return true;
  }
  std::string get(const std::string& entityValue, const std::string& value) {
    auto component = resolveValue(value);
    auto ptr = ecs_get_id(world.c_ptr(), resolveId(entityValue), component);
    if (!ptr) return "";
    return stringValue(ecs_get_typeid(world.c_ptr(), component),
                       *static_cast<const std::string*>(ptr));
  }
  bool alive(const std::string& value) {
    return ecs_is_alive(world.c_ptr(), resolveId(value));
  }
  bool destruct(const std::string& value) {
    ecs_delete(world.c_ptr(), resolveId(value));
    return true;
  }
  bool clear(const std::string& value) {
    ecs_clear(world.c_ptr(), resolveId(value));
    return true;
  }
  std::string setName(const std::string& value, const std::string& newName) {
    auto i = resolveId(value);
    auto existing = world.lookup(newName.c_str(), ".", ".");
    if (existing && existing.id() != i) return id(i);
    ecs_set_name(world.c_ptr(), i, newName.c_str());
    return id(i);
  }
  std::string path(const std::string& value) {
    char* result = ecs_get_path_w_sep(world.c_ptr(), 0, resolveId(value), ".", nullptr);
    std::string path = result ? result : "";
    if (result) ecs_os_free(result);
    return path;
  }
  bool enable(const std::string& value, bool enabled) {
    ecs_enable(world.c_ptr(), resolveId(value), enabled);
    return true;
  }
  bool enableId(const std::string& entityValue, const std::string& value, bool enabled) {
    ecs_enable_id(world.c_ptr(), resolveId(entityValue), resolveValue(value), enabled);
    return true;
  }
  std::string parent(const std::string& value) {
    return id(ecs_get_target(world.c_ptr(), resolveId(value), EcsChildOf, 0));
  }
  std::string children(const std::string& value) {
    std::vector<std::string> result;
    auto parent = value.empty() ? 0 : resolveId(value);
    ecs_iter_t it = ecs_each_id(world.c_ptr(), ecs_pair(EcsChildOf, parent));
    while (ecs_iter_next(&it)) {
      for (int i = 0; i < it.count; i++) result.push_back(id(it.entities[i]));
    }
    ecs_iter_fini(&it);
    return strings(result);
  }
  std::string targets(const std::string& entityValue, const std::string& relationship) {
    std::vector<std::string> result;
    auto rel = resolveId(relationship);
    for (int i = 0;; i++) {
      auto target = ecs_get_target(world.c_ptr(), resolveId(entityValue), rel, i);
      if (!target) break;
      result.push_back(id(target));
    }
    return strings(result);
  }
  std::string type(const std::string& value) {
    std::vector<std::string> result;
    auto t = ecs_get_type(world.c_ptr(), resolveId(value));
    for (int i = 0; i < t->count; i++) result.push_back(id(t->array[i]));
    return strings(result);
  }
  std::string toJson() {
    if (!ecs_is_alive(world.c_ptr(), definitionTag) ||
        !ecs_is_alive(world.c_ptr(), excludeTag)) return "";
    if (ecs_lookup_path_w_sep(world.c_ptr(), 0,
          "::wrapper::builtin::DontSerializeComponentValues", "::", "::",
          false) != excludeTag) return "";
    ecs_query_desc_t queryDesc = {};
    queryDesc.terms[0].id = ecs_pair(EcsChildOf, EcsFlecs);
    queryDesc.terms[0].oper = EcsNot;
    queryDesc.terms[0].src.id = EcsSelf | EcsUp;
    queryDesc.terms[1].id = EcsModule;
    queryDesc.terms[1].oper = EcsNot;
    queryDesc.terms[1].src.id = EcsSelf | EcsUp;
    queryDesc.terms[2].id = definitionTag;
    queryDesc.terms[2].oper = EcsNot;
    queryDesc.flags = EcsQueryMatchDisabled | EcsQueryMatchPrefab;
    auto* query = ecs_query_init(world.c_ptr(), &queryDesc);
    if (!query) return "";

    auto it = ecs_query_iter(world.c_ptr(), query);
    ecs_iter_to_json_desc_t desc = {};
    desc.serialize_table = true;
    desc.serialize_full_paths = true;
    desc.serialize_entity_ids = true;
    desc.serialize_values = true;
    desc.serialize_parents_before_children = true;
    desc.component_filter = &serializeComponent;
    char* json = ecs_iter_to_json(&it, &desc);
    ecs_query_fini(query);
    if (!json) return "";
    std::string result(json);
    ecs_os_free(json);
    return result;
  }
  bool fromJson(const std::string& json) {
    ecs_from_json_desc_t desc = {};
    const char* end = ecs_world_from_json(world.c_ptr(), json.c_str(), &desc);
    if (!end) return false;
    while (*end && std::isspace(static_cast<unsigned char>(*end))) ++end;
    return *end == '\0';
  }

  bool queryCreate(const std::string& identifier,
                   const std::string& expression,
                   int cacheKind) {
    if (identifier.empty() || queries.contains(identifier)) return false;
    if (cacheKind < EcsQueryCacheDefault ||
        cacheKind > EcsQueryCacheNone) return false;

#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Waddress-of-temporary"
    ecs_query_t* query = ecs_query(world.c_ptr(), {
      .terms = {},
      .expr = expression.c_str(),
      .cache_kind = static_cast<ecs_query_cache_kind_t>(cacheKind),
    });
#pragma clang diagnostic pop
    if (query == nullptr) return false;

    queries.emplace(identifier, query);
    return true;
  }

  uintptr_t queryIter(const std::string& identifier) {
    auto query = queries.find(identifier);
    if (query == queries.end()) return 0;

    auto it = std::make_unique<ecs_iter_t>(
        ecs_query_iter(world.c_ptr(), query->second));
    auto pointer = reinterpret_cast<uintptr_t>(it.get());
    queryIterators.push_back(std::move(it));
    return pointer;
  }

  // Only valid before the first queryIterNext of the iterator.
  bool queryIterSetVar(uintptr_t pointer, const std::string& name,
                       const std::string& entityValue) {
    if (queryIterators.empty() ||
        reinterpret_cast<uintptr_t>(queryIterators.back().get()) != pointer) {
      return false;
    }
    auto* it = queryIterators.back().get();
    const char* varName = name.c_str();
    if (*varName == '$') ++varName;
    int index = ecs_query_find_var(it->query, varName);
    auto entity = resolveId(entityValue);
    if (index < 0 || !entity || !ecs_is_alive(world.c_ptr(), entity)) return false;
    ecs_iter_set_var(it, index, entity);
    return true;
  }

  int queryIterNext(uintptr_t pointer) {
    if (queryIterators.empty() ||
        reinterpret_cast<uintptr_t>(queryIterators.back().get()) != pointer ||
        !queryIterators.back()->query) {
      return -1;
    }
    return ecs_query_next(queryIterators.back().get()) ? 1 : 0;
  }

  bool queryIterFini(uintptr_t pointer) {
    if (queryIterators.empty() ||
        reinterpret_cast<uintptr_t>(queryIterators.back().get()) != pointer) {
      return false;
    }
    auto& it = queryIterators.back();
    if (it->query) ecs_iter_fini(it.get());
    queryIterators.pop_back();
    return true;
  }

  int queryTermField(const std::string& identifier, int termIndex) {
    auto query = queries.find(identifier);
    if (query == queries.end() || termIndex < 0 ||
        termIndex >= query->second->term_count) return -1;
    return query->second->terms[termIndex].field_index;
  }

  int queryIterCount(uintptr_t pointer) {
    auto* it = activeIterator(pointer);
    return it ? it->count : -1;
  }

  std::string queryIterGetEntityId(uintptr_t pointer, int row) {
    auto* it = activeIterator(pointer);
    if (!it || row < 0 || row >= it->count || !it->entities) return "";
    return id(it->entities[row]);
  }

  std::string queryIterGetVar(uintptr_t pointer, const std::string& name) {
    auto* it = activeIterator(pointer);
    if (!it) return "";
    const char* varName = name.c_str();
    if (*varName == '$') ++varName;
    int index = ecs_query_find_var(it->query, varName);
    if (index < 0) return "";
    auto value = ecs_iter_get_var(it, index);
    return value == EcsWildcard ? "" : id(value);
  }

  std::string queryIterSource(uintptr_t pointer, int field, int row) {
    auto* it = activeField(pointer, field, row);
    if (!it) return "";
    auto source = ecs_field_src(it, field);
    if (!source && it->entities && row < it->count) source = it->entities[row];
    return id(source);
  }

  std::string queryIterMatchedId(uintptr_t pointer, int field, int row) {
    auto* it = activeField(pointer, field, row);
    if (!it) return "";
    auto value = ecs_field_id(it, field);
    if (ecs_id_is_pair(value)) {
      return id(ecs_pair_first(world.c_ptr(), value)) + "|" +
          id(ecs_pair_second(world.c_ptr(), value));
    }
    return id(value);
  }

  int queryIterFieldIsSet(uintptr_t pointer, int field, int row) {
    auto* it = activeField(pointer, field, row);
    return it ? (ecs_field_is_set(it, field) ? 1 : 0) : -1;
  }

  std::string getQueryValueAsJson(uintptr_t pointer, int field, int row) {
    auto* it = activeField(pointer, field, row);
    if (!it || !ecs_field_is_set(it, field)) return "";
    auto type = ecs_get_typeid(world.c_ptr(), ecs_field_id(it, field));
    void* value = queryFieldValue(it, field, row);
    if (!type || !value) return "";
    if (stringComponents.contains(type)) {
      return stringValue(type, *static_cast<std::string*>(value));
    }
    char* json = ecs_ptr_to_json(world.c_ptr(), type, value);
    if (!json) return "";
    std::string result(json);
    ecs_os_free(json);
    return result;
  }

  bool setQueryValueFromJson(uintptr_t pointer, int field, int row,
                             const std::string& json) {
    auto* it = activeField(pointer, field, row);
    if (!it || !ecs_field_is_set(it, field)) return false;
    auto type = ecs_get_typeid(world.c_ptr(), ecs_field_id(it, field));
    void* value = queryFieldValue(it, field, row);
    if (!type || !value) return false;
    if (stringComponents.contains(type)) {
      *static_cast<std::string*>(value) = json;
      return true;
    }
    return ecs_ptr_from_json(world.c_ptr(), type, value, json.c_str(), nullptr) != nullptr;
  }

  // `fn` is the address of a `bool(flecs::world&)` function in the same wasm
  // image, as handed out by the image's own bindings.
  bool callNative(uintptr_t fn) {
    return reinterpret_cast<bool (*)(flecs::world&)>(fn)(world);
  }

 private:
  static bool serializeComponent(const ecs_world_t* world, ecs_entity_t component) {
    const auto marker = ecs_lookup_path_w_sep(
        world, 0, "::wrapper::builtin::DontSerializeComponentValues", "::", "::", false);
    const auto type = ecs_get_typeid(world, component);
    return !type || !ecs_has_id(world, type, marker);
  }

  ecs_iter_t* activeIterator(uintptr_t pointer) {
    if (queryIterators.empty() ||
        reinterpret_cast<uintptr_t>(queryIterators.back().get()) != pointer) return nullptr;
    auto* it = queryIterators.back().get();
    return it->query && (it->flags & EcsIterIsValid) ? it : nullptr;
  }

  ecs_iter_t* activeField(uintptr_t pointer, int field, int row) {
    auto* it = activeIterator(pointer);
    if (!it || field < 0 || field >= it->field_count ||
        row < 0 || (it->count ? row >= it->count : row != 0)) return nullptr;
    return it;
  }

  void* queryFieldValue(ecs_iter_t* it, int field, int row) {
    size_t size = ecs_field_size(it, field);
    if (!size) {
      // The field has no static type (e.g. a variable or wildcard matched the
      // component), so look up the value of the matched id on the source.
      auto source = ecs_field_src(it, field);
      if (!source && it->entities && row < it->count) source = it->entities[row];
      return source
          ? ecs_get_mut_id(world.c_ptr(), source, ecs_field_id(it, field))
          : nullptr;
    }
    if (it->row_fields & (1ull << field)) {
      return ecs_field_at_w_size(it, size, field, row);
    }
    auto* base = static_cast<char*>(ecs_field_w_size(it, size, field));
    return base ? base + (ecs_field_is_self(it, field) ? row * size : 0) : nullptr;
  }

  // Components added without a value (e.g. through `With`) hold an empty string.
  std::string stringValue(ecs_entity_t component, const std::string& value) {
    if (!value.empty()) return value;
    auto fallback = componentDefaults.find(component);
    return fallback == componentDefaults.end() ? "" : fallback->second;
  }

  static std::string id(ecs_entity_t value) {
    return value ? "#" + std::to_string(value) : "";
  }
  static bool isPair(const std::string& value) {
    return value.find('|') != std::string::npos;
  }
  static std::vector<std::string> splitPair(const std::string& value) {
    auto pos = value.find('|');
    if (pos == std::string::npos) return {};
    return {value.substr(0, pos), value.substr(pos + 1)};
  }
  ecs_entity_t resolveId(const std::string& value) {
    if (value == "*") return EcsWildcard;
    if (value == "flecs.core.ChildOf") return EcsChildOf;
    if (value == "flecs.core.Disabled") return EcsDisabled;
    if (value == "flecs.core.Parent") return ecs_id(EcsParent);
    if (!value.empty() && value[0] == '#') return std::stoull(value.substr(1));
    return world.lookup(value.c_str(), ".", ".").id();
  }
  ecs_id_t resolveValue(const std::string& value) {
    if (isPair(value)) {
      auto p = splitPair(value);
      return ecs_pair(resolveId(p[0]), resolveId(p[1]));
    }
    return resolveId(value);
  }
  static std::string strings(const std::vector<std::string>& values) {
    std::string result = "[";
    for (size_t i = 0; i < values.size(); i++) {
      if (i) result += ",";
      result += "\"" + values[i] + "\"";
    }
    return result + "]";
  }

  flecs::world world;
  ecs_http_server_t* restServer;
  ecs_entity_t definitionTag;
  ecs_entity_t excludeTag;
  std::unordered_map<std::string, ecs_query_t*> queries;
  std::unordered_set<ecs_entity_t> stringComponents;
  std::unordered_map<ecs_entity_t, std::string> componentDefaults;
  std::vector<std::unique_ptr<ecs_iter_t>> queryIterators;
};

}  // namespace

EMSCRIPTEN_BINDINGS(flecsjs) {
  emscripten::class_<World>("World")
      .constructor<>()
      .function("explorerRequest", &World::explorerRequest)
      .function("registerStringComponent", &World::registerStringComponent)
      .function("callNative", &World::callNative)
      .function("progress", &World::progress)
      .function("entity", &World::entity)
      .function("tag", &World::tag)
      .function("lookup", &World::lookup)
      .function("component", &World::component)
      .function("enterModule", &World::enterModule)
      .function("leaveModule", &World::leaveModule)
      .function("pair", &World::pair)
      .function("name", &World::name)
      .function("same", &World::same)
      .function("pairHasData", &World::pairHasData)
      .function("idHasData", &World::idHasData)
      .function("isPair", &World::isPairValue)
      .function("add", &World::add)
      .function("remove", &World::remove)
      .function("has", &World::has)
      .function("owns", &World::owns)
      .function("set", &World::set)
      .function("get", &World::get)
      .function("alive", &World::alive)
      .function("destruct", &World::destruct)
      .function("clear", &World::clear)
      .function("setName", &World::setName)
      .function("path", &World::path)
      .function("enable", &World::enable)
      .function("enableId", &World::enableId)
      .function("parent", &World::parent)
      .function("children", &World::children)
      .function("targets", &World::targets)
      .function("type", &World::type)
      .function("toJson", &World::toJson)
      .function("fromJson", &World::fromJson)
      .function("queryCreate", &World::queryCreate)
      .function("queryIter", &World::queryIter)
      .function("queryIterSetVar", &World::queryIterSetVar)
      .function("queryIterNext", &World::queryIterNext)
      .function("queryIterFini", &World::queryIterFini)
      .function("queryTermField", &World::queryTermField)
      .function("queryIterCount", &World::queryIterCount)
      .function("queryIterGetEntityId", &World::queryIterGetEntityId)
      .function("queryIterGetVar", &World::queryIterGetVar)
      .function("queryIterSource", &World::queryIterSource)
      .function("queryIterMatchedId", &World::queryIterMatchedId)
      .function("queryIterFieldIsSet", &World::queryIterFieldIsSet)
      .function("getQueryValueAsJson", &World::getQueryValueAsJson)
      .function("setQueryValueFromJson", &World::setQueryValueFromJson);
}
