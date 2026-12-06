#include <emscripten/bind.h>

#include "flecs.h"

#include <cstdint>
#include <cstdlib>
#include <sstream>
#include <string>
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
  }

  ~World() {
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
    auto component = world.component(name.c_str());
    component.add(flecs::CanToggle);
    component.member<std::string>("value");

    return true;
  }

  bool progress(double deltaTime) { return world.progress(static_cast<float>(deltaTime)); }

  std::string entity(const std::string& path) {
    if (!path.empty() && path[0] == '#') return path;
    return id(world.entity(path.c_str()).id());
  }

  std::string lookup(const std::string& path) {
    auto e = world.lookup(path.c_str());
    return e ? id(e.id()) : "";
  }

  std::string component(const std::string& name) {
    registerStringComponent(name);
    return id(world.lookup(name.c_str()).id());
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
    return resolveId(a) == resolveId(b);
  }

  bool pairHasData(const std::string& value) {
    auto p = splitPair(value);
    return p.size() == 2 && hasData(resolveId(p[0])) || p.size() == 2 && hasData(resolveId(p[1]));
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
    auto ptr = ecs_get_id(world.c_ptr(), resolveId(entityValue), resolveValue(value));
    return ptr ? *static_cast<const std::string*>(ptr) : "";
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
    auto existing = world.lookup(newName.c_str());
    if (existing && existing.id() != i) return id(i);
    ecs_set_name(world.c_ptr(), i, newName.c_str());
    return id(i);
  }
  std::string path(const std::string& value) {
    char* result = ecs_get_path_w_sep(world.c_ptr(), 0, resolveId(value), "::", "::");
    std::string path = result ? result : "";
    if (result) ecs_os_free(result);
    if (path.rfind("::", 0) == 0) path.erase(0, 2);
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
    return world.to_json().c_str();
  }
  bool fromJson(const std::string& json) {
    ecs_from_json_desc_t desc = {};
    return ecs_world_from_json(world.c_ptr(), json.c_str(), &desc) != nullptr;
  }

  // `fn` is the address of a `bool(flecs::world&)` function in the same wasm
  // image, as handed out by the image's own bindings.
  bool callNative(uintptr_t fn) {
    return reinterpret_cast<bool (*)(flecs::world&)>(fn)(world);
  }

 private:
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
    return world.lookup(value.c_str()).id();
  }
  ecs_id_t resolveValue(const std::string& value) {
    if (isPair(value)) {
      auto p = splitPair(value);
      return ecs_pair(resolveId(p[0]), resolveId(p[1]));
    }
    return resolveId(value);
  }
  bool hasData(ecs_entity_t value) {
    auto info = ecs_get_type_info(world.c_ptr(), value);
    return info && info->size != 0;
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
      .function("lookup", &World::lookup)
      .function("component", &World::component)
      .function("pair", &World::pair)
      .function("name", &World::name)
      .function("same", &World::same)
      .function("pairHasData", &World::pairHasData)
      .function("isPair", &World::isPairValue)
      .function("add", &World::add)
      .function("remove", &World::remove)
      .function("has", &World::has)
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
      .function("fromJson", &World::fromJson);
}
