# Mora Jai Boxes

Mora Jai Boxes are puzzle boxes the [Older Anglers](lore) left in the water. Solve one and you get the loot inside.

![A Mora Jai Box with one corner still sunk](images/mora-jai-box.webp)

## Finding A Box

- Most fish have a 5% chance to bring one up as their [treasure](treasures).
- Smithing templates you fish up come inside one, for both [rod skins](bobbers-and-hooks/rod-skins) and [tackle skins](bobbers-and-hooks/tackle-skins).
- With a {{item blue_herring}} as bait, every treasure you win is a box.

## Solving A Box

Place the box and click its tiles. Each colour has its own effect. Point at a tile to see its symbol more clearly. Gray tiles are blank. You can turn the symbols off in the [client config](config/accessibility).

At first you'll only fish up puzzles with black, gray and purple tiles. A locksmith named Izaak explains the tiles in five [secret messages](messages-in-a-bottle/secret-messages). Fish up his letters in order to unlock more colours.

| Letter | When you can fish it up | Tiles it explains |
|---|---|---|
| First | Fish up your first box. | Black, gray and purple |
| Second | Solve 2 boxes. | Orange |
| Third | Solve 6 boxes. | Pink and yellow |
| Fourth | Solve 13 boxes. | Green |
| Fifth | Solve 20 boxes. | Blue |

Check **Boxes Solved** in your [guide](stats-and-leaderboard). A box counts for everyone within 32 blocks when it opens.

You can break a box and place it somewhere else without losing your progress or the loot inside.

<details class="wk-spoiler"><summary>Show how to solve a box</summary>
<p>The tile next to each corner has to be the same colour as the corner. Corners go up when their tile is right, and the box opens when all four are up.</p>
<p>Click a corner to reset the puzzle.</p>
<table>
<thead><tr><th>Tile</th><th>What it does when clicked</th></tr></thead>
<tbody>
<tr><td><span class="mj-swatch" aria-hidden="true" style="display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:4px;vertical-align:middle;background:#a7a7a7"></span>Gray</td><td>Nothing.</td></tr>
<tr><td><span class="mj-swatch" aria-hidden="true" style="display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:4px;vertical-align:middle;background:#282828"><svg width="16" height="16" fill="black"><use href="/mods/starcatcher/mora-jai.svg#black"></use></svg></span>Black</td><td>Moves its row one tile to the right. The last tile goes back to the start.</td></tr>
<tr><td><span class="mj-swatch" aria-hidden="true" style="display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:4px;vertical-align:middle;background:#1b8529"><svg width="16" height="16" fill="black"><use href="/mods/starcatcher/mora-jai.svg#green"></use></svg></span>Green</td><td>Swaps places with the tile on the opposite side of the box.</td></tr>
<tr><td><span class="mj-swatch" aria-hidden="true" style="display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:4px;vertical-align:middle;background:#b1712b"><svg width="16" height="16" fill="black"><use href="/mods/starcatcher/mora-jai.svg#orange"></use></svg></span>Orange</td><td>Turns into the most common colour next to it, not counting diagonals. Does nothing if there's a tie.</td></tr>
<tr><td><span class="mj-swatch" aria-hidden="true" style="display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:4px;vertical-align:middle;background:#762485"><svg width="16" height="16" fill="black"><use href="/mods/starcatcher/mora-jai.svg#purple"></use></svg></span>Purple</td><td>Moves down, swapping with the tile below.</td></tr>
<tr><td><span class="mj-swatch" aria-hidden="true" style="display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:4px;vertical-align:middle;background:#bcba2f"><svg width="16" height="16" fill="black"><use href="/mods/starcatcher/mora-jai.svg#yellow"></use></svg></span>Yellow</td><td>Moves up, swapping with the tile above.</td></tr>
<tr><td><span class="mj-swatch" aria-hidden="true" style="display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:4px;vertical-align:middle;background:#be79c4"><svg width="16" height="16" fill="black"><use href="/mods/starcatcher/mora-jai.svg#pink"></use></svg></span>Pink</td><td>Turns the tiles around it clockwise.</td></tr>
<tr><td><span class="mj-swatch" aria-hidden="true" style="display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:4px;vertical-align:middle;background:#397dec"><svg width="16" height="16" fill="black"><use href="/mods/starcatcher/mora-jai.svg#blue"></use></svg></span>Blue</td><td>Copies the middle tile's action. With yellow in the middle, blue swaps with the tile above it. With blue in the middle, nothing happens.</td></tr>
</tbody>
</table>
</details>

