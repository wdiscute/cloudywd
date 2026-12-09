/*
 * wd's Selling Bin wiki settings.
 * The wiki itself (layout, item pages, recipes, search...) is shared by every mod's wiki:
 * see /mods/wiki/wiki.js for how articles and {{item}} tags work.
 *
 * ARTICLES
 * Every article is a markdown file in /mods/wds-selling-bin/wiki/pages/.
 * To add one: create pages/<slug>.md and add it to "pages" below.
 *
 * ITEM DATA
 * data/ is generated from the mod's source: npm run wiki-data:selling-bin
 */
window.WIKI = {
  name: "wd's Selling Bin Wiki",
  ns: "selling_bin",
  base: "/mods/wds-selling-bin/wiki/",
  home: "getting-started",

  pages: [
    { pages: [
      { slug: "items",              title: "All Items" }
    ]},
    { section: "For Players", pages: [
      { slug: "getting-started",    title: "Getting Started" },
      { slug: "built-in-datapacks", title: "Built-in Datapacks" }
    ]},
    { section: "For Developers", pages: [
      { slug: "making-a-datapack",  title: "Making a Datapack" },
      { slug: "sellable-items",     title: "Sellable Items" },
      { slug: "currencies",         title: "Currencies" },
      { slug: "processors",         title: "Processors" },
      { slug: "advancements",       title: "Advancements" },
      { slug: "config",             title: "Config" },
      { slug: "addon-api",          title: "Addon API" }
    ]}
  ],

  categories: [],

  // Badges on item pages that link to an article
  pageTags: [
    { page: "getting-started", items: ["selling_bin:selling_bin"] }
  ],

  obtain: {},
  related: [],
  terms: {}
};
