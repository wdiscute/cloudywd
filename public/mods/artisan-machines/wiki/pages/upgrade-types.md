# Upgrade Types

Any item can be an upgrade. Upgrades are set with the `artisan_machines:artisan_upgrades` item data map, in

`data/artisan_machines/data_maps/item/artisan_upgrades.json`

```json
{
  "values": {
    "artisan_machines:broken_clock": {
      "machines": ["artisan_machines:aging_cask"],
      "upgrades": [
        { "type": "artisan_machines:processing_time_multiplier", "multiplier": 0.5 }
      ]
    }
  }
}
```

| Field | What it is |
|---|---|
| `machines` | Which machines it fits (their block entity ids, the same as the machine's id) |
| `upgrades` | What it does, as a list of upgrade effects that all apply together (optional) |

This is a NeoForge data map, so several datapacks can add to it. Add `"replace": true` next to `"values"` to throw away the mod's example upgrades.

Upgrades only go into idle machines, and only if the machine has a free slot (see [Machine Settings](machine-settings)).

## Effects

Every effect has a `type`. These are all of them.

### double_result

Doubles everything the machine gives when harvested.

```json
{ "type": "artisan_machines:double_result" }
```

### processing_time_multiplier

Multiplies how long recipes take. `0.5` is twice as fast.

```json
{ "type": "artisan_machines:processing_time_multiplier", "multiplier": 0.5 }
```

### add_all_to_result

A chance to also give every listed item, and every item in every listed tag, when harvested.

```json
{
  "type": "artisan_machines:add_all_to_result",
  "chance": 1.0,
  "stacks": [ { "id": "minecraft:white_carpet", "count": 1 } ],
  "tags": []
}
```

| Field | What it is |
|---|---|
| `chance` | 0 to 1 |
| `stacks` | Item stacks (`id`, `count`, `components`) |
| `tags` | Item tags (e.g. `"#minecraft:beds"`) |

### add_random_to_result

A chance to also give **one** random item, picked from the listed items and everything in the listed tags.

```json
{
  "type": "artisan_machines:add_random_to_result",
  "chance": 0.25,
  "stacks": [],
  "tags": [ "minecraft:beds" ]
}
```

Here `tags` are written without the `#`.

### transmute_result

A chance to replace part of the harvest with something else.

```json
{
  "type": "artisan_machines:transmute_result",
  "transmutations": [
    {
      "chance": 0.1,
      "original": { "item": "minecraft:diamond" },
      "transmuted": { "id": "minecraft:diamond_block", "count": 1 }
    }
  ]
}
```

| Field | What it is |
|---|---|
| `chance` | 0 to 1, rolled once per harvest |
| `original` | An ingredient (`item` or `tag`) for which results get replaced |
| `transmuted` | The item stack they turn into |

### infinite_craft

Makes the machine work on its own forever, with no input. It starts as soon as the upgrade goes in, and starts again after every harvest.

```json
{
  "type": "artisan_machines:infinite_craft",
  "processing_hours": 4,
  "result": [ { "stacks": { "identifier": "minecraft:slime_ball" } } ]
}
```

`result` uses the same format as `chanced_results` in [machine recipes](machine-recipes/result-stacks).

### start_recipe

While the machine is idle, gives it a chance to start working on its own. When it does, a lightning bolt strikes the machine. This is how the {{item charging_rod}} works.

```json
{
  "type": "artisan_machines:start_recipe",
  "chance_to_start": 0.1,
  "during_storm_only": true,
  "processing_hours": 8,
  "result": [ { "stacks": { "identifier": "minecraft:diamond" } } ]
}
```

The chance is rolled every time the machine ticks, which is once every `tick_delay` ticks (20 by default, so once a second). See [Config](config).

### preserve_quality

For the Quality Food mod, this makes the results keep the lowest quality of the items that went in. Does nothing without Quality Food.

```json
{
  "type": "artisan_machines:preserve_quality",
  "excluded_inputs": [],
  "excluded_outputs": []
}
```

### empty

Does nothing. Use it for upgrades that only unlock recipes (see `required_upgrades` in [machine recipes](machine-recipes/upgrades-that-unlock-recipes)). Leaving out `upgrades` entirely works the same.

```json
{ "type": "artisan_machines:empty" }
```

## Built-in upgrades

Effects can also be built into a machine, without an item. See `base_upgrades` in [Machine Settings](machine-settings).

## Recipe upgrades

Effects can also come with a recipe, and the machine has them only while that recipe runs. See `upgrades` in [machine recipes](machine-recipes/recipe-upgrades).

## Player upgrades

Effects can also be attached to a player, through the `artisan_machines:upgrades` data attachment. They apply when that player harvests a machine by hand, and in every [hopper](hoppers) that player placed. Artisan Machines doesn't set these itself. They're there for other mods and scripts.
