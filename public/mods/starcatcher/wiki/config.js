/*
 * Starcatcher wiki settings.
 * The wiki itself (layout, item pages, recipes, search...) is shared by every mod's wiki:
 * see /mods/wiki/wiki.js for how articles and {{item}} tags work.
 *
 * ARTICLES
 * Every article is a markdown file in /mods/starcatcher/wiki/pages/.
 * To add one: create pages/<slug>.md and add it to "pages" below.
 */
window.WIKI = {
  name: "Starcatcher Wiki",       // shown in the browser tab after the page title
  ns: "starcatcher",              // the mod's namespace: item ids without "namespace:" use it
  base: "/mods/starcatcher/wiki/", // folder holding pages/ and data/
  home: "items",                  // page shown with no #page in the URL

  // Sidebar: sections of articles, in order
  pages: [
    { pages: [
      { slug: "items",             title: "All Items" }
    ]},
    { section: "Fishing", pages: [
      { slug: "fishing-basics",    title: "Fishing Basics" },
      { slug: "tracking",          title: "Tracking" },
      { slug: "hunting-for-legendary", title: "Hunting For Legendary" },
      { slug: "golden-fish",       title: "Golden Fish" },
      { slug: "tips-and-tricks",   title: "Tips & Tricks" },
      { slug: "faq",               title: "FAQ" }
    ]},
    { section: "Features", pages: [
      { slug: "bobbers-and-hooks", title: "Bobbers & Hooks" },
      { slug: "baits",             title: "Baits" },
      { slug: "tackle-boxes",      title: "Tackle Boxes" },
      { slug: "hats",              title: "Hats" },
      { slug: "aquariums",         title: "Aquariums" },
      { slug: "trophies",          title: "Trophies" },
      { slug: "display-blocks",    title: "Display Blocks" },
      { slug: "fish-plaques",      title: "Fish Plaques" },
      { slug: "messages-in-a-bottle", title: "Messages In A Bottle" },
      { slug: "selling-bin",       title: "Selling Bin" },
      { slug: "tournaments",       title: "Tournaments" }
    ]}
  ],

  // Sections of the All Items page, in order. Each one is a mod item tag.
  // "id" is used in links: #items/rare jumps to the Rare Fish section.
  // Sections with "rarity" are fish: their item pages show a coloured rarity pill.
  // "also": item ids that belong in a section without having its tag (e.g. the tackle box boats)
  categories: [
    { id: "common",       label: "Common Fish",    tag: "starcatcher:common_fishes",    rarity: "Common" },
    { id: "uncommon",     label: "Uncommon Fish",  tag: "starcatcher:uncommon_fishes",  rarity: "Uncommon" },
    { id: "rare",         label: "Rare Fish",      tag: "starcatcher:rare_fishes",      rarity: "Rare" },
    { id: "epic",         label: "Epic Fish",      tag: "starcatcher:epic_fishes",      rarity: "Epic" },
    { id: "legendary",    label: "Legendary Fish", tag: "starcatcher:legendary_fishes", rarity: "Legendary" },
    { id: "rods",         label: "Rods",           tag: "starcatcher:rods" },
    { id: "hooks",        label: "Hooks",          tag: "starcatcher:hooks" },
    { id: "bobbers",      label: "Bobbers",        tag: "starcatcher:bobbers" },
    { id: "baits",        label: "Baits",          tag: "starcatcher:baits" },
    { id: "hats",         label: "Hats",           tag: "starcatcher:hats" },
    { id: "tackle-boxes", label: "Tackle Boxes",   tag: "starcatcher:tackle_boxes", also: /_tackle_box_boat$/ },
    { id: "plaques",      label: "Plaques",        tag: "starcatcher:fish_plaques" },
    { id: "templates",    label: "Templates",      tag: "starcatcher:templates" }
  ],

  // Tags on item pages: each one links to a wiki page and is titled like that page.
  // Separate from "categories" (those only sort and filter the All Items page).
  // An item gets the tag if it has one of "tags", is listed in "items", or its id matches "match".
  pageTags: [
    { page: "fishing-basics",    tags: ["starcatcher:common_fishes", "starcatcher:uncommon_fishes", "starcatcher:rare_fishes",
                                        "starcatcher:epic_fishes", "starcatcher:legendary_fishes", "starcatcher:rods"] },
    { page: "bobbers-and-hooks", tags: ["starcatcher:hooks", "starcatcher:bobbers"] },
    { page: "baits",             tags: ["starcatcher:baits"] },
    { page: "hats",              tags: ["starcatcher:hats"] },
    { page: "tackle-boxes",      tags: ["starcatcher:tackle_boxes"], match: /_tackle_box_boat$/ },
    { page: "fish-plaques",      tags: ["starcatcher:fish_plaques"] },
    { page: "aquariums",         items: ["starcatcher:aquarium"] },
    { page: "trophies",          match: /^starcatcher:trophy_/ },
    { page: "messages-in-a-bottle", items: ["starcatcher:letter", "starcatcher:bottled_letter", "starcatcher:message",
                                            "starcatcher:message_in_a_bottle", "starcatcher:broken_bottle"] }
  ],

  // Extra "How to get" text written for the wiki, for items the mod's data doesn't explain.
  // {{item id}} inside the text becomes a clickable item, like in the pages.
  obtain: {
    "starcatcher:starcaught_bucket": "Using a bucket as a bait will give you this item, containing the fish caught.",
    "starcatcher:message_in_a_bottle": "Fished up when another player throws a {{item bottled_letter}} into the sea, or from one of the secret messages in a bottle built into Starcatcher.",
    "starcatcher:message": "Obtained by breaking open a {{item message_in_a_bottle}}.",
    "starcatcher:broken_bottle": "Obtained when you break open a {{item message_in_a_bottle}} by throwing it. It can be thrown at entities to damage them."
  },

  // Related items: each group's item pages show the others under "See also".
  related: [
    ["starcatcher:letter", "starcatcher:bottled_letter", "starcatcher:message", "starcatcher:message_in_a_bottle", "starcatcher:broken_bottle"],
    ["starcatcher:vanilla_bobber", "starcatcher:vanilla_hook"],
    ["starcatcher:worm", "starcatcher:almighty_worm", "starcatcher:seeking_worm"],
    ["starcatcher:copper_hook", "starcatcher:exposed_copper_hook", "starcatcher:weathered_copper_hook", "starcatcher:oxidised_copper_hook"],
    ["starcatcher:starcaught_fish", "starcatcher:cooked_starcaught_fish"],
    ["starcatcher:boot", "starcatcher:mossy_boot"],
    ["starcatcher:clam", "starcatcher:pearl"],
    ["starcatcher:starcatcher_guide", "starcatcher:display"]
  ].concat(
    // each rod with its skin smithing template
    ["naturalist", "iceborn", "magmaforged", "slimed", "sharktooth", "azure_crystal", "bamboo",
     "obsidian", "boner", "sky", "lush_glowberry", "humble"].map(function (n) {
      return ["starcatcher:" + n + "_rod", "starcatcher:" + n + "_skin_smithing_template"];
    })
  ),

  // Game terms: wherever a page mentions one, it gets a dotted underline and a tooltip.
  // "match" finds it in the text (any capitalisation).
  terms: {
    perfect: { name: "Perfect Catch", match: /perfect catch(es)?/gi,
               text: "Completing the minigame without missing a single time." }
  },

  // Names for the mod's own recipe types
  recipeLabels: {
    "starcatcher:starcatcher_rod_smithing_recipe": "Smithing Table",
    "starcatcher:bottled_letter": "Crafting Table (shapeless)",
    "starcatcher:tackle_box_boat": "Crafting Table (shapeless)",
    "starcatcher:targeted_bait": "Crafting Table (shapeless)"
  },

  // Recipe results left out of "Used to make" (tackle smithing recipes make missingno)
  hideUsedIn: ["starcatcher:missingno"],

  // 1 in 100 item pages say this instead of "See also"
  seeAlsoEgg: "Sea also"
};
