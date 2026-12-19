/*
 * wd's Utils wiki settings.
 * The wiki itself (layout, search...) is shared by every mod's wiki: see /mods/wiki/wiki.js.
 *
 * ARTICLES
 * Every article is a markdown file in /mods/wds-utils/wiki/pages/.
 * To add one: create pages/<slug>.md and add it to "pages" below.
 *
 * wd's Utils has no items, so there is no data/ folder and no All Items page.
 */
window.WIKI = {
  name: "wd's Utils Wiki",
  ns: "wdutils",
  base: "/mods/wds-utils/wiki/",
  home: "getting-started",

  pages: [
    { section: "Getting Started", pages: [
      { slug: "getting-started",   title: "Getting Started" }
    ]},
    { section: "Systems", pages: [
      { slug: "config-screen",     title: "Config Screen" },
      { slug: "data-entries",      title: "Data Entries" },
      { slug: "synced-entities",   title: "Synced Entities" }
    ]},
    { section: "Data & Codecs", pages: [
      { slug: "maybestack",        title: "MaybeStack" },
      { slug: "entry-or-tag",      title: "EntryOrTag" },
      { slug: "saving-data",       title: "Saving Data" },
      { slug: "codec-helpers",     title: "Codec Helpers" }
    ]},
    { section: "Helpers", pages: [
      { slug: "screen-utils",      title: "Screen Utils" },
      { slug: "block-entities",    title: "Ticking Block Entities" },
      { slug: "inventory",         title: "Inventory Management" },
      { slug: "utils",             title: "Utils" },
      { slug: "basic-items",       title: "Basic Items" }
    ]}
  ],

  categories: [],
  pageTags: [],
  obtain: {},
  related: [],
  terms: {}
};
