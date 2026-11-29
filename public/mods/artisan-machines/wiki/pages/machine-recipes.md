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
    { "chance": 1.0, "stack": { "identifier": "minecraft:white_wool", "count": 4 } }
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
| `chanced_results` | What the machine gives. Each entry has a `chance` (0 to 1) and a `stack` |
| `processing_hours` | How long it takes, in in-game hours (24 = one day, 1 hour = 50 seconds) |
| `required_upgrades` | Ingredients for upgrades the machine must have inside. Leave empty (`[]`) for none |
| `rank` | Which recipe wins when several could start. Higher goes first |

All six fields are required.

### Result stacks

Each `stack` in `chanced_results` has these fields.

| Field | What it is |
|---|---|
| `identifier` | The item id |
| `count` | How many (optional, defaults to 1) |
| `data_components_patch` | Data components to put on the item (optional), e.g. a custom name |

Every entry is rolled on its own, so a recipe can give several things, each with its own chance.

```json
"chanced_results": [
  {
    "chance": 0.7,
    "stack": {
      "identifier": "minecraft:cobblestone"
    }
  },
  {
    "chance": 0.3,
    "stack": {
      "identifier": "minecraft:raw_copper"
    }
  },
  {
    "chance": 0.01,
    "stack": {
      "identifier": "minecraft:diamond"
    }
  }
]
```

{{recipe minecraft:raw_copper}}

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

`required_upgrades` lists ingredients, so it accepts items or tags. The machine needs one upgrade matching each entry. An upgrade item doesn't need to do anything else, and the [`empty` upgrade type](upgrade-types/empty) exists for upgrades that only unlock recipes.

```json
"required_upgrades": [
  { "item": "artisan_machines:cordycep" }
]
```

{{recipe minecraft:hay_block}}
