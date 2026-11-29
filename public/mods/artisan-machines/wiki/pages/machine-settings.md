# Machine Settings

Each machine's upgrade slots and built-in upgrades are set with the `artisan_machines:machine_settings` block entity data map, in

`data/artisan_machines/data_maps/block_entity_type/machine_settings.json`

```json
{
  "values": {
    "artisan_machines:crystalarium": {
      "upgrade_slots": 2,
      "can_use_repeated_upgrades": false,
      "base_upgrades": [
        { "type": "artisan_machines:processing_time_multiplier", "multiplier": 0.75 }
      ]
    }
  }
}
```

| Field | What it is |
|---|---|
| `upgrade_slots` | How many upgrades fit |
| `can_use_repeated_upgrades` | Whether the same upgrade item can go in more than once |
| `base_upgrades` | Upgrade effects the machine always has, with no upgrade item (see [Upgrade Types](upgrade-types)) |

All three fields are required.

A machine that isn't listed has **1 upgrade slot**, no repeated upgrades and no built-in upgrades.

## The Charging Rod

The mod only sets one machine, the {{item charging_rod}}. It uses a built-in [`start_recipe`](upgrade-types/start-recipe) upgrade to start on its own during thunderstorms.

```json
"artisan_machines:charging_rod": {
  "upgrade_slots": 1,
  "can_use_repeated_upgrades": false,
  "base_upgrades": [
    {
      "type": "artisan_machines:start_recipe",
      "chance_to_start": 0.1,
      "during_storm_only": true,
      "processing_hours": 8,
      "result": [
        {
          "chance": 1.0,
          "stack": {
            "identifier": "minecraft:diamond",
            "data_components_patch": { "minecraft:custom_name": "\"Battery\"" }
          }
        }
      ]
    }
  ]
}
```

Any other machine can be given a `start_recipe` (or `infinite_craft`) the same way, to make it work on its own.