If you're stuck, you can use [Joric's Mora Jai Box solver](https://joric.github.io/blueprince/). It's made for Blue Prince. Copy the colours of your box into it and it gives you the numbers of the tiles to click, in order.

## Difficulty

Rarer fish bring up harder boxes. There are 67 easy puzzles (5 to 7 clicks), 28 medium ones (8 to 11) and 16 hard ones (12 to 18). If you haven't unlocked any puzzles of the rolled difficulty yet, you get an easier one.

| Fish | Easy | Medium | Hard |
|---|---|---|---|
| <span class="wk-rarity common">Common</span> | 80% | 20% | 0% |
| <span class="wk-rarity uncommon">Uncommon</span> | 60% | 35% | 5% |
| <span class="wk-rarity rare">Rare</span> | 30% | 50% | 20% |
| <span class="wk-rarity epic">Epic</span> | 15% | 45% | 40% |
| <span class="wk-rarity legendary">Legendary</span> | 0% | 40% | 60% |

## What's Inside

The loot pops out when the box opens, and the box breaks a second later.

If the box came with an item inside, like a smithing template, that's all you get. Otherwise you get one main prize by default. The [server config](config/mora-jai-boxes) sets how many main prizes and extras you get.

| Prize | Easy | Medium | Hard |
|---|---|---|---|
| {{item minecraft:diamond}} | 1 to 3 | 3 to 6 | 6 to 10 |
| {{item minecraft:emerald}} | 4 to 8 | 8 to 14 | |
| {{item minecraft:golden_apple}} | 1 to 2 | 2 to 4 | |
| {{item legendary_bait}} | 1 to 2 | 2 to 4 | 4 to 6 |
| {{item minecraft:netherite_scrap}} | 1 | 1 to 2 | 2 to 4 |
| {{item minecraft:netherite_ingot}} | | | 1 |
| {{icon minecraft:netherite_upgrade_smithing_template}} Netherite Upgrade | | 1 | 1 |
| {{item minecraft:enchanted_book}} | Level 20 to 30 | Level 30 to 39 | Level 40 to 50 |
| {{item minecraft:heart_of_the_sea}} | 1 | 1 | 1 |
| {{item minecraft:shulker_shell}} | | 1 to 2 | 2 to 4 |
| {{item minecraft:totem_of_undying}} | | 1 | 1 |
| {{item minecraft:trident}} | | Level 30 to 39 | Level 40 to 50 |
| {{item minecraft:enchanted_golden_apple}} | | 1 | 1 |
| Golden {{item worm}} | 2 to 4 | | |
| Golden {{item almighty_worm}} | | 2 to 4 | |
| Golden {{item seeking_worm}} | | | 2 to 4 |
| {{item minecraft:echo_shard}} | 1 | 1 to 3 | |
| {{item pearl}} | 2 to 4 | | |
| {{item minecraft:golden_carrot}} | 6 to 12 | | |
| {{item minecraft:sponge}} | 1 to 3 | | |
| {{item minecraft:name_tag}} | 1 | | |
| {{item minecraft:trial_key}} | | 1 to 2 | |
| {{item minecraft:sniffer_egg}} | | 1 | |
| {{item minecraft:recovery_compass}} | | 1 | |
| {{item minecraft:heavy_core}} | | | 1 |
| {{icon minecraft:coast_armor_trim_smithing_template}} Coast Armor Trim | 1 | | |
| {{icon minecraft:tide_armor_trim_smithing_template}} Tide Armor Trim | | 1 | |
| {{icon minecraft:silence_armor_trim_smithing_template}} Silence Armor Trim | | | 1 |

These items can also be the main prize if you have the matching mod installed.

| Mod | Easy | Medium | Hard |
|---|---|---|---|
| Aquaculture | Neptunium Nugget | Neptunium Ingot | Neptune's Bounty |
| Create | Nugget of Experience | Brass Ingot | Precision Mechanism |
| Tide | Wooden Crate | Obsidian Crate | Purpur Crate |

You also get some of these. Easy boxes give 1, medium ones 1 or 2, and hard ones 2 or 3.

{{items minecraft:experience_bottle minecraft:gold_ingot minecraft:lapis_lazuli minecraft:prismarine_crystals minecraft:wind_charge minecraft:nautilus_shell almighty_worm seeking_worm meteorological_bait}}

Rarely, one of them is a stack of 4 to 8 biome baits.

{{items lush_bait cherry_bait murkwater_bait sculk_bait dripstone_bait}}

With JEI or EMI installed, look up the {{item mora_jai_box}} to see the chance of each item.

## Older Angler's Might

Solving a box also gives you the effect of a {{item anglers_might_potion}}. Fish have 25% less HP, and every catch gets +10% chance of being [golden](hunting-for-golden).

| Box | How long it lasts |
|---|---|
| Easy | 30 seconds |
| Medium | 2 minutes |
| Hard | 10 minutes |

Only the player who solved the box gets the effect. Everyone within 32 blocks gets credit for the [advancements](advancements) and gains 1 [Angler Score](stats-and-leaderboard/angler-score) point.

## The Last Box

<details class="wk-spoiler"><summary>Show how to find the last box</summary>
<p>Once you have the {{item trophy_of_the_older_angler}}, your next catch is the last box, with a letter inside. You can only get it once.</p>
</details>

## Making Your Own

You can add puzzles with a datapack. The [datapack generator](/mods/starcatcher/datapack-generator) can make random ones, and you can play them there to test them.

Custom puzzles can also use white and red from the start. Clicking white turns the whole connected group of white tiles gray and the gray tiles along its sides white. Clicking red turns all white tiles black and all black tiles red in one move.

To add an item to the main prize pool, put it in the item tag `starcatcher:mora_jai/easy`, `starcatcher:mora_jai/medium` or `starcatcher:mora_jai/hard`. Each item has a weight of 4.

To give extra loot alongside the usual prizes, add a Treasure in the generator and pick Mora Jai Boxes. Pick a difficulty for its main rolls or Extras for the extra rolls across all difficulties. This needs Minecraft 1.21.1 or later.

To replace the loot instead, each difficulty has its own loot table, `starcatcher:gameplay/mora_jai_box/easy`, `medium` and `hard`. All three use `starcatcher:gameplay/mora_jai_box/extras` for extra rolls.

In Creative, pick an easy, medium or hard box. It gets a random puzzle of that difficulty when you place it.

Operators can get a box with a [command](commands/give). To pick what's inside, use Minecraft's give command instead.

`/give @s starcatcher:mora_jai_box[starcatcher:mora_jai_treasure=[{identifier:"minecraft:diamond",count:3}]]`
