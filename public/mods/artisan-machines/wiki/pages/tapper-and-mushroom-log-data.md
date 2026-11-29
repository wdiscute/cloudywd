# Tapper & Mushroom Log Data

The {{item tapper}} and {{item mushroom_log}} don't use recipes. What they make is set with block data maps.

## Tapper

`data/artisan_machines/data_maps/block/tapper.json`

Each entry is a block the Tapper can be placed on, and what it gives.

```json
{
  "values": {
    "minecraft:oak_log": {
      "processing_hours": 48,
      "result": [
        { "chance": 1.0, "stack": { "identifier": "minecraft:honey_bottle" } }
      ]
    },
    "minecraft:birch_log": {
      "processing_hours": 24,
      "result": [
        { "chance": 1.0, "stack": { "identifier": "minecraft:sugar" } },
        { "chance": 0.5, "stack": { "identifier": "minecraft:sugar" } }
      ]
    }
  }
}
```

| Field | What it is |
|---|---|
| `processing_hours` | How long each harvest takes, in in-game hours |
| `result` | What it gives, in the same format as `chanced_results` in [machine recipes](machine-recipes/result-stacks) |

The Tapper can only be placed on the side of a block in this list, and breaks if that block is removed.

## Mushroom Log

`data/artisan_machines/data_maps/block/mushroom_log.json`

Each entry is a block that, when placed near the log, can make it grow something.

```json
{
  "values": {
    "minecraft:oak_leaves": {
      "result": { "identifier": "minecraft:brown_mushroom", "count": 2 },
      "chance": 0.1,
      "priority": 1
    }
  }
}
```

| Field | What it is |
|---|---|
| `result` | What grows (`identifier`, `count`, `data_components_patch`) |
| `chance` | How much each of these blocks near the log adds to the chance of this harvest (0 to 1) |
| `priority` | Harvests are tried from highest priority to lowest. The first one that succeeds grows |

Every `mushroom_log_hours` (24 by default), the log counts the blocks in its area. For each kind of block it found, highest priority first, it rolls `chance × number of blocks`. The first roll that succeeds is what grows. If none do, it tries again next time.

The area and the time between attempts are in the [config](config).
