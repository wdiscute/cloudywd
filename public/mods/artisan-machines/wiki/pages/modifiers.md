# Modifiers

Modifiers change how a machine works. They all use the same format, and can come from four places.

| From | Field | Applies |
|---|---|---|
| [Upgrade items](modifiers/upgrade-items) | `modifiers` | While the upgrade is in the machine |
| [Machine settings](machine-settings) | `base_modifiers` | Always |
| [Recipes](machine-recipes/recipe-modifiers) | `modifiers` | While that recipe runs |
| [Players](modifiers/player-modifiers) | the `artisan_machines:modifiers` attachment | When that player harvests |

Every modifier has a `type`, like `{ "type": "artisan_machines:multiply_output" }`. Fields marked optional can be left out.

<div class="wk-warn">Datapacks made for 0.8 need a few renames. <code>upgrades</code> is now <code>modifiers</code> and <code>base_upgrades</code> is now <code>base_modifiers</code>. <code>double_result</code> is now <code>multiply_output</code>, the other <code>_result</code> types end in <code>_output</code>, and the <code>result</code> field of <code>infinite_craft</code> and <code>start_recipe</code> is now <code>output</code>, and tags in <code>add_random_to_output</code> now start with <code>#</code>. Item stacks in <code>add_all_to_output</code>, <code>add_random_to_output</code> and <code>transmute_output</code> now use <code>identifier</code> and <code>data_components_patch</code> instead of <code>id</code> and <code>components</code>.</div>

## Upgrade items

Any item can be an upgrade. Upgrades are set with the `artisan_machines:artisan_upgrades` item data map, in

`data/artisan_machines/data_maps/item/artisan_upgrades.json`

```json
{
  "values": {
    "artisan_machines:broken_clock": {
      "machines": ["artisan_machines:aging_cask"],
      "modifiers": [
        { "type": "artisan_machines:processing_time_multiplier", "multiplier": 0.5 }
      ]
    }
  }
}
```

