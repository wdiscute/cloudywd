# Machine Recipes

Machine recipes are normal datapack recipes. Put them in `data/<your_namespace>/recipe/<name>.json`, like any other recipe.

The mod's own example recipes live in the `artisan_machines` namespace. To remove or change one, override it at the same path (`data/artisan_machines/recipe/<name>.json`) in your datapack.

## Example

```json
{
  "type": "artisan_machines:loom",
  "ingredients": [
    { "item": "minecraft:string" },
    { "item": "minecraft:string" },
    { "item": "minecraft:string" },
    { "item": "minecraft:string" }
  ],
  "chanced_results": [
    { "stacks": { "identifier": "minecraft:white_wool", "count": 4 } }
  ],
  "processing_hours": 8,
  "required_upgrades": [],
  "rank": 0
}
```

{{recipe minecraft:white_wool}}

## Fields

| Field | What it is |
|---|---|
| `type` | Which machine makes it, written as `artisan_machines:` followed by the machine (see the list below) |
| `ingredients` | Everything the recipe uses. One entry per item, so four string is four entries. Each is a normal ingredient, either `{ "item": "..." }` or `{ "tag": "..." }` |
| `chanced_results` | What the machine gives. Each entry has `stacks`, and optionally a `chance` and `stop_on_success` (see below) |
| `processing_hours` | How long it takes, in in-game hours (24 = one day, 1 hour = 50 seconds) |
| `required_upgrades` | Ingredients for upgrades the machine must have inside. Leave empty (`[]`) for none |
| `rank` | Which recipe wins when several could start. Higher goes first |
| `modifiers` | [Modifiers](modifiers) the machine has while this recipe runs (optional, see [Recipe modifiers](machine-recipes/recipe-modifiers)) |

All fields except `modifiers` are required.

### Result stacks

Each entry in `chanced_results` has these fields.

| Field | What it is |
|---|---|
| `stacks` | The items it gives. One stack, or a list of stacks that are all given together |
| `chance` | 0 to 1 (optional, defaults to 1) |
| `stop_on_success` | When this entry rolls, the entries after it aren't rolled (optional, defaults to `false`) |

Each stack in `stacks` has these fields.

| Field | What it is |
|---|---|
| `identifier` | The item id |
| `count` | How many (optional, defaults to 1) |
| `data_components_patch` | Data components to put on the item (optional), e.g. a custom name |

Every entry is rolled on its own, in order, so a recipe can give several things, each with its own chance.

```json
"chanced_results": [
  {
    "stacks": { "identifier": "minecraft:bone", "count": 3 }
  },
  {
    "chance": 0.5,
    "stacks": [
      { "identifier": "minecraft:bone_meal", "count": 2 },
      { "identifier": "minecraft:string" }
    ]
  }
]
```

{{recipe minecraft:bone}}

### Stop on success

An entry with `"stop_on_success": true` ends the rolling when it succeeds, so the entries after it are skipped. Put the rarest entry first and the most common last to give exactly one of them.

```json
"chanced_results": [
  {
    "chance": 0.01,
    "stacks": { "identifier": "minecraft:diamond" },
    "stop_on_success": true
  },
  {
    "chance": 0.3,
    "stacks": { "identifier": "minecraft:raw_copper" },
    "stop_on_success": true
  },
  {
    "stacks": [
      { "identifier": "minecraft:cobblestone" },
      { "identifier": "minecraft:deepslate" }
    ]
  }
]
```

Here a diamond is a 1% roll. If it misses, raw copper is a 30% roll. If that misses too, the cobblestone and deepslate are always given. The chances shown on the wiki and in JEI already count the entries above that can stop the rolling.

{{recipe minecraft:raw_copper}}

<div class="wk-warn">Before 0.8, each entry had a single <code>stack</code> and a required <code>chance</code>. Datapacks made for 0.7 need <code>stack</code> renamed to <code>stacks</code>.</div>

## Machine types

| Machine | `type` |
|---|---|
| {{item loom}} | `artisan_machines:loom` |
| {{item cheese_press}} | `artisan_machines:cheese_press` |
| {{item wine_keg}} | `artisan_machines:wine_keg` |
| {{item aging_cask}} | `artisan_machines:aging_cask` |
| {{item ancient_cask}} | `artisan_machines:ancient_cask` |
| {{item crystalarium}} | `artisan_machines:crystalarium` |
| {{item deluxe_worm_farm}} | `artisan_machines:deluxe_worm_farm` |
| {{item fish_smoker}} | `artisan_machines:fish_smoker` |
| {{item dehydrator}} | `artisan_machines:dehydrator` |
| {{item mayonnaise_machine}} | `artisan_machines:mayonnaise_machine` |
| {{item preserves_jar}} | `artisan_machines:preserves_jar` |
| {{item seed_maker}} | `artisan_machines:seed_maker` |
| {{item recycling_machine}} | `artisan_machines:recycling_machine` |
| {{item bait_maker}} | `artisan_machines:bait_maker` |
| {{item oil_maker}} | `artisan_machines:oil_maker` |
| {{item charging_rod}} | `artisan_machines:charging_rod` |
| {{item espresso_machine}} | `artisan_machines:espresso_machine` |

The [Tapper](tapper-and-mushroom-log-data) and [Mushroom Log](tapper-and-mushroom-log-data) don't use recipes. They use data maps instead.

## How a recipe is picked

When a player (or a [hopper](hoppers)) uses an item on an idle machine, this is what happens.

1. The machine finds every recipe of its type that uses that item.
2. It sorts them by `rank`, highest first. Recipes with the same rank are sorted by their id.
3. It starts the first one where the machine has all the `required_upgrades` and the player has all the `ingredients`.

<div class="wk-warn">If a recipe needs an upgrade and another recipe uses the same ingredients without one, give the upgrade recipe a <b>higher rank</b>. Otherwise the recipe without an upgrade is always found first and the upgrade one never starts.</div>

## Upgrades that unlock recipes

`required_upgrades` lists ingredients, so it accepts items or tags. The machine needs one upgrade matching each entry. An upgrade item doesn't need to do anything else, and the [`empty` modifier](modifiers/empty) exists for upgrades that only unlock recipes.

```json
"required_upgrades": [
  { "item": "artisan_machines:cordycep" }
]
```

{{recipe minecraft:hay_block}}

## Recipe modifiers

`modifiers` gives the machine [modifiers](modifiers) for as long as this recipe runs, with no upgrade item. They work together with the machine's own modifiers and go away when the recipe is harvested.

```json
{
  "type": "artisan_machines:fish_smoker",
  "ingredients": [
    { "item": "minecraft:cod" }
  ],
  "chanced_results": [
    { "stacks": { "identifier": "minecraft:cooked_cod" } }
  ],
  "processing_hours": 1,
  "required_upgrades": [],
  "rank": 0,
  "modifiers": [
    { "type": "artisan_machines:quality" }
  ]
}
```

{{recipe minecraft:cooked_cod}}

The mod's own Fish Smoker recipes use this, so smoked fish keeps the quality of the fish put in (with the Quality Food mod).

Most of the mod's example recipes use modifiers, often inside a [`conditional`](modifiers/conditional), like the Deluxe Worm Farm giving double in the rain.

<div class="wk-warn">Modifiers that only do something while the machine is idle, like <code>start_recipe</code> and <code>infinite_craft</code>, do nothing here, as the machine is already working.</div>
