/*
 * Fancy Tab Sections wiki settings.
 * The wiki itself (layout, search...) is shared by every mod's wiki: see /mods/wiki/wiki.js.
 *
 * ARTICLES
 * Every article is a markdown file in /mods/fancy-tab-sections/wiki/pages/.
 * To add one: create pages/<slug>.md and add it to "pages" below.
 *
 * Fancy Tab Sections has no items, so there is no data/ folder and no All Items page.
 */
window.WIKI = {
  name: "Fancy Tab Sections Wiki",
  ns: "fancytabsections",
  base: "/mods/fancy-tab-sections/wiki/",
  home: "getting-started",

  pages: [
    { section: "For Developers", pages: [
      { slug: "getting-started",      title: "Getting Started" },
      { slug: "registering-sections", title: "Registering Sections" },
      { slug: "advanced-features",    title: "Advanced Features" },
      { slug: "custom-sections",      title: "Custom Sections" }
    ]}
  ],

  categories: [],
  pageTags: [],
  obtain: {},
  related: [],
  terms: {}
};
