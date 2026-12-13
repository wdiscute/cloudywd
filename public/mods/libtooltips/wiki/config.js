/*
 * LibTooltips wiki settings.
 * The wiki itself (layout, search...) is shared by every mod's wiki: see /mods/wiki/wiki.js.
 *
 * ARTICLES
 * Every article is a markdown file in /mods/libtooltips/wiki/pages/.
 * To add one: create pages/<slug>.md and add it to "pages" below.
 *
 * LibTooltips has no items, so there is no data/ folder and no All Items page.
 */
window.WIKI = {
  name: "LibTooltips Wiki",
  ns: "libtooltips",
  base: "/mods/libtooltips/wiki/",
  home: "getting-started",

  pages: [
    { section: "For Players", pages: [
      { slug: "config",          title: "Config" }
    ]},
    { section: "For Developers", pages: [
      { slug: "getting-started", title: "Getting Started" },
      { slug: "adding-tooltips", title: "Adding Tooltips" },
      { slug: "text-effects",    title: "Text Processors" },
      { slug: "custom-effects",  title: "Custom Effects" },
      { slug: "in-code",         title: "Using in Code" }
    ]}
  ],

  categories: [],
  pageTags: [],
  obtain: {},
  related: [],
  terms: {}
};
