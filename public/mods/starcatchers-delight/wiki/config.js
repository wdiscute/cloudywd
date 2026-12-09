/*
 * Starcatcher's Delight wiki settings.
 * The wiki itself (layout, item pages, recipes, search...) is shared by every mod's wiki:
 * see /mods/wiki/wiki.js for how articles and {{item}} tags work.
 *
 * ARTICLES
 * Every article is a markdown file in /mods/starcatchers-delight/wiki/pages/.
 * To add one: create pages/<slug>.md and add it to "pages" below.
 *
 * ITEM DATA
 * data/ is generated from the mod's source: npm run wiki-data:delight
 * (fish come from E:/starcatcher, cooking mods' items from their jars in the Gradle cache)
 */
(function () {
var UNIQUE = ["cactifish_stew", "magma_fish_balls", "sludge_stew", "blossom_toast",
              "steamed_redscaled_tuna", "grilled_shroomfish", "spore_nigiri", "weather_soup"];
var FILLET_DISHES = ["hosomaki", "nigiri", "temaki", "uramaki", "fish_salad", "healthy_fish_omelette", "fish_and_chips"];
var RARITIES = ["common", "uncommon", "rare", "epic", "legendary"];

window.WIKI = {
  name: "Starcatcher's Delight Wiki",
  ns: "starcatcher_delight",
  base: "/mods/starcatchers-delight/wiki/",
  home: "items",

  pages: [
    { pages: [
      { slug: "items",           title: "All Items" }
    ]},
    { section: "For Players", pages: [
      { slug: "getting-started", title: "Getting Started" },
      { slug: "fillet-dishes",   title: "Fillet Dishes" },
      { slug: "unique-dishes",   title: "Unique Dishes" },
      { slug: "taiyaki",         title: "Taiyaki" },
      { slug: "effects",         title: "Effects" },
      { slug: "cooking-mods",    title: "Cooking Mods" }
    ]}
  ],

  // All Items sections. Fillet dishes come in every fish rarity and are listed together,
  // each dish from common to legendary.
  // The rarities below are hidden: they aren't sections, they only give each dish its rarity.
  // notFished: the rarity is the fillet's quality, so the item isn't caught by fishing.
  categories: [
    { id: "unique",    label: "Unique Dishes",  also: new RegExp("^starcatcher_delight:(" + UNIQUE.join("|") + ")$") },
    { id: "taiyaki",   label: "Taiyaki",        also: /^starcatcher_delight:[a-z_]+_taiyaki$/ },
    { id: "generic",   label: "Fillet Dishes",  also: /_(common|uncommon|rare|epic|legendary)$/ },
    { id: "common",    label: "Common",    tag: "starcatcher_delight:common_dishes",    rarity: "Common",    notFished: true, hidden: true },
    { id: "uncommon",  label: "Uncommon",  tag: "starcatcher_delight:uncommon_dishes",  rarity: "Uncommon",  notFished: true, hidden: true },
    { id: "rare",      label: "Rare",      tag: "starcatcher_delight:rare_dishes",      rarity: "Rare",      notFished: true, hidden: true },
    { id: "epic",      label: "Epic",      tag: "starcatcher_delight:epic_dishes",      rarity: "Epic",      notFished: true, hidden: true },
    { id: "legendary", label: "Legendary", tag: "starcatcher_delight:legendary_dishes", rarity: "Legendary", notFished: true, hidden: true }
  ],

  // All Items shows each dish's rarity under its name
  cardRarity: true,

  // Badges on item pages that link to an article
  pageTags: [
    { page: "fillet-dishes", tags: ["starcatcher_delight:common_dishes", "starcatcher_delight:uncommon_dishes",
                                    "starcatcher_delight:rare_dishes", "starcatcher_delight:epic_dishes", "starcatcher_delight:legendary_dishes"] },
    { page: "unique-dishes", match: new RegExp("^starcatcher_delight:(" + UNIQUE.join("|") + ")$") },
    { page: "taiyaki",       match: /^starcatcher_delight:[a-z_]+_taiyaki$/ }
  ],

  // Starcatcher's fish open their page on the Starcatcher wiki
  itemLinks: { starcatcher: "/mods/starcatcher/wiki/item/" },

  // What each recipe is made in
  recipeLabels: {
    "farmersdelight:cooking": "Cooking Pot (Farmer's Delight)",
    "farmersdelight:cutting": "Cutting Board (Farmer's Delight)",
    "farm_and_charm:pot_cooking": "Cooking Pot (Let's Do Farm & Charm)",
    "farm_and_charm:mincer": "Mincer (Let's Do Farm & Charm)",
    "kaleidoscope_cookery:pot": "Wok (Kaleidoscope Cookery)",
    "kaleidoscope_cookery:chopping_board": "Chopping Board (Kaleidoscope Cookery)"
  },
  noRecipeText: "This item has no recipe. Recipes need Farmer's Delight, Let's Do Farm & Charm or Kaleidoscope Cookery installed.",

  obtain: {},

  notes: {
    "starcatcher_delight:cactifish_stew": "Eating it pricks you for half a heart.",
    "starcatcher_delight:weather_soup": "Eating it starts a thunderstorm that lasts 5 minutes. It stacks up to 16."
  },

  // Each fillet dish links to its other rarities, and every taiyaki to the others
  related: FILLET_DISHES.concat(["starcaught_fillet"]).map(function (d) {
    return RARITIES.map(function (r) { return "starcatcher_delight:" + d + "_" + r; });
  }).concat([["sweet_berry", "glow_berry", "chocolate", "honey", "pumpkin", "watermelon", "suspicious"].map(function (t) {
    return "starcatcher_delight:" + t + "_taiyaki";
  })]),

  terms: {}
};
})();