| Field | What it is |
|---|---|
| `machines` | Which machines it fits (their block entity ids, the same as the machine's id) |
| `modifiers` | What it does, as a list of modifiers that all apply together (optional) |

This is a NeoForge data map, so several datapacks can add to it. Add `"replace": true` next to `"values"` to throw away the mod's example upgrades.

Upgrades only go into idle machines, and only if the machine has a free slot (see [Machine Settings](machine-settings)).

## Item lists

Fields that filter items (`inputs`, `outputs` and so on) take an item id, a `#tag`, or a list of both.

```json
"outputs": "#minecraft:fishes"
```

```json
"outputs": ["minecraft:cod", "minecraft:salmon"]
```

```json
"outputs": ["#c:foods/raw_fish", "minecraft:pufferfish"]
```

## Output

### multiply_output

Multiplies how many of each output the machine gives. A leftover fraction is a chance for one more, so `1.5` on one item gives 1 or 2.

```json
{ "type": "artisan_machines:multiply_output", "multiplier": 2 }
```

| Field | What it is |
|---|---|
| `multiplier` | How much to multiply by (optional, defaults to 2) |
| `chance` | 0 to 1, rolled once per harvest (optional, defaults to 1) |
| `outputs` | Only these outputs get multiplied, as an [item list](modifiers/item-lists) (optional) |

### add_all_to_output

A chance to also give every listed item, and every item in every listed tag.

```json
{
  "type": "artisan_machines:add_all_to_output",
  "chance": 1.0,
  "stacks": [ { "identifier": "minecraft:white_carpet", "count": 1 } ],
  "tags": []
}
```

| Field | What it is |
|---|---|
| `chance` | 0 to 1 |
| `stacks` | Item stacks, in the same format as [machine recipe outputs](machine-recipes/result-stacks) |
| `tags` | Tags or items (e.g. `"#minecraft:beds"`) |

### add_random_to_output

A chance to also give **one** random item, picked from the listed items and everything in the listed tags.

```json
{
  "type": "artisan_machines:add_random_to_output",
  "chance": 0.25,
  "stacks": [],
  "tags": [ "#minecraft:beds" ]
}
```

The fields are the same as `add_all_to_output`.

### transmute_output

A chance to replace part of the harvest with something else.

```json
{
  "type": "artisan_machines:transmute_output",
  "transmutations": [
    {
      "chance": 0.1,
      "original": { "item": "minecraft:diamond" },
      "transmuted": { "identifier": "minecraft:diamond_block" }
    }
  ]
}
```

| Field | What it is |
|---|---|
| `chance` | 0 to 1, rolled once per harvest |
| `original` | An ingredient (`item` or `tag`) for which outputs get replaced |
| `transmuted` | The item stack they turn into, in the same format as [machine recipe outputs](machine-recipes/result-stacks) |

### loot_table

A chance to also roll a loot table, the same way a chest would at the machine.

```json
{ "type": "artisan_machines:loot_table", "loot_table": "minecraft:chests/abandoned_mineshaft", "chance": 0.05 }
```

| Field | What it is |
|---|---|
| `loot_table` | The loot table id |
| `chance` | 0 to 1, rolled once per harvest (optional, defaults to 1) |

### refund_inputs

Each item that went in has a chance to come back with the outputs.

```json
{ "type": "artisan_machines:refund_inputs", "chance": 0.2 }
```

| Field | What it is |
|---|---|
| `chance` | 0 to 1, rolled for each input (optional, defaults to 1) |
| `inputs` | Only these inputs can come back, as an [item list](modifiers/item-lists) (optional) |

### experience

Drops experience orbs when the machine is harvested.

```json
{ "type": "artisan_machines:experience", "experience": 10 }
```

| Field | What it is |
|---|---|
| `experience` | How many experience points |
| `chance` | 0 to 1, rolled once per harvest (optional, defaults to 1) |

### set_components

Puts data components on the outputs, like a name, a rarity or food. A component written as `"!minecraft:..."` with `{}` removes it.

```json
{
  "type": "artisan_machines:set_components",
  "components": {
    "minecraft:item_name": "\"Berry Wine\"",
    "minecraft:rarity": "rare"
  }
}
```

| Field | What it is |
|---|---|
| `components` | The components, in the same format as `data_components_patch` in [machine recipes](machine-recipes/result-stacks) |
| `chance` | 0 to 1, rolled once per harvest (optional, defaults to 1) |
| `outputs` | Only these outputs get the components, as an [item list](modifiers/item-lists) (optional) |

### copy_components

Copies data components from the items that went in onto the outputs. Each component is taken from the first input that has it.

```json
{ "type": "artisan_machines:copy_components", "components": [ "minecraft:custom_name" ] }
```

| Field | What it is |
|---|---|
| `components` | The component ids to copy |
| `inputs` | Only copy from these inputs, as an [item list](modifiers/item-lists) (optional) |
| `outputs` | Only copy onto these outputs, as an [item list](modifiers/item-lists) (optional) |

### quality

For the Quality Food mod, this decides what quality the results get, based on the quality of the items that went in. Does nothing without Quality Food.

With no fields it gives the results the lowest quality of the items that went in, never making a result worse than it already was.

```json
{ "type": "artisan_machines:quality" }
```

Every harvest it picks a starting quality, adjusts it, then applies it to the results. Every field is optional.

| Field | What it is |
|---|---|
| `source` | Where the starting quality comes from (see below). Defaults to `lowest` |
| `level` | The starting quality when `source` is `fixed` |
| `modifier` | Levels added to the starting quality. Negative numbers take levels away |
| `modifier_chance` | 0 to 1, how likely the modifier is to apply, rolled once per harvest. Defaults to 1 |
| `min` | The lowest quality it can end up as. Defaults to 0 |
| `max` | The highest quality it can end up as. No limit by default |
| `mode` | How it's applied to the results (see below). Defaults to `raise` |
| `inputs` | Only these items count towards the quality (an [item list](modifiers/item-lists)). All items by default |
| `outputs` | Only these results get changed (an [item list](modifiers/item-lists)). All results by default |
| `excluded_inputs` | Items that never count towards the quality |
| `excluded_outputs` | Results that never get changed |

Quality is a number. With Quality Food's default qualities, 0 is none, 1 is iron, 2 is gold and 3 is diamond. Asking for a quality higher than the best one gives the best one, and 0 removes the quality.

| `source` | Starting quality |
|---|---|
| `lowest` | The lowest quality among the items that went in |
| `highest` | The highest quality among the items that went in |
| `average` | The average quality of the items that went in, rounded |
| `first` | The quality of the first item that went in |
| `fixed` | Always the number in `level` |
| `result` | The quality the result already has |

`lowest`, `highest` and `average` skip items that have no quality. If none of them have one, the starting quality is 0.

| `mode` | What happens to each result |
|---|---|
| `raise` | Only gets better, never worse |
| `set` | Always gets the new quality |
| `lower` | Only gets worse, never better |

Results always gold

```json
{ "type": "artisan_machines:quality", "source": "fixed", "level": 2, "mode": "set" }
```

A 25% chance to make results one quality better, up to gold

```json
{
  "type": "artisan_machines:quality",
  "source": "result",
  "modifier": 1,
  "modifier_chance": 0.25,
  "max": 2,
  "mode": "set"
}
```

Only the fish decides the quality, other ingredients are ignored

```json
{ "type": "artisan_machines:quality", "inputs": "#c:foods/raw_fish" }
```

Recipe modifiers run before upgrades, so a recipe's `quality` sets the quality first and an upgrade's can change it after (see [Order](modifiers/order)).

The old `artisan_machines:preserve_quality` type still works and is the same as `quality`.

## Time

### processing_time_multiplier

Multiplies how long recipes take. `0.5` is twice as fast.

```json
{ "type": "artisan_machines:processing_time_multiplier", "multiplier": 0.5 }
```

### pause

Stops the machine counting down while it's working. Use it inside a [`conditional`](modifiers/conditional), like pausing during rain.

```json
{ "type": "artisan_machines:pause" }
```

### prevent_start

Stops recipes from starting. Use it inside a [`conditional`](modifiers/conditional), like a recipe that only starts in the Nether. In a recipe's `modifiers`, it only stops that recipe.

```json
{ "type": "artisan_machines:prevent_start" }
```

## Working on its own

### infinite_craft

Makes the machine work on its own forever, with no input. It starts as soon as the upgrade goes in, and starts again after every harvest.

```json
{
  "type": "artisan_machines:infinite_craft",
  "processing_hours": 4,
  "output": [ { "stacks": { "identifier": "minecraft:slime_ball" } } ]
}
```

`output` uses the same format as `chanced_results` in [machine recipes](machine-recipes/result-stacks).

### start_recipe

While the machine is idle, gives it a chance to start working on its own. When it does, a lightning bolt strikes the machine. This is how the {{item charging_rod}} works.

```json
{
  "type": "artisan_machines:start_recipe",
  "chance_to_start": 0.1,
  "during_storm_only": true,
  "processing_hours": 8,
  "output": [ { "stacks": { "identifier": "minecraft:diamond" } } ]
}
```

The chance is rolled every time the machine ticks, which is once every `tick_delay` ticks (20 by default, so once a second). See [Config](config).

Both of these start the machine the same way a recipe does, so other modifiers like `processing_time_multiplier` and `prevent_start` work on them too. They do nothing in a recipe's `modifiers`, as the machine is already working.

## Conditions

### conditional

Runs other modifiers only while its conditions pass.

```json
{
  "type": "artisan_machines:conditional",
  "conditions": { "weather": "rain" },
  "modifiers": [
    { "type": "artisan_machines:multiply_output", "multiplier": 2 }
  ]
}
```

| Field | What it is |
|---|---|
| `conditions` | What has to be true (see below). Every condition given has to pass |
| `modifiers` | The modifiers to run |
| `invert` | Run them only while the conditions **don't** pass (optional, defaults to `false`) |

The conditions are checked every time a modifier would do something. A harvest modifier checks when the machine is harvested, `processing_time_multiplier` when a recipe starts, and `pause` every in-game hour.

| Condition | Passes when |
|---|---|
| `dimensions` | The machine is in one of these dimensions, e.g. `["minecraft:the_nether"]` |
| `biomes` | The machine is in one of these biomes, as a biome id, a `#tag` or a list of both |
| `weather` | `clear`, `rain` or `thunder`. Thunderstorms count as rain |
| `time` | `day` or `night` |
| `min_y` | The machine is at this height or above |
| `max_y` | The machine is at this height or below |
| `sees_sky` | `true` if the machine has open sky above it, `false` if it doesn't |
| `nearby_blocks` | One of these blocks is near the machine, as a block id, a `#tag` or a list of both |
| `nearby_radius` | How far `nearby_blocks` looks, in blocks (defaults to 2) |
| `inputs` | One of the items in the machine is in this [item list](modifiers/item-lists) |
| `outputs` | One of the recipe's possible outputs is in this [item list](modifiers/item-lists) |
| `chance` | 0 to 1, rolled every time the conditions are checked (defaults to 1) |

A recipe that only works at night, by pausing during the day

```json
{
  "type": "artisan_machines:conditional",
  "conditions": { "time": "night" },
  "invert": true,
  "modifiers": [ { "type": "artisan_machines:pause" } ]
}
```

Twice as fast next to a campfire

```json
{
  "type": "artisan_machines:conditional",
  "conditions": { "nearby_blocks": "#minecraft:campfires", "nearby_radius": 3 },
  "modifiers": [ { "type": "artisan_machines:processing_time_multiplier", "multiplier": 0.5 } ]
}
```

The mod's own example recipes use a `conditional` on almost every machine. Check them in the [All Items](items) pages for more ideas.

## Other

### empty

Does nothing. Use it for upgrades that only unlock recipes (see `required_upgrades` in [machine recipes](machine-recipes/upgrades-that-unlock-recipes)). Leaving out `modifiers` entirely works the same.

```json
{ "type": "artisan_machines:empty" }
```

## Player modifiers

Modifiers can also be attached to a player, through the `artisan_machines:modifiers` data attachment. They apply when that player harvests a machine by hand, and in every [hopper](hoppers) that player placed. Artisan Machines doesn't set these itself. They're there for other mods and scripts.

## Order

When a machine is harvested, modifiers run one after another, each working on what the one before it left. Recipe modifiers go first, then the machine's `base_modifiers`, then upgrade items in the order they were put in, and last the harvesting player's modifiers.

So an upgrade item always changes what the recipe made. A `multiply_output` upgrade also multiplies anything a recipe's `add_all_to_output` added.
