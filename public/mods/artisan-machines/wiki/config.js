/*
 * Artisan Machines wiki settings.
 * The wiki itself (layout, item pages, recipes, search...) is shared by every mod's wiki:
 * see /mods/wiki/wiki.js for how articles and {{item}} tags work.
 *
 * ARTICLES
 * Every article is a markdown file in /mods/artisan-machines/wiki/pages/.
 * To add one: create pages/<slug>.md and add it to "pages" below.
 *
 * ITEM DATA
 * data/ is generated from the mod's source: npm run wiki-data:artisan
 */
window.WIKI = {
  name: "Artisan Machines Wiki",
  ns: "artisan_machines",
  base: "/mods/artisan-machines/wiki/",
  home: "items",

  pages: [
    { pages: [
      { slug: "items",            title: "All Items" }
    ]},
    { section: "For Players", pages: [
      { slug: "getting-started",  title: "Getting Started" },
      { slug: "machines",         title: "Machines" },
      { slug: "upgrades",         title: "Upgrades" },
      { slug: "hoppers",          title: "Hoppers" }
    ]},
    { section: "For Developers", pages: [
      { slug: "making-a-datapack", title: "Making a Datapack" },
      { slug: "machine-recipes",  title: "Machine Recipes" },
      { slug: "modifiers",        title: "Modifiers" },
      { slug: "machine-settings", title: "Machine Settings" },
      { slug: "tapper-and-mushroom-log-data", title: "Tapper & Mushroom Log Data" },
      { slug: "hopper-fuel",      title: "Hopper Fuel" },
      { slug: "config",           title: "Config" },
      { slug: "api",              title: "API" }
    ]}
  ],

  // All Items sections. "wiki:" tags are made up by the data builder just for sorting.
  categories: [
    { id: "machines", label: "Machines", tag: "artisan_machines:machines" },
    { id: "hoppers",  label: "Hoppers",  tag: "wiki:hoppers" },
    { id: "upgrades", label: "Upgrades", tag: "wiki:upgrades" }
  ],

  // Badges on item pages that link to an article
  pageTags: [
    { page: "machines", tags: ["artisan_machines:machines"] },
    { page: "upgrades", tags: ["wiki:upgrades"] },
    { page: "hoppers",  tags: ["wiki:hoppers"] },
    { page: "tapper-and-mushroom-log-data", items: ["artisan_machines:tapper", "artisan_machines:mushroom_log"] }
  ],

  obtain: {},
  related: [
    ["artisan_machines:hopper", "artisan_machines:mini_hopper"],
    ["artisan_machines:aging_cask", "artisan_machines:ancient_cask"]
  ],
  terms: {},

  // Machine pages list every recipe made in that machine
  machineRecipes: true,
  machineRecipesNote: "These are the example recipes that come with the mod. Modpacks change them, so check JEI in game to see the recipes in the pack you're playing.",
  noRecipeText: "Artisan Machines doesn't add a crafting recipe for this. The modpack you're playing decides how to get it."
};
