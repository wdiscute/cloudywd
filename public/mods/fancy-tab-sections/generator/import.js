/*
 * Reads a Java class (or just the FancyTabSections calls) back into the tab generator's state.
 * It only understands the ways of writing a tab that java.js can write, plus the common variations.
 * Anything else is kept as Java code where the generator has a place for it, and listed in the notes otherwise.
 */
(function () {
  "use strict";

  var D = window.FTS_DATA, J = window.FTSJava;
  var CONST_RE = /^[A-Z][A-Z0-9_]*$/;

  // 1.20.1 has its own names for some enchantments
  var ENCHANTMENT_IDS = {}, OLD_ENCHANTMENT_IDS = {}, TAG_IDS = {};
  D.enchantments.forEach(function (e) {
    if (e[1]) ENCHANTMENT_IDS[e[1]] = e[0];
    if (e[3]) OLD_ENCHANTMENT_IDS[e[3]] = e[0];
  });
  Object.keys(D.tags).forEach(function (t) { if (D.tags[t][0]) TAG_IDS[D.tags[t][0]] = t; });

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  // =====================================================================
  // Java
  // =====================================================================

  function tokenize(src) {
    var re = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|0[xX][\da-fA-F_]+[lL]?|\d[\d_]*(?:\.\d+)?[fFdDlL]?|[A-Za-z_$][\w$]*|->|::|\S/g;
    var out = [], m;
    while ((m = re.exec(src))) {
      if (/^\/[\/*]/.test(m[0])) continue;
      out.push({ t: m[0], at: m.index, end: m.index + m[0].length, ident: /^[A-Za-z_$]/.test(m[0]) });
    }
    // where each bracket closes
    var stack = [];
    out.forEach(function (k, i) {
      if (k.t === "(" || k.t === "{" || k.t === "[") stack.push(i);
      else if ((k.t === ")" || k.t === "}" || k.t === "]") && stack.length) { var o = stack.pop(); out[o].close = i; k.open = o; }
    });
    return out;
  }

  // o has { lang, version, newSection, freshTab, item }. Returns { mod, tabs: [{ id, tab, sections, notes, hasCode }], notes }.
  function parse(src, o) {
    src = src.replace(/\r\n?/g, "\n").replace(/\t/g, "    ");
    var T = tokenize(src), lang = o.lang || {}, notes = [], refs = {}, vars = {};
    var i;

    function text(a, b) { return a < b ? src.slice(T[a].at, T[b - 1].end) : ""; }
    // without spaces or comments, to compare code
    function flat(a, b) { return T.slice(a, b).map(function (k) { return k.t; }).join(" "); }
    // code to keep as it is, without the indentation of the line it starts in
    function raw(a, b) {
      var start = src.lastIndexOf("\n", T[a].at) + 1, indent = /^ */.exec(src.slice(start))[0].length;
      return text(a, b).split("\n").map(function (l, n) { return n ? l.replace(new RegExp("^ {0," + indent + "}"), "") : l; }).join("\n");
    }
    function line(a) { return src.slice(0, T[a].at).split("\n").length; }
    function skipped(what, a) { notes.push(what + " on line " + line(a)); }

    // Splits [a, b) at every separator which isn't inside brackets
    function split(a, b, sep) {
      var out = [], from = a;
      for (var k = a; k < b; k++) {
        if (T[k].close) k = T[k].close;
        else if (T[k].t === sep) { out.push([from, k]); from = k + 1; }
      }
      if (from < b) out.push([from, b]);
      return out;
    }
    function generics(k, b) { // the token after a <...>
      for (var depth = 0; k < b; k++) {
        if (T[k].t === "<") depth++;
        if (T[k].t === ">" && !--depth) return k + 1;
      }
      return b;
    }
    // A.b(c).new D(e)::f as a list of { name, args, isNew, ref, a, b }, or null if it's anything more complex
    function chain(r) {
      var k = r[0], b = r[1], out = [];
      while (k < b && T[k].t === "(" && T[k].close === b - 1) { k++; b--; }
      while (k < b) {
        var seg = { a: k, args: null };
        if (out.length) {
          if (T[k].t !== "." && T[k].t !== "::") return null;
          seg.ref = T[k].t === "::";
          k++;
          if (k < b && T[k].t === "<") k = generics(k, b);
        } else if (T[k].t === "new") {
          seg.isNew = true;
          k++;
          // the class can have its full name
          while (k + 2 < b && T[k].ident && T[k + 1].t === "." && T[k + 2].ident) k += 2;
        }
        if (k >= b || !T[k].ident) return null;
        seg.name = T[k++].t;
        if (seg.isNew && k < b && T[k].t === "<") k = generics(k, b);
        if (k < b && T[k].t === "(") {
          if (!T[k].close) return null;
          seg.args = split(k + 1, T[k].close, ",");
          k = T[k].close + 1;
        } else if (seg.isNew) return null;
        seg.b = k;
        out.push(seg);
      }
      return out.length ? out : null;
    }
    // { body: range, block, param }
    function lambda(r) {
      var a = r[0], arrow, param = null;
      if (T[a].t === "(" && T[a].close) {
        arrow = T[a].close + 1;
        if (T[a].close > a + 1) param = T[T[a].close - 1].t;
      } else { arrow = a + 1; param = T[a].t; }
      if (arrow + 1 >= r[1] || T[arrow].t !== "->") return null;
      var block = T[arrow + 1].t === "{";
      return { param: param, block: block, body: block ? [arrow + 2, T[arrow + 1].close] : [arrow + 1, r[1]] };
    }

    // =====================================================================
    // Variables and constants of the class
    // =====================================================================

    for (i = 2; i < T.length - 1; i++) {
      if (T[i].t !== "=" || T[i + 1].t === "=" || !T[i - 1].ident || !(T[i - 2].ident || T[i - 2].t === ">" || T[i - 2].t === "]")) continue;
      var end = split(i + 1, T.length, ";")[0];
      if (!end) continue;
      if (!has(vars, T[i - 1].t)) vars[T[i - 1].t] = [];
      vars[T[i - 1].t].push({ at: i, r: end, calls: [] });
    }
    // Methods can have variables with the same name, so it's the last one before the place which uses it
    function declared(name, at) {
      if (!has(vars, name)) return null;
      return vars[name].filter(function (v) { return v.at < at; }).pop() || vars[name][0];
    }
    // section.setSomething(...) after it was made
    for (i = 1; i < T.length - 1; i++) {
      if (!has(vars, T[i].t) || T[i + 1].t !== "." || !/[;{}]/.test(T[i - 1].t)) continue;
      var stmt = split(i, T.length, ";")[0], calls = stmt && chain(stmt);
      var on = declared(T[i].t, i);
      if (calls && calls[1].args) on.calls = on.calls.concat(calls.slice(1));
    }
    // A variable's value, for a range which is only its name (or Class.NAME)
    var depth = 0;
    function variable(r, read) {
      var name = T[r[1] - 1].t;
      if (!T[r[0]].ident || !has(vars, name) || !(r[1] - r[0] === 1 || (r[1] - r[0] === 3 && T[r[0] + 1].t === "."))) return null;
      if (depth > 8) return null;
      depth++;
      try { return read(declared(name, r[0]).r); } finally { depth--; }
    }

    function string(r) {
      var out = "", ok = split(r[0], r[1], "+").every(function (p) {
        var t = T[p[0]].t;
        if (p[1] - p[0] === 1 && t.charAt(0) === '"' && t.slice(0, 3) !== '"""') {
          try { out += JSON.parse(t.replace(/\\'/g, "'").replace(/\\s/g, " ").replace(/\\0/g, "\\u0000")); return true; } catch (e) { return false; }
        }
        var v = variable(p, string);
        if (v === null) return false;
        out += v;
        return true;
      });
      return ok && r[0] < r[1] ? out : null;
    }
    function number(r) {
      var a = r[0], sign = 1;
      if (T[a].t === "-") { sign = -1; a++; }
      if (r[1] - a === 1 && /^\d/.test(T[a].t)) {
        var t = T[a].t.replace(/_/g, ""), hex = /^0x/i.test(t);
        var n = hex ? parseInt(t, 16) : parseFloat(t);
        return Math.floor(n) === n ? sign * n : null;
      }
      return variable(r, number);
    }
    function bool(r) {
      var t = T[r[0]].t;
      if (r[1] - r[0] === 1 && (t === "true" || t === "false")) return t === "true";
      return variable(r, bool);
    }
    function argb(r) {
      var n = number(r);
      return n === null ? null : ("0000000" + (n >>> 0).toString(16)).slice(-8).toUpperCase();
    }

    // =====================================================================
    // The class
    // =====================================================================

    var pkg = /(?:^|\n)\s*package\s+([\w.]+)\s*;/.exec(src);
    var imports = [];
    src.replace(/(?:^|\n)\s*import\s+(static\s+)?([\w.$]+(?:\.\*)?)\s*;/g, function (m, st, name) { imports.push((st ? "static " : "") + name); return m; });
    var cls = null;
    for (i = 0; i < T.length - 1 && !cls; i++)
      if (/^(class|interface|enum|record)$/.test(T[i].t) && T[i + 1].ident && (!i || T[i - 1].t !== ".")) cls = T[i + 1].t;

    // The mod id is only in the class when it has its own rl(...). Otherwise it's in the lang keys of the
    // sections, or guessed from the class with the rl(...)
    var modId = null, guessed = null;
    var inKey = /"(?:section|itemGroup)\.([a-z][a-z0-9_]*)\./.exec(src + "\n" + JSON.stringify(lang));
    for (i = 0; i < T.length; i++) {
      if (/^(fromNamespaceAndPath|ResourceLocation|Identifier)$/.test(T[i].t) && T[i + 1] && T[i + 1].t === "(" && T[i + 1].close && !modId) {
        var parts = split(i + 2, T[i + 1].close, ",");
        // a path which isn't a plain text is the argument of rl(...)
        if (parts.length === 2 && string(parts[1]) === null) modId = string(parts[0]);
      }
      if (/^(rl|MOD_?ID)$/.test(T[i].t) && i > 1 && T[i - 1].t === "." && T[i - 2].ident && !guessed)
        guessed = T[i - 2].t.replace(/([a-z\d])([A-Z])/g, "$1_$2").toLowerCase();
    }
    if (!modId && inKey && inKey[1] !== "minecraft") modId = inKey[1];
    if (!modId && guessed) notes.push("The mod id isn't in the class, so " + guessed + " is a guess");

    var version = o.version, vi = J.VERSIONS.indexOf(version);
    if (/net\.minecraftforge|new ResourceLocation\s*\(/.test(src)) version = "1.20.1";
    else if (/\bResourceLocation\b/.test(src)) version = "1.21.1";
    else if (/\bIdentifier\b|\(\s*_\s*\)\s*->/.test(src)) version = vi >= 2 ? version : J.VERSIONS[J.VERSIONS.length - 1];
    else if (/net\.neoforged/.test(src) && vi === 0) version = "1.21.1";
    var forge = version === "1.20.1";

    // =====================================================================
    // Ids, items and tags
    // =====================================================================

    function own(ns, path) { return ns === null || ns === modId ? path : ns + ":" + path; }
    function id(r) {
      if (!r || r[0] >= r[1]) return null;
      var c = chain(r), v = variable(r, id);
      if (v !== null) return v;
      if (!c) return null;
      var l = c[c.length - 1], args = l.args;
      if (!args || !args.length) {
        for (var n = 0; n < c.length - 1; n++)
          if (c[n].name === "CreativeModeTabs") return "minecraft:" + c[n + 1].name.toLowerCase();
        // MY_TAB.getId()
        if (args && c.length > 1 && /^(getId|getKey|location|identifier)$/.test(l.name)) return id([r[0], c[c.length - 2].b]);
        return null;
      }
      if (l.name === "registerCreativeModeTab") return id(args[1]);
      var a = string(args[0]);
      if (l.name === "register") return a;
      if (args.length === 1) {
        if (a === null) return null;
        if (l.name === "withDefaultNamespace") return "minecraft:" + a;
        if (a.indexOf(":") >= 0) return own(a.slice(0, a.indexOf(":")), a.slice(a.indexOf(":") + 1));
        // new ResourceLocation("stone") is vanilla's, rl("stone") is the mod's
        return l.isNew || /^(parse|tryParse|of)$/.test(l.name) ? "minecraft:" + a : a;
      }
      var b = string(args[1]);
      return args.length === 2 && b !== null && /^(fromNamespaceAndPath|ResourceLocation|Identifier|tryBuild)$/.test(l.name) ? own(a, b) : null;
    }

    // An item's id from its constant, like Items.DIAMOND or ModItems.RUBY
    function itemOf(c) {
      while (c.length > 2 && /^(get|asItem|value)$/.test(c[c.length - 1].name) && !(c[c.length - 1].args || []).length) c = c.slice(0, -1);
      var l = c[c.length - 1];
      if (c.length === 3 && /^(BuiltInRegistries|ForgeRegistries)$/.test(c[0].name) && /^ITEMS?$/.test(c[1].name) && l.args && l.args.length === 1) {
        var full = id(l.args[0]);
        return full;
      }
      if (c.length < 2 || c.some(function (s) { return s.args; }) || !CONST_RE.test(l.name)) return null;
      var from = c[c.length - 2].name, path = l.name.toLowerCase();
      if (from === "Items" || from === "Blocks") return path === "air" || has(J.ITEMS, path) ? "minecraft:" + path : null;
      // a whole registry
      if (/(^|_)(REGISTRY|ITEMS|BLOCKS)$/.test(l.name)) return null;
      if (path.toUpperCase().replace(/[^A-Z0-9]+/g, "_") !== l.name || (has(refs, path) && refs[path] !== from)) return null;
      refs[path] = from;
      return path;
    }
    function entry(itemId, count) {
      if (itemId === null || count === null) return null;
      if (itemId === "minecraft:air") return { type: "air" };
      var e = o.item(itemId);
      e.count = count;
      return e;
    }
    // new ItemStack(...), Items.X.getDefaultInstance() and similar
    function stack(r) {
      var c = chain(r);
      if (!c) return null;
      var l = c[c.length - 1], args = l.args || [];
      if (c.length === 1 && l.isNew && l.name === "ItemStack" && args.length && args.length < 3) {
        var inner = chain(args[0]);
        return inner && entry(itemOf(inner), args[1] ? number(args[1]) : 1);
      }
      if (c.length === 2 && c[0].name === "ItemStack" && l.name === "EMPTY") return { type: "air" };
      if (/^(getDefaultInstance|toStack)$/.test(l.name)) return entry(itemOf(c.slice(0, -1)), args.length ? number(args[0]) : 1);
      if (l.name === "copyWithCount" && args.length === 1) {
        var s = stack([r[0], c[c.length - 2].b]);
        if (s && s.type === "item") s.count = number(args[0]);
        return s && s.count !== null ? s : null;
      }
      return entry(itemOf(c), 1);
    }
    function enchantment(r) {
      var c = chain(r);
      if (!c) return null;
      var l = c[c.length - 1];
      if (c.length === 2 && c[0].name === "Enchantments") {
        var names = forge ? OLD_ENCHANTMENT_IDS : ENCHANTMENT_IDS;
        return has(names, l.name) ? "minecraft:" + names[l.name] : null;
      }
      if (c.length === 2 && c[0].name === "ResourceKey" && l.args && l.args.length === 2) return id(l.args[1]);
      if (c.length === 3 && c[1].name === "ENCHANTMENT" && l.args && l.args.length === 1) return id(l.args[0]);
      return l.args && l.args.length === 1 && /^(holderOrThrow|getHolderOrThrow|getOrThrow)$/.test(l.name) ? enchantment(l.args[0]) : null;
    }

    // Stacks made by a block of code which only creates them, changes them and returns them
    function block(r) {
      var made = {}, out = null;
      var ok = split(r[0], r[1], ";").every(function (st) {
        if (out) return false;
        var a = st[0], b = st[1];
        if (T[a].t === "return") { out = returned([a + 1, b], made); return !!out; }
        if (T[a].ident && b - a > 3 && T[a + 1].ident && T[a + 2].t === "=") {
          var s = stack([a + 3, b]);
          if (!s || s.type !== "item") return false;
          made[T[a + 1].t] = s;
          return true;
        }
        var c = chain(st), l = c && c[1], args = l && l.args;
        if (!args || c.length !== 2) return false;
        if (c[0].name === "EnchantedBookItem" && l.name === "addEnchantment" && args.length === 2) {
          var inst = chain(args[1]), book = made[T[args[0][0]].t];
          return !!inst && !!book && inst[0].name === "EnchantmentInstance" && inst[0].args.length === 2 && enchant(book, inst[0].args[0], inst[0].args[1]);
        }
        var on = has(made, c[0].name) && made[c[0].name];
        if (!on) return false;
        if (l.name === "enchant" && args.length === 2) return enchant(on, args[0], args[1]);
        var n = args.length === 1 ? number(args[0]) : null;
        if (n === null || !/^(setCount|setDamageValue)$/.test(l.name)) return false;
        on[l.name === "setCount" ? "count" : "damage"] = n;
        return true;
      });
      return ok ? out : null;
    }
    function enchant(s, e, level) {
      var x = { id: enchantment(e), level: number(level) };
      s.enchants.push(x);
      return x.id !== null && x.level !== null;
    }
    // One stack or a List.of(...) of them, as a list of entries
    function returned(r, made) {
      function one(p) { return p[1] - p[0] === 1 && made && has(made, T[p[0]].t) ? made[T[p[0]].t] : stack(p); }
      var c = chain(r);
      if (c && c.length === 2 && /^(List|Arrays)$/.test(c[0].name) && /^(of|asList)$/.test(c[1].name) && c[1].args) {
        var all = c[1].args.map(one);
        return all.every(Boolean) ? all : null;
      }
      var s = one(r);
      return s && [s];
    }
    function supplied(r) {
      var l = lambda(r);
      if (!l) return returned(r);
      if (!l.block) return returned(l.body);
      return block(l.body);
    }
    // The id of an icon, which can't have a count or anything else
    function icon(r) {
      var s = supplied(r);
      return s && s.length === 1 && s[0].type === "item" && s[0].count === 1 && !s[0].damage && !s[0].enchants.length ? s[0].id : null;
    }

    function tag(r) {
      var c = chain(r);
      if (!c) return null;
      var l = c[c.length - 1];
      if (c.length === 2 && c[0].name === "ItemTags" && !l.args) return has(TAG_IDS, l.name) ? "minecraft:" + TAG_IDS[l.name] : null;
      if (c.length === 2 && l.name === "create" && l.args && (c[0].name === "TagKey" || c[0].name === "ItemTags")) {
        if (c[0].name === "TagKey" && !/^Registries \. ITEM$/.test(flat(l.args[0][0], l.args[0][1]))) return null;
        return id(l.args[l.args.length - 1]);
      }
      return variable(r, tag);
    }
    // registry -> every item in a tag, how it's done without addItemTag
    var TAG_LAMBDA = /^(?:return )?\w+ \. lookup(?:OrThrow)? \( Registries \. ITEM \) (?:\. map \( \w+ -> \w+ )?\. get \( .*? \) \. map \( (\w+) -> \1 \. stream \( \) \. map \( (\w+) -> \2 \. value \( \) \. getDefaultInstance \( \) \) \. toList \( \) \) \. orElse \( List \. of \( \) \)(?: \) \. orElseGet \( List :: of \))?(?: ;)?$/;
    function lambdaTag(r) {
      var l = lambda(r);
      if (!l || !TAG_LAMBDA.test(flat(l.body[0], l.body[1]))) return null;
      for (var k = l.body[0]; k < l.body[1]; k++)
        if (T[k].t === "get" && T[k + 1].t === "(") return tag([k + 2, T[k + 1].close]);
      return null;
    }

    // The entries of an add(...) or addItemTag(...), or null if it can only be kept as code
    function added(call, inSlot) {
      if (!call.args || call.args.length !== 1) return null;
      var r = call.args[0], t;
      if (call.name === "addItemTag") return (t = tag(r)) !== null ? [{ type: "tag", id: t }] : null;
      if (call.name !== "add") return null;
      if ((t = lambdaTag(r)) !== null) return [{ type: "tag", id: t }];
      var c = chain(r), l = lambda(r);
      if (c && c[0].isNew && c[0].name === "ExpandableSlot") return inSlot ? null : slot(c);
      if (c && c.length === 2 && c[1].name === "ITEMS" && !c[1].args) return [{ type: "register", cls: c[0].name, code: raw(call.a, call.b) }];
      var all = forge && l && /^(\w+) \. ITEMS \. getEntries \( \) \. stream \( \) \. map \( (\w+) -> \2 \. get \( \) \. getDefaultInstance \( \) \) \. toList \( \)$/.exec(flat(l.body[0], l.body[1]));
      if (all) return [{ type: "register", cls: all[1], code: raw(call.a, call.b) }];
      return supplied(r);
    }
    function slot(c) {
      var s = { type: "slot", title: "", icon: "", items: [] }, args = c[0].args;
      if (args.length !== 1 || !(s.items = conglomerate(args[0], true))) return null;
      return c.slice(1).every(function (call) {
        var a = call.args && call.args[0];
        if (!a) return false;
        if (call.name === "setIcon") { s.icon = icon(a); return s.icon !== null; }
        if (call.name !== "setTitle") return false;
        var t = title(a);
        if (!t) return false;
        s.title = t.text !== undefined ? t.text : has(lang, t.key) ? String(lang[t.key]) : J.pretty(t.key.split(".").pop());
        return true;
      }) ? [s] : null;
    }
    function codeEntry(call) { return { type: "code", code: raw(call.a, call.b) }; }
    // ConglomerateOfItems.create()... or a list of items
    function conglomerate(r, inSlot) {
      var c = chain(r);
      if (!c) return null;
      if (c.length < 2 || c[0].name !== "ConglomerateOfItems") return returned(r) || variable(r, function (v) { return conglomerate(v, inSlot); });
      var out = [];
      c.slice(2).forEach(function (call) { out = out.concat(added(call, inSlot) || codeEntry(call)); });
      return out;
    }

    // { text } or { key }
    function title(r) {
      var s = string(r), c = chain(r);
      if (s !== null) return { text: s };
      if (!c || c.length !== 2 || c[0].name !== "Component" || !c[1].args) return null;
      if (c[1].name === "empty") return { empty: true };
      if (c[1].args.length !== 1) return null;
      s = string(c[1].args[0]);
      if (s === null) return null;
      return c[1].name === "literal" ? { text: s } : c[1].name === "translatable" ? { key: s } : null;
    }

    // =====================================================================
    // Sections
    // =====================================================================

    var KINDS = { SectionColored: "colored", SectionTextured: "textured", SectionAnimatedTextured: "animated" };
    // The setters which match each argument of the constructors, by how many arguments there are
    var CONSTRUCTORS = {
      colored: { 5: ["setTitle", "setBannerColor", "setTextColor", "setItems"],
        7: ["setTitle", "setBannerColor", "setTextColor", "setTextShadow", "setCollapsible", "setItems"],
        10: ["setTitle", "setBannerColor", "setTextColor", "setTextOutline", "setTextShadow", "setCollapsible", "setHorizontalSize", "setVerticalSize", "setItems"] },
      textured: { 5: ["setTitle", "setTextureRaw", "setTextColor", "setItems"],
        6: ["setTitle", "setTextColor", "setTextShadow", "setCollapsible", "setItems"],
        7: ["setTitle", "setTextureRaw", "setTextColor", "setTextShadow", "setCollapsible", "setItems"] },
      animated: { 8: ["setTitle", "setFrames", "setFrameTimeInMS", "setTextColor", "setTextShadow", "setCollapsible", "setItems"] }
    };
    var BOOLS = { setRenderTitle: "showTitle", setCentered: "centered", setTextShadow: "shadow", setSticky: "sticky", setCollapsible: "collapsible",
      setCollapsedByDefault: "collapsed", setShowInIndex: "inIndex" };
    var COLORS = { setTextColor: "textColor", setTextOutline: "outline", setBannerColor: "banner", setBannerBorderColor: "border" };
    var SIZES = { setHorizontalSize: "w", setVerticalSize: "h", setOffsetX: "x", setOffsetY: "y", setTextureOffsetX: "x", setTextureOffsetY: "y" };

    function customSize(s) {
      if (s.size === "inside") { s.w = 160; s.h = 16; s.x = 1; s.y = 1; }
      s.size = "custom";
    }
    // Returns false when the value can't be shown in the generator
    function set(s, name, args) {
      var a = args[0], v;
      if (has(BOOLS, name)) { if ((v = bool(a)) === null) return false; s[BOOLS[name]] = v; return true; }
      if (has(COLORS, name)) {
        if ((v = argb(a)) === null) return false;
        // no alpha means no outline
        s[COLORS[name]] = name === "setTextOutline" && v.slice(0, 2) === "00" ? null : v;
        if (name === "setBannerColor") s.border = null;
        return true;
      }
      if (has(SIZES, name)) { if ((v = number(a)) === null) return false; customSize(s); s[SIZES[name]] = v; return true; }
      switch (name) {
        case "setTextureInsideRow": s.size = "inside"; return true;
        case "setTextureOffset": case "setTitleOffset":
          var x = number(a), y = args[1] ? number(args[1]) : null;
          if (x === null || y === null) return false;
          if (name === "setTitleOffset") { s.titleX = x; s.titleY = y; } else { customSize(s); s.x = x; s.y = y; }
          return true;
        case "setFrames": case "setFrameTimeInMS":
          if ((v = number(a)) === null) return false;
          s[name === "setFrames" ? "frames" : "ms"] = Math.max(1, v);
          return true;
        case "setTexture": case "setTextureRaw":
          if ((v = id(a)) === null) return false;
          s.texMode = name === "setTexture" ? "shared" : "raw";
          s.texPath = v;
          return true;
        case "setDisplayItem": if ((v = icon(a)) === null) return false; s.icon = v; return true;
        case "setItems": if (!(v = conglomerate(a, false))) return false; s.items = v; return true;
        case "setTitle":
          var t = title(a), p = J.parseId(s.id, modId || guessed || "");
          if (!t) return false;
          if (t.empty) { s.showTitle = false; return false; }
          if (t.key !== undefined) {
            if (has(lang, t.key)) s.title = String(lang[t.key]);
            // any other key has to stay in the code
            return t.key === "section." + p.ns + "." + p.path;
          }
          s.title = t.text;
          s.literal = true;
          return true;
        case "setOnRenderConsumer": return effect(s, a);
      }
      return false;
    }
    function effect(s, r) {
      var l = lambda(r);
      if (!l) return false;
      var code = flat(l.body[0], l.body[1]).replace(/ ;$/, ""), m;
      var hue = "( Color . HSBtoRGB ( ( System . currentTimeMillis ( ) % 5000L ) / 5000f , 1f , 1f ) )";
      if (code === l.param + " . setBannerColor " + hue) { s.effect = "rainbow_banner"; return true; }
      if (code === l.param + " . setTextColor " + hue) { s.effect = "rainbow_title"; return true; }
      m = /^\w+ \. setTitleOffset \( (- )?(\d+) \+ \( int \) \( Math \. sin \( System \. currentTimeMillis \( \) \/ 500d \) \* 20 \) , (- )?(\d+) \)$/.exec(code);
      if (m) { s.effect = "moving_title"; s.titleX = +((m[1] ? "-" : "") + m[2]); s.titleY = +((m[3] ? "-" : "") + m[4]); return true; }
      if (l.param !== "section" || l.body[0] >= l.body[1]) return false;
      s.effect = "code";
      s.effectCode = raw(l.body[0], l.body[1]) + (l.block ? "" : ";");
      return true;
    }

    function section(r) {
      var c = chain(r), more = [];
      if (c && c.length === 1 && !c[0].args) {
        var v = declared(c[0].name, r[0]);
        if (!v) return null;
        r = v.r;
        c = chain(r);
        more = v.calls;
      }
      if (!c) return null;
      var first = c[0], args = first.args, rest = c.slice(1), name = first.name;
      if (!first.isNew) {
        if (c.length < 2 || c[1].name !== "of" || !c[1].args || !has(KINDS, name)) return null;
        args = c[1].args;
        rest = c.slice(2);
      }
      var kind = has(KINDS, name) ? KINDS[name] : "custom", sid = args.length ? id(args[0]) : null;
      var setters = args.length === 1 ? [] : (CONSTRUCTORS[kind] || {})[args.length];
      if (sid === null || !setters) return null;
      var s = o.newSection(kind, sid), extra = [], p = J.parseId(sid, null);
      // sections are always under the mod's id in the generator
      if (p.ns !== null) { skipped("The section " + sid + " is now under your mod's id", r[0]); s.id = p.path; }
      if (kind === "custom") s.cls = first.isNew ? T[args[0][0] - 2].t : name;
      var key = "section." + (p.ns || modId || guessed) + "." + p.path;
      if (has(lang, key)) s.title = String(lang[key]);

      setters.forEach(function (m, n) {
        if (!set(s, m, [args[n + 1]])) extra.push("." + m + "(" + raw(args[n + 1][0], args[n + 1][1]) + ")");
      });
      rest.concat(more).forEach(function (call) {
        if (call.name === "add" || call.name === "addItemTag") s.items = s.items.concat(added(call, false) || codeEntry(call));
        else if (kind === "custom" || !call.args || !set(s, call.name, call.args)) extra.push(raw(call.a, call.b));
      });
      s.extra = extra.join("\n");
      return s;
    }

    // =====================================================================
    // Tabs
    // =====================================================================

    var tabs = [], byId = {};
    function tabFor(tid) {
      if (!has(byId, tid)) {
        byId[tid] = { id: tid, tab: o.freshTab(), sections: [] };
        // until its registration is found, it's a tab from somewhere else
        Object.assign(byId[tid].tab, { mode: "existing", existing: tid, keep: false });
        tabs.push(byId[tid]);
      }
      return byId[tid];
    }
    function register(tid, at, iconRange) {
      var t = tabFor(tid).tab, p = J.parseId(tid, null), key = "itemGroup." + (p.ns || modId || guessed) + "." + p.path;
      t.mode = "new";
      t.path = p.path;
      t.title = has(lang, key) ? String(lang[key]) : "";
      var ic = iconRange && icon(iconRange);
      if (ic) t.icon = ic; else skipped("Couldn't read the tab's icon", at);
      return t;
    }

    var TAB_BOOLS = { setShowIndex: "showIndex", setShowTitle: "showTitle", setAlignedRight: "alignedRight", setKeepOriginalItems: "keep", setShowOtherSection: "showOther" };
    var TAB_COLORS = { setIndexHighlightColor: "highlight", setIndexOutlineColor: "indexOutline", setTitleColor: "titleColor" };
    var TAB_TEX = {};
    Object.keys(J.TAB_TEXTURES).forEach(function (k) { TAB_TEX[J.TAB_TEXTURES[k].method] = k; });
    function setting(t, call) {
      var a = call.args && call.args[0], v, n = call.name;
      if (!a) return false;
      if (has(TAB_BOOLS, n)) { if ((v = bool(a)) !== null) t.tab[TAB_BOOLS[n]] = v; return v !== null; }
      if (has(TAB_COLORS, n)) { if ((v = argb(a)) !== null) t.tab[TAB_COLORS[n]] = v; return v !== null; }
      if (has(TAB_TEX, n)) { if ((v = id(a)) !== null) t.tab.tex[TAB_TEX[n]] = v; return v !== null; }
      if (n === "setTabsBefore" || n === "setTabsAfter") {
        var ids = call.args.map(id);
        t.tab[n === "setTabsBefore" ? "tabsBefore" : "tabsAfter"] = ids.filter(function (x) { return x !== null; });
        return ids.indexOf(null) < 0;
      }
      if (n !== "setOriginalSection" && n !== "setOtherSection") return false;
      if (!(v = section(a))) return false;
      v.role = n === "setOriginalSection" ? "original" : "other";
      t.sections.push(v);
      return true;
    }

    function call(name, args, at) {
      var tid = id(name === "registerCreativeModeTab" ? args[1] : args[0]);
      if (tid === null) { skipped("Couldn't read the id of the tab in " + name, at); return; }
      if (name === "registerCreativeModeTab") { register(tid, at, args[2]); return; }
      var t = tabFor(tid);
      if (name === "setTabSettings") {
        var c = args[1] && chain(args[1]), more = [];
        var v = c && c.length === 1 && declared(c[0].name, at);
        if (v) { more = v.calls; c = chain(v.r); }
        if (!c || c[0].name !== "TabSettings") { skipped("Couldn't read the tab settings", at); return; }
        c.slice(1).concat(more).forEach(function (s) { if (!setting(t, s)) skipped("Couldn't read " + s.name, s.a); });
        return;
      }
      var placed = name !== "addSection", s = args.length === (placed ? 3 : 2) && section(args[args.length - 1]);
      if (!s) { skipped("Couldn't read the section", at); return; }
      if (placed) {
        s.place = name === "addSectionBefore" ? "before" : "after";
        s.target = id(args[1]) || "";
        if (!s.target) { s.place = "end"; skipped("Couldn't read where the section goes", at); }
      }
      t.sections.push(s);
    }

    for (i = 0; i < T.length - 3; i++) {
      var open = T[i + 3];
      if (T[i].t === "FancyTabSections" && T[i + 1].t === "." && open.t === "(" && open.close &&
        /^(registerCreativeModeTab|setTabSettings|addSection|addSectionBefore|addSectionAfter)$/.test(T[i + 2].t)) {
        call(T[i + 2].t, split(i + 4, open.close, ","), i);
      }
      // a tab registered without the library's helper
      if (T[i].t === "register" && T[i + 1].t === "(" && T[i + 1].close) {
        var args = split(i + 2, T[i + 1].close, ","), l = args.length === 2 && lambda(args[1]), path = l && string(args[0]);
        if (!l || path === null || !/\bCreativeModeTab \. builder \(/.test(flat(l.body[0], l.body[1]))) continue;
        var iconAt = null, key = null;
        for (var k = l.body[0]; k < l.body[1]; k++) {
          if (T[k].t === "icon" && T[k + 1].t === "(") iconAt = [k + 2, T[k + 1].close];
          if (T[k].t === "title" && T[k + 1].t === "(") key = title([k + 2, T[k + 1].close]);
        }
        var tab = register(path, i, iconAt);
        if (key && key.text) tab.title = key.text;
        if (key && key.key && has(lang, key.key)) tab.title = String(lang[key.key]);
        notes.push("The tab " + path + " is registered with FancyTabSections now, so remove your own registration of it");
      }
    }

    // =====================================================================
    // Once everything is read
    // =====================================================================

    // the items class is the one used the most, the others are kept per item
    var uses = {}, itemsCls = null;
    Object.keys(refs).forEach(function (p) { uses[refs[p]] = (uses[refs[p]] || 0) + 1; });
    function eachItem(items, f) { items.forEach(function (e, n) { f(e, items, n); if (e.type === "slot") eachItem(e.items, f); }); }
    function everyItem(f) { tabs.forEach(function (t) { t.sections.forEach(function (s) { eachItem(s.items, f); }); }); }
    everyItem(function (e) { if (e.type === "register") uses[e.cls] = (uses[e.cls] || 0) + 1000; });
    Object.keys(uses).forEach(function (c) {
      if (/Items$/.test(c)) uses[c] += 500;
      if (!/Blocks$/.test(c) && (!itemsCls || uses[c] > uses[itemsCls])) itemsCls = c;
    });
    Object.keys(refs).forEach(function (p) { if (refs[p] === itemsCls) delete refs[p]; });
    everyItem(function (e, items, n) {
      if (e.type === "register") items[n] = e.cls === itemsCls ? { type: "register" } : { type: "code", code: e.code };
    });

    tabs.forEach(function (t) {
      if (t.tab.mode !== "new") return;
      // a new tab only has these sections, so they're put in order here
      t.sections.slice().forEach(function (s) {
        if (s.place === "end") return;
        t.sections.splice(t.sections.indexOf(s), 1);
        var at = t.sections.map(function (x) { return x.id; }).indexOf(J.parseId(s.target, null).path);
        t.sections.splice(at < 0 ? t.sections.length : at + (s.place === "after" ? 1 : 0), 0, s);
        s.place = "end";
        s.target = "";
      });
    });

    // what the code kept in each tab still needs from the class
    tabs.forEach(function (t) {
      var kept = "";
      t.notes = [];
      t.sections.forEach(function (s) {
        kept += "\n" + s.extra + "\n" + s.effectCode;
        eachItem(s.items, function (e) { if (e.type === "code") kept += "\n" + e.code; });
      });
      t.hasCode = /\S/.test(kept);

      //methods
      for (var n = 1; n < T.length - 1; n++) {
        var after = T[n + 1].t === "(" && T[n + 1].close && T[T[n + 1].close + 1];
        if (T[n].ident && T[n].t !== "rl" && (T[n - 1].ident || T[n - 1].t === ">") && T[n - 1].t !== "new" && T[n - 1].t !== "return" && after && after.t === "{" &&
          new RegExp("(^|[^.\\w])" + T[n].t.replace(/\$/g, "\\$&") + "\\s*\\(").test(kept)) t.notes.push("Your code uses " + T[n].t + "(), so copy that method over too");
      }
      //variables, like a section which changes itself
      var plain = kept.replace(/"(?:\\.|[^"\\])*"/g, '""');
      Object.keys(vars).forEach(function (v) {
        var name = v.replace(/\$/g, "\\$&");
        if (new RegExp("(^|[^.\\w])" + name + "\\s*[.,);]").test(plain) && !new RegExp("[\\w>\\]] +" + name + "\\s*[=:]|\\b" + name + "\\s*\\)?\\s*->").test(plain))
          t.notes.push("Your code uses the variable " + v + ", which isn't in the new class");
      });
    });

    var mod = { version: version, imports: imports, refs: refs };
    if (modId || guessed) mod.id = modId || guessed;
    if (pkg) mod.pkg = pkg[1];
    if (cls) mod.cls = cls;
    if (itemsCls) mod.items = itemsCls;
    return { mod: mod, tabs: tabs, notes: notes.filter(function (n, k, a) { return a.indexOf(n) === k; }) };
  }

  window.FTSImport = { parse: parse };
})();
