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
  name: "Starcatcher Wiki (Official)",       // shown in the browser tab after the page title
  ns: "starcatcher",              // the mod's namespace: item ids without "namespace:" use it
  base: "/mods/starcatcher/wiki/", // folder holding pages/ and data/
  home: "items",                  // page shown at the wiki's own address

  // Sidebar: sections of articles, in order
  pages: [
    { pages: [
      { slug: "items",             title: "All Items" }
    ]},
    { section: "Fishing", pages: [
      { slug: "getting-started",   title: "Getting Started" },
      { slug: "tracking-fish",     title: "Tracking Fish" },
      { slug: "hunting-for-legendary", title: "Hunting For Legendary" },
      { slug: "hunting-for-golden", title: "Hunting For Golden" },
      { slug: "fish-of-the-day",   title: "Fish of the Day" },
      { slug: "stats-and-leaderboard", title: "Stats & Leaderboard" },
      { slug: "advancements",      title: "Advancements" },
      { slug: "faq",               title: "FAQ" }
    ]},
    { section: "Features", pages: [
      { slug: "bobbers-and-hooks", title: "Bobbers & Hooks" },
      { slug: "baits",             title: "Baits" },
      { slug: "treasures",         title: "Treasures" },
      { slug: "mora-jai-boxes",    title: "Mora Jai Boxes" },
      { slug: "tackle-boxes",      title: "Tackle Boxes" },
      { slug: "fish-crates",       title: "Fish Crates" },
      { slug: "hats",              title: "Hats" },
      { slug: "aquariums",         title: "Aquariums" },
      { slug: "clams-and-pearls",  title: "Clams & Pearls" },
      { slug: "trophies",          title: "Trophies" },
      { slug: "display-blocks",    title: "Display Blocks" },
      { slug: "fish-plaques",      title: "Fish Plaques" },
      { slug: "messages-in-a-bottle", title: "Messages In A Bottle" },
      { slug: "selling-bin",       title: "Selling Bin" },
      { slug: "tournaments",       title: "Tournaments" }
    ]},
    { section: "Other", pages: [
      { slug: "lore",              title: "Lore" },
      { slug: "hall-of-fame",      title: "Hall of Fame" },
      { slug: "config",            title: "Config" },
      { slug: "commands",          title: "Commands" },
      { slug: "compatibility",     title: "Compatibility" }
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
    { page: "getting-started",   tags: ["starcatcher:common_fishes", "starcatcher:uncommon_fishes", "starcatcher:rare_fishes",
                                        "starcatcher:epic_fishes", "starcatcher:legendary_fishes", "starcatcher:rods"] },
    { page: "tracking-fish",     items: ["starcatcher:fish_radar", "starcatcher:starcatcher_guide"] },
    { page: "bobbers-and-hooks", tags: ["starcatcher:hooks", "starcatcher:bobbers", "starcatcher:templates"] },
    { page: "baits",             tags: ["starcatcher:baits"] },
    { page: "hats",              tags: ["starcatcher:hats"] },
    { page: "tackle-boxes",      tags: ["starcatcher:tackle_boxes"], match: /_tackle_box_boat$/ },
    { page: "fish-crates",       items: ["starcatcher:fish_crate"] },
    { page: "fish-plaques",      tags: ["starcatcher:fish_plaques"] },
    { page: "aquariums",         items: ["starcatcher:aquarium"] },
    { page: "clams-and-pearls",  items: ["starcatcher:clam", "starcatcher:conch", "starcatcher:pearl"] },
    { page: "mora-jai-boxes",    items: ["starcatcher:mora_jai_box"] },
    { page: "tournaments",       items: ["starcatcher:tournament_stand"] },
    { page: "selling-bin",       items: ["selling_bin:selling_bin"] },
    { page: "display-blocks",    items: ["starcatcher:display"] },
    { page: "fish-of-the-day",   items: ["starcatcher:fish_of_the_day_calendar"] },
    { page: "trophies",          match: /^starcatcher:trophy_/ },
    { page: "messages-in-a-bottle", items: ["starcatcher:letter", "starcatcher:bottled_letter", "starcatcher:message",
                                            "starcatcher:message_in_a_bottle", "starcatcher:broken_bottle"] }
  ],

  // Extra "How to get" text written for the wiki, for items the mod's data doesn't explain.
  // {{item id}} inside the text becomes a clickable item, like in the pages.
  obtain: Object.assign({
    "starcatcher:mora_jai_box": "Found as a rare treasure while reeling in most fish. Smithing templates you fish up also come inside one.",
    "starcatcher:anglers_might_potion": "Brewed in a brewing stand by adding any legendary fish to an Awkward Potion. It lasts 3 minutes, or 8 minutes if you add redstone to it afterwards.",
    "starcatcher:starcaught_bucket":"Using a bucket as a bait will give you this item, containing the fish caught.",
    "starcatcher:message_in_a_bottle": "Fished up when another player throws a {{item bottled_letter}} into the sea, or from one of the secret messages in a bottle built into Starcatcher.",
    "starcatcher:message": "Obtained by breaking open a {{item message_in_a_bottle}}.",
    "starcatcher:broken_bottle": "Obtained when you break open a {{item message_in_a_bottle}} by throwing it. It can be thrown at entities to damage them.",
    "#starcatcher:has_targeted_bait": "Using a {{item targeted_bait}} made with this fish greatly boosts the chance of it biting."
  },
    // each template that comes inside a mora jai box
    ["kimbe", "colorful", "clear", "frog", "king", "valley", "survivor",
     "naturalist_skin", "iceborn_skin", "magmaforged_skin", "slimed_skin", "sharktooth_skin", "azure_crystal_skin",
     "bamboo_skin", "obsidian_skin", "boner_skin", "sky_skin", "lush_glowberry_skin", "humble_skin"].reduce(function (o, t) {
      o["starcatcher:" + t + "_smithing_template"] = "Comes inside a {{item mora_jai_box}}, so you have to solve its puzzle to get it.";
      return o;
    }, {})
  ),

  // Items from other mods bundled with Starcatcher: they get their own page and show on All Items
  extraItems: ["selling_bin:selling_bin"],

  // A warning box on an item's page, under its description. Same keys and links as "notes",
  // plus [text](/path/) for other pages of the site.
  warnings: {
    "selling_bin:selling_bin": "The selling bin comes from its own mod, [wd's Selling Bin](/mods/wds-selling-bin/), which is included with Starcatcher."
  },

  // A short line on an item's page, under its description. Keyed by item id, or by "#tag"
  // for every item in that tag. [text](slug) links to an article, {{item id}} becomes a clickable item.
  notes: Object.assign({
    "starcatcher:tournament_stand": "Host fishing competitions with your friends, with your own duration and scoring rules. Learn how in [Tournaments](tournaments).",
    "starcatcher:mora_jai_box": "Solve its puzzle to win what's inside. Learn what every tile does in [Mora Jai Boxes](mora-jai-boxes).",
    "starcatcher:letter": "Write down your stories, put them in a bottle and throw them out to the ocean. Learn more in [Messages In A Bottle](messages-in-a-bottle).",
    "starcatcher:bottled_letter": "Write down your stories, put them in a bottle and throw them out to the ocean. Learn more in [Messages In A Bottle](messages-in-a-bottle).",
    "starcatcher:message_in_a_bottle": "Long forgotten stories drifting amid the waves, waiting to be fished up and read. Learn more in [Messages In A Bottle](messages-in-a-bottle).",
    "starcatcher:message": "Long forgotten stories drifting amid the waves, waiting to be fished up and read. Learn more in [Messages In A Bottle](messages-in-a-bottle).",
    "starcatcher:broken_bottle": "Long forgotten stories drifting amid the waves, waiting to be fished up and read. Learn more in [Messages In A Bottle](messages-in-a-bottle).",
    "starcatcher:display": "Show off your best fish, or your signed guide so your friends can look through your collection. Learn more in [Display Blocks](display-blocks).",
    "starcatcher:fish_of_the_day_calendar": "Hang it on a wall and right click it to see today's Fish of the Day. Learn more in [Fish of the Day](fish-of-the-day).",
    "starcatcher:fish_radar": "See every fish that can bite right where you are, and spot the ones you're still missing. Learn more in [Tracking Fish](tracking-fish).",
    "starcatcher:starcatcher_guide": "See where and when every fish can be caught, and track the one you're after. Learn more in [Tracking Fish](tracking-fish).",
    "starcatcher:pale_pinfish": "With Vanilla Backport installed, it bites in the Pale Garden instead.",
    "starcatcher:aquarium":"Place aquarium blocks next to each other to build a tank of any shape and size, then fill it with your fish and decorations. Learn more in [Aquariums](aquariums).",
    "starcatcher:fish_crate": "Store up to 1,000 fish in a single block, and see them piled up inside. Learn more in [Fish Crates](fish-crates).",
    "selling_bin:selling_bin": "Trade your fish for emeralds, with bonuses for big, golden and high quality catches. Learn how in [Selling Bin](selling-bin).",
    "#starcatcher:tackle_boxes": "Store your fish and fishing gear, and swap your rod's attachments straight from it. Learn more in [Tackle Boxes](tackle-boxes).",
    "#starcatcher:hooks": "Hooks add a modifier to your rod, and can be swapped at any time using a tackle box. Learn more in [Bobbers & Hooks](bobbers-and-hooks).",
    "#starcatcher:bobbers": "Bobbers add a modifier to your rod, and can be swapped at any time using a tackle box. Learn more in [Bobbers & Hooks](bobbers-and-hooks).",
    "#starcatcher:templates": "Smithing templates change how your rod or its tackle looks. Learn more in [Bobbers & Hooks](bobbers-and-hooks).",
    "#starcatcher:baits": "Most baits make fish bite faster, and most come with their own modifier too. Learn more in [Baits](baits).",
    "#starcatcher:fish_plaques": "Hang your best catches on the wall. Place it on a wall and right click it with a fish to mount it. Learn more in [Fish Plaques](fish-plaques).",
    "#starcatcher:hats":"Each hat changes how fishing plays while you wear it, for better or worse. Learn more in [Hats](hats)."
  },
    // each trophy
    ["copper", "iron", "gold", "emerald", "diamond", "of_the_older_angler"].reduce(function (o, t) {
      o["starcatcher:trophy_" + t] = "Show off your skill as an angler. Trophies aren't crafted, they bite your hook once you meet their requirements. Learn more in [Trophies](trophies).";
      return o;
    }, {}),
    // each tackle box boat
    ["oak", "spruce", "birch", "jungle", "acacia", "dark_oak", "mangrove", "cherry", "bamboo"].reduce(function (o, w) {
      o["starcatcher:" + w + "_tackle_box_boat"] = "A boat with a tackle box on the back, so your gear comes with you on the water. Sneak and use it to open the tackle box. Learn more in [Tackle Boxes](tackle-boxes).";
      return o;
    }, {})
  ),

  // Item pages whose note links to an article show it as a "Related page" card instead of a line of text.
  // A list of item ids, or true for every item.
  guideCards: true,

  // Related items: each group's item pages show the others under "See also".
  related: [
    ["starcatcher:letter", "starcatcher:bottled_letter", "starcatcher:message", "starcatcher:message_in_a_bottle", "starcatcher:broken_bottle"],
    ["starcatcher:vanilla_bobber", "starcatcher:vanilla_hook"],
    ["starcatcher:worm", "starcatcher:almighty_worm", "starcatcher:seeking_worm"],
    ["starcatcher:copper_hook", "starcatcher:exposed_copper_hook", "starcatcher:weathered_copper_hook", "starcatcher:oxidised_copper_hook"],
    ["starcatcher:starcaught_fish", "starcatcher:cooked_starcaught_fish"],
    ["starcatcher:boot", "starcatcher:mossy_boot"],
    ["starcatcher:clam", "starcatcher:pearl"],
    ["starcatcher:lilac_minnow", "starcatcher:targeted_bait"],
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

  // Recipes left off the wiki
  hiddenRecipes: [
    "starcatcher:guide_sign_reset" // guide -> guide, resets who signed it
  ],

  // Names for the mod's own recipe types
  recipeLabels: {
    "starcatcher:starcatcher_rod_smithing_recipe": "Smithing Table",
    "starcatcher:rod_crafting": "Crafting Table",
    "starcatcher:rod_shapeless": "Crafting Table (shapeless)",
    "starcatcher:bottled_letter": "Crafting Table (shapeless)",
    "starcatcher:tackle_box_boat": "Crafting Table (shapeless)",
    "starcatcher:tackle_box_dye": "Crafting Table (shapeless)",
    "starcatcher:targeted_bait": "Crafting Table (shapeless)"
  },

  // Recipe results left out of "Used to make" (tackle smithing recipes make missingno)
  hideUsedIn: ["starcatcher:missingno"],

  // 1 in 100 item pages say this instead of "See also"
  seeAlsoEgg: "Sea also"
};
