/*
 * Turns the tab generator's state into Java code, a lang file and the list of textures it needs.
 * No page code in here, see tab-generator.js for the editor and the preview.
 * The method names and defaults come from FancyTabSections, TabSettings and the classes in Section/.
 */
(function () {
  "use strict";

  var D = window.FTS_DATA;
  // The order matches the version bits in data.js.
  var VERSIONS = ["1.20.1", "1.21.1", "26.1.2", "26.2", "26.3", "26.4.1"];

  var ITEMS = {};
  D.items.forEach(function (it, i) { ITEMS[it[0]] = { index: i, name: it[1], consts: it[2], exists: it[3] }; });
  var ENCHANTMENTS = {};
  D.enchantments.forEach(function (e) { ENCHANTMENTS[e[0]] = e; });

  var SECTION_CLASS = { colored: "SectionColored", textured: "SectionTextured", animated: "SectionAnimatedTextured" };
  // Files each tab texture needs. "%" is the path typed for it.
  var TAB_TEXTURES = {
    button: { label: "Tab button", method: "setTexture", size: "26x32", files: ["top_selected", "top_unselected", "bottom_selected", "bottom_unselected"],
      path: function (p, f) { return "textures/gui/sprites/" + p + "_" + f + ".png"; } },
    background: { label: "Background", method: "setBackgroundTexture", size: "256x256", files: ["background"],
      path: function (p) { return p; } },
    scrollbar: { label: "Scrollbar", method: "setScrollbarTexture", size: "12x15", files: ["scrollbar"],
      path: function (p) { return "textures/gui/sprites/" + p + ".png"; } },
    index: { label: "Section Index", method: "setIndexTexture", size: "24x24",
      files: ["slot_border", "slot_border_top", "slot_border_bottom", "scroll_up", "scroll_down", "toggle_collapsed", "toggle_expanded"],
      sizes: { scroll_up: "24x8", scroll_down: "24x8", toggle_collapsed: "8x8", toggle_expanded: "8x8" },
      path: function (p, f) { return "textures/gui/" + p + "/" + f + ".png"; } }
  };

  // "axes" -> the mod's own id, "minecraft:axes" stays as it is
  function parseId(id, modId) {
    var at = String(id || "").indexOf(":");
    return at < 0 ? { ns: modId, path: String(id || "") } : { ns: id.slice(0, at), path: id.slice(at + 1) };
  }
  function slug(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""); }
  function pretty(path) {
    return String(path || "").split("/").pop().split("_").map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(" ");
  }
  function pascal(path) { return pretty(path.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+/, "")).replace(/ /g, ""); }
  function str(s) { return JSON.stringify(String(s === undefined || s === null ? "" : s)); }
  function argb(hex) { return "0x" + hex.toUpperCase(); }
  function pad(lines, n) {
    var space = new Array(n + 1).join(" ");
    return lines.map(function (l) { return l ? space + l : l; });
  }
  function rawLines(code) { return String(code || "").replace(/\t/g, "    ").replace(/\s+$/, "").split(/\r?\n/).filter(function (l, i, a) { return l.trim() || a.length > 1; }); }

  // The title of a section, as shown in game with the generated lang file
  function sectionTitle(s) { return s.title || pretty(s.id); }

  function build(state) {
    var mod = state.mod, tab, sections;
    var version = Math.max(0, VERSIONS.indexOf(mod.version)), bit = 1 << version;
    var forge = version === 0;
    var ID = version < 2 ? "ResourceLocation" : "Identifier";
    var imports = {};
    var lang = {}, files = [];
    function use(name) { imports[name] = true; }
    function useId() { use("net.minecraft.resources." + ID); return ID; }

    function rl(id) {
      var p = parseId(id, mod.id);
      if (p.ns === mod.id) return "rl(" + str(p.path) + ")";
      useId();
      if (forge) return "new ResourceLocation(" + str(p.ns) + ", " + str(p.path) + ")";
      if (p.ns === "minecraft") return ID + ".withDefaultNamespace(" + str(p.path) + ")";
      return ID + ".fromNamespaceAndPath(" + str(p.ns) + ", " + str(p.path) + ")";
    }

    function constant(path) { return path.toUpperCase().replace(/[^A-Z0-9]+/g, "_"); }
    // { code, own } for an item. own means it's the DeferredItem of the mod itself.
    function item(id) {
      var p = parseId(id, mod.id);
      if (p.ns === "minecraft" && (ITEMS[p.path] || {}).consts & bit) {
        use("net.minecraft.world.item.Items");
        return { code: "Items." + constant(p.path), plain: true };
      }
      if (p.ns === mod.id) {
        // mod.refs has the items which are in another class, like blocks
        var refs = mod.refs || {}, cls = Object.prototype.hasOwnProperty.call(refs, p.path) && refs[p.path] || mod.items;
        return { code: cls + "." + constant(p.path), plain: true, own: true };
      }
      use("net.minecraft.core.registries.BuiltInRegistries");
      return { code: "BuiltInRegistries.ITEM." + (version < 2 ? "get" : "getValue") + "(" + rl(id) + ")" };
    }
    function newStack(id, count) {
      use("net.minecraft.world.item.ItemStack");
      var it = item(id);
      return "new ItemStack(" + it.code + (it.own ? ".get()" : "") + (count > 1 ? ", " + count : "") + ")";
    }
    function enchantment(id) {
      var p = parseId(id, mod.id), known = p.ns === "minecraft" && ENCHANTMENTS[p.path];
      if (forge) {
        if (known && known[3]) { use("net.minecraft.world.item.enchantment.Enchantments"); return "Enchantments." + known[3]; }
        use("net.minecraft.core.registries.BuiltInRegistries");
        return "BuiltInRegistries.ENCHANTMENT.get(" + rl(id) + ")";
      }
      if (known && known[2] & bit) { use("net.minecraft.world.item.enchantment.Enchantments"); return "registry.holderOrThrow(Enchantments." + known[1] + ")"; }
      use("net.minecraft.resources.ResourceKey");
      use("net.minecraft.core.registries.Registries");
      return "registry.holderOrThrow(ResourceKey.create(Registries.ENCHANTMENT, " + rl(id) + "))";
    }
    function tag(id) {
      var p = parseId(id, mod.id), known = p.ns === "minecraft" && Object.prototype.hasOwnProperty.call(D.tags, p.path) && D.tags[p.path];
      if (known && known[1] & bit) { use("net.minecraft.tags.ItemTags"); return "ItemTags." + known[0]; }
      use("net.minecraft.tags.TagKey");
      use("net.minecraft.core.registries.Registries");
      return "TagKey.create(Registries.ITEM, " + rl(id) + ")";
    }

    // The .add(...) lines for a list of items
    function addItems(items, section) {
      var out = [];
      items.forEach(function (e) {
        if (e.type === "air") { use("net.minecraft.world.item.Items"); out.push(".add(Items.AIR)"); return; }
        if (e.type === "tag") { out.push(".addItemTag(" + tag(e.id) + ")"); return; }
        if (e.type === "register") {
          if (forge) out.push(".add(registry -> " + mod.items + ".ITEMS.getEntries().stream().map(o -> o.get().getDefaultInstance()).toList())");
          else out.push(".add(" + mod.items + ".ITEMS)");
          return;
        }
        if (e.type === "code") { out = out.concat(rawLines(e.code)); return; }
        if (e.type === "slot") { out = out.concat(slot(e, section)); return; }
        var enchants = (e.enchants || []).filter(function (x) { return x.id; });
        if (!e.damage && !enchants.length) {
          var it = item(e.id);
          // on 1.20.1 only a RegistryObject<Item> can be added directly, not blocks or other item classes
          out.push(it.plain && !(forge && it.own) && !(e.count > 1) ? ".add(" + it.code + ")" : ".add(() -> " + newStack(e.id, e.count) + ")");
          return;
        }
        // enchantments need the registries, except on 1.20.1
        var registry = enchants.length && !forge;
        var body = ["ItemStack stack = " + newStack(e.id, e.count) + ";"];
        if (e.damage) body.push("stack.setDamageValue(" + e.damage + ");");
        // 1.20.1 keeps a book's enchantments apart from the ones of other items
        var book = forge && parseId(e.id, mod.id).path === "enchanted_book" && enchants.length;
        if (book) { use("net.minecraft.world.item.EnchantedBookItem"); use("net.minecraft.world.item.enchantment.EnchantmentInstance"); }
        enchants.forEach(function (x) {
          if (book) body.push("EnchantedBookItem.addEnchantment(stack, new EnchantmentInstance(" + enchantment(x.id) + ", " + (x.level || 1) + "));");
          else body.push("stack.enchant(" + enchantment(x.id) + ", " + (x.level || 1) + ");");
        });
        if (registry) use("java.util.List");
        body.push(registry ? "return List.of(stack);" : "return stack;");
        out.push(".add(" + (registry ? "registry" : "()") + " ->", "{");
        out = out.concat(pad(body, 4), ["})"]);
      });
      return out;
    }
    function slot(e, section) {
      use("net.mcexpanded.fancytabsections.creativetab.ExpandableSlot");
      use("net.mcexpanded.fancytabsections.creativetab.ConglomerateOfItems");
      var inner = ["ConglomerateOfItems.create()"].concat(pad(addItems(e.items || [], null), 8));
      inner[inner.length - 1] += ")";
      var out = [".add(new ExpandableSlot("].concat(pad(inner, 8));
      if (e.icon) out.push("        .setIcon(() -> " + newStack(e.icon) + ")");
      if (e.title) {
        use("net.minecraft.network.chat.Component");
        var key = "gui." + mod.id + "." + (section ? section.id.replace(/\//g, ".") + "." : "") + (slug(e.title) || "slot");
        lang[key] = e.title;
        out.push("        .setTitle(Component.translatable(" + str(key) + "))");
      }
      out[out.length - 1] += ")";
      return out;
    }

    function onRender(s) {
      var time = "(System.currentTimeMillis() % 5000L) / 5000f";
      if (s.effect === "rainbow_banner" && s.kind === "colored") {
        use("java.awt.Color");
        return [".setOnRenderConsumer(section -> section.setBannerColor(Color.HSBtoRGB(" + time + ", 1f, 1f)))"];
      }
      if (s.effect === "rainbow_title") {
        use("java.awt.Color");
        return [".setOnRenderConsumer(section -> section.setTextColor(Color.HSBtoRGB(" + time + ", 1f, 1f)))"];
      }
      if (s.effect === "moving_title")
        return [".setOnRenderConsumer(section -> section.setTitleOffset(" + s.titleX + " + (int) (Math.sin(System.currentTimeMillis() / 500d) * 20), " + s.titleY + "))"];
      if (s.effect === "code" && s.effectCode.trim())
        return [".setOnRenderConsumer(section ->", "{"].concat(pad(rawLines(s.effectCode), 4), ["})"]);
      return [];
    }

    // new SectionColored(...) and everything chained to it
    function section(s, withItems) {
      var p = parseId(s.id, mod.id), out = [];
      var key = "section." + p.ns + "." + p.path;
      if (s.kind === "custom") {
        lang[key] = sectionTitle(s);
        if (s.extra.trim()) out = out.concat(rawLines(s.extra));
        if (withItems) out = out.concat(addItems(s.items, s));
        return ["new " + s.cls + "(" + rl(s.id) + ")"].concat(pad(out, 8));
      }

      var cls = SECTION_CLASS[s.kind];
      use("net.mcexpanded.fancytabsections.Section." + cls);
      if (s.kind === "animated") {
        out.push(".setFrames(" + s.frames + ")");
        out.push(".setFrameTimeInMS(" + s.ms + ")");
      }

      //title
      if (s.literal) out.push(".setTitle(" + str(sectionTitle(s)) + ")");
      else lang[key] = sectionTitle(s);
      if (!s.showTitle) out.push(".setRenderTitle(false)");
      if (s.centered) out.push(".setCentered(true)");
      if (s.titleX !== 5 || s.titleY !== 5) out.push(".setTitleOffset(" + s.titleX + ", " + s.titleY + ")");
      if (s.textColor && s.textColor !== "FFFFFFFF") out.push(".setTextColor(" + argb(s.textColor) + ")");
      if (s.outline) out.push(".setTextOutline(" + argb(s.outline) + ")");
      if (!s.shadow) out.push(".setTextShadow(false)");

      //banner
      if (s.kind === "colored") {
        // unless the extra code already sets it
        if (s.banner && !/\.setBannerColor\(/.test(s.extra)) out.push(".setBannerColor(" + argb(s.banner) + ")");
        if (s.border) out.push(".setBannerBorderColor(" + argb(s.border) + ")");
      } else {
        if (s.texMode === "shared") out.push(".setTexture(" + rl(s.texPath) + ")");
        if (s.texMode === "raw") out.push(".setTextureRaw(" + rl(s.texPath) + ")");
      }
      if (s.size === "inside") out.push(".setTextureInsideRow()");
      if (s.size === "custom") {
        out.push(".setHorizontalSize(" + s.w + ")", ".setVerticalSize(" + s.h + ")");
        if (s.kind === "colored") {
          if (s.x) out.push(".setOffsetX(" + s.x + ")");
          if (s.y) out.push(".setOffsetY(" + s.y + ")");
        } else if (s.x || s.y) out.push(".setTextureOffset(" + s.x + ", " + s.y + ")");
      }

      //behaviour
      if (!s.sticky) out.push(".setSticky(false)");
      if (!s.collapsible) out.push(".setCollapsible(false)");
      else if (s.collapsed) out.push(".setCollapsedByDefault(true)");
      if (!s.inIndex) out.push(".setShowInIndex(false)");
      else if (s.icon) out.push(".setDisplayItem(registry -> " + newStack(s.icon) + ")");
      out = out.concat(onRender(s));
      if (s.extra.trim()) out = out.concat(rawLines(s.extra));

      if (withItems) out = out.concat(addItems(s.items, s));

      if (s.kind !== "colored") {
        var t = bannerTexture(s, mod.id);
        files.push({ path: t.path, size: t.size, image: s.image, label: sectionTitle(s) });
      }
      return ["new " + cls + "(" + rl(s.id) + ")"].concat(pad(out, 8));
    }

    function settings() {
      var out = [], existing = tab.mode === "existing";
      if (tab.titleColor) out.push(".setTitleColor(" + argb(tab.titleColor) + ")");
      if (!tab.showTitle) out.push(".setShowTitle(false)");
      if (tab.alignedRight && !existing) out.push(".setAlignedRight(true)");
      Object.keys(TAB_TEXTURES).forEach(function (k) {
        var t = TAB_TEXTURES[k], path = tab.tex[k];
        if (!path) return;
        out.push("." + t.method + "(" + rl(path) + ")");
        var p = parseId(path, mod.id);
        t.files.forEach(function (f) {
          files.push({ path: "assets/" + p.ns + "/" + t.path(p.path, f), size: (t.sizes || {})[f] || t.size, image: tab.images[k + "/" + f], label: t.label });
        });
      });
      if (!tab.showIndex) out.push(".setShowIndex(false)");
      else {
        if (tab.highlight) out.push(".setIndexHighlightColor(" + argb(tab.highlight) + ")");
        if (tab.indexOutline) out.push(".setIndexOutlineColor(" + argb(tab.indexOutline) + ")");
      }
      if (!existing) {
        if (tab.tabsBefore.length) out.push(".setTabsBefore(" + tab.tabsBefore.map(rl).join(", ") + ")");
        if (tab.tabsAfter.length) out.push(".setTabsAfter(" + tab.tabsAfter.map(rl).join(", ") + ")");
      }
      if (existing && tab.keep) {
        out.push(".setKeepOriginalItems(true)");
        out = out.concat(roleSection("original", "setOriginalSection"));
      }
      if (!tab.showOther) out.push(".setShowOtherSection(false)");
      else out = out.concat(roleSection("other", "setOtherSection"));
      return out;
    }
    function roleSection(role, method) {
      var s = sections.filter(function (o) { return o.role === role; })[0];
      if (!s) return [];
      return ["." + method + "("].concat(pad(section(s, false), 8), [")"]);
    }

    function tabBody() {
      var body = [];
      var tabId = tab.mode === "existing" ? tab.existing : tab.path;
      body.push(useId() + " tab = " + rl(tabId) + ";", "");
      if (tab.mode !== "existing") {
        var p = parseId(tabId, mod.id), icon = item(tab.icon);
        lang["itemGroup." + p.ns + "." + p.path] = tab.title || pretty(p.path);
        body.push("//register the tab");
        // only a DeferredItem<Item> can be the icon directly, not blocks or other item classes
        body.push("FancyTabSections.registerCreativeModeTab(modEventBus, tab, " + (icon.plain && !icon.own ? icon.code : "() -> " + newStack(tab.icon)) + ");", "");
      }
      var set = settings();
      if (set.length) {
        use("net.mcexpanded.fancytabsections.TabSettings");
        body.push("//settings of the whole tab");
        body.push("FancyTabSections.setTabSettings(tab,", "        new TabSettings()");
        body = body.concat(pad(set, 16), [");", ""]);
      }

      //sections
      var normal = sections.filter(function (s) { return s.role === "normal"; });
      if (normal.length) body.push("//sections, in the order they show up");
      normal.forEach(function (s) {
        var placed = tab.mode === "existing" && s.place !== "end" && s.target;
        var call = placed ? (s.place === "before" ? "addSectionBefore" : "addSectionAfter") + "(tab, " + rl(s.target) + "," : "addSection(tab,";
        body.push("FancyTabSections." + call);
        body = body.concat(pad(section(s, true), 8), [");", ""]);
      });
      while (body.length && !body[body.length - 1]) body.pop();
      return body;
    }

    use("net.mcexpanded.fancytabsections.FancyTabSections");
    var tabs = state.tabs || [{ tab: state.tab, sections: state.sections }], methods = [], called = {};
    var body = [];
    tabs.forEach(function (t) {
      tab = t.tab;
      sections = t.sections;
      var lines = tabBody();
      if (tabs.length === 1) { body = lines; return; }
      // several tabs get a method each
      var isNew = tab.mode !== "existing", name = (isNew ? "register" : "addTo") + pascal(parseId(isNew ? tab.path : tab.existing, mod.id).path);
      for (var n = 2, base = name; called[name]; n++) name = base + n;
      called[name] = true;
      body.push(name + "(" + (isNew ? "modEventBus" : "") + ");");
      methods = methods.concat(["", "    static void " + name + "(" + (isNew ? "IEventBus modEventBus" : "") + ")", "    {"], pad(lines, 8), ["    }"]);
    });

    use(forge ? "net.minecraftforge.eventbus.api.IEventBus" : "net.neoforged.bus.api.IEventBus");
    // imports of a pasted class which its code still needs
    var code = body.concat(methods).join("\n"), known = {};
    Object.keys(imports).forEach(function (n) { known[n.split(".").pop()] = true; });
    (mod.imports || []).forEach(function (n) {
      var last = n.split(".").pop();
      if (last === "*" || (!known[last] && new RegExp("(^|[^.\\w$])" + last.replace(/\$/g, "\\$&") + "(?![\\w$])").test(code))) use(n);
    });
    var names = Object.keys(imports).sort(function (a, b) { return a < b ? -1 : 1; });
    var java = ["package " + mod.pkg + ";", ""]
      .concat(names.filter(function (n) { return n.indexOf("java.") !== 0; }).map(function (n) { return "import " + n + ";"; }));
    var std = names.filter(function (n) { return n.indexOf("java.") === 0; });
    if (std.length) java = java.concat([""], std.map(function (n) { return "import " + n + ";"; }));
    java = java.concat(["", "public class " + mod.cls, "{", "    public static void register(IEventBus modEventBus)", "    {"],
      pad(body, 8), ["    }"], methods, ["", "    static " + ID + " rl(String path)", "    {",
        "        return " + (forge ? "new ResourceLocation(" : ID + ".fromNamespaceAndPath(") + str(mod.id) + ", path);", "    }", "}", ""]);

    // two sections sharing a texture only need the file once
    var seen = {};
    files = files.filter(function (f) {
      if (seen[f.path]) { if (!seen[f.path].image) seen[f.path].image = f.image; return false; }
      return (seen[f.path] = f);
    });
    return { java: java.join("\n"), body: body.concat(methods).join("\n") + "\n", lang: lang, files: files };
  }

  // Size of one frame of a banner
  function bannerSize(s) {
    if (s.size === "inside") return { w: 160, h: 16, x: 1, y: 1 };
    if (s.size === "custom") return { w: s.w, h: s.h, x: s.x, y: s.y };
    return { w: 162, h: 18, x: 0, y: 0 };
  }
  // Where a banner's texture goes, and how big it is
  function bannerTexture(s, modId) {
    var p = parseId(s.texMode === "own" ? s.id : s.texPath, modId), b = bannerSize(s);
    return { path: "assets/" + p.ns + "/" + (s.texMode === "raw" ? p.path : "textures/gui/fancy_tab_section/" + p.path + ".png"),
      size: b.w + "x" + b.h * (s.kind === "animated" ? s.frames : 1) };
  }

  window.FTSJava = { VERSIONS: VERSIONS, ITEMS: ITEMS, ENCHANTMENTS: ENCHANTMENTS, TAB_TEXTURES: TAB_TEXTURES, build: build,
    parseId: parseId, pretty: pretty, sectionTitle: sectionTitle, bannerSize: bannerSize, bannerTexture: bannerTexture };
})();
