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
        { "stacks": { "identifier": "minecraft:honey_bottle" } }
      ]
    },
    "minecraft:birch_log": {
      "processing_hours": 24,
      "result": [
        { "stacks": { "identifier": "minecraft:sugar" } },
        { "chance": 0.5, "stacks": { "identifier": "minecraft:sugar" } }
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
      "result": {
        "stacks": { "identifier": "minecraft:brown_mushroom", "count": 2 },
        "chance": 0.1,
        "stop_on_success": true
      },
      "priority": 1
    },
    "minecraft:azalea_leaves": {
      "result": {
        "stacks": [
          { "identifier": "minecraft:glow_berries", "count": 3 },
          { "identifier": "minecraft:moss_block" }
        ],
        "chance": 0.06
      },
      "priority": 4
    }
  }
}
```

| Field | What it is |
|---|---|
| `result` | What grows, in the same format as one entry of `chanced_results` in [machine recipes](machine-recipes/result-stacks) |
| `result.chance` | How much each of these blocks near the log adds to the chance of this harvest (0 to 1) |
| `result.stop_on_success` | When this harvest grows, harvests with a lower priority aren't rolled (optional, defaults to `false`) |
| `priority` | Harvests are rolled from highest priority to lowest |

Every `mushroom_log_hours` (24 by default), the log counts the blocks in its area. For each kind of block it found, highest priority first, it rolls `chance × number of blocks`. Every roll that succeeds grows, so one harvest can give the items of several blocks. A harvest with `stop_on_success` that grows ends the rolling there. If nothing grows, it tries again next time.

<div class="wk-warn">Before 0.8, <code>chance</code> sat next to <code>result</code> and only the first harvest that succeeded grew. Datapacks made for 0.7 need the new format, and <code>"stop_on_success": true</code> on every entry to work the old way.</div>

The area and the time between attempts are in the [config](config).
