# Making a Datapack

## The quick way

<div class="wk-tip"><b>Use the <a href="/mods/artisan-machines/datapack-generator">Datapack Generator</a>.</b> Fill in what you want, and it builds the datapack for you, ready to drop into your world or modpack.</div>

[Open the Datapack Generator →](/mods/artisan-machines/datapack-generator)

## Doing it by hand

A datapack is a folder (or a .zip of it) with a `pack.mcmeta` file and a `data` folder.

```
my_datapack/
├── pack.mcmeta
└── data/
    ├── my_pack/
    │   └── recipe/
    │       └── cheese_from_milk.json
    └── artisan_machines/
        └── data_maps/
            ├── item/
            │   ├── artisan_upgrades.json
            │   └── hopper_fuel.json
            ├── block_entity_type/
            │   └── machine_settings.json
            └── block/
                ├── tapper.json
                └── mushroom_log.json
```

This is a `pack.mcmeta` for Minecraft 1.21.1.

```json
{
  "pack": {
    "pack_format": 48,
    "description": "My Artisan Machines datapack"
  }
}
```

Only add the files you need. Each one is explained on its own page.

| File | Page |
|---|---|
| `recipe/*.json` | [Machine Recipes](machine-recipes) |
| `artisan_upgrades.json` | [Modifiers](modifiers/upgrade-items) |
| `machine_settings.json` | [Machine Settings](machine-settings) |
| `tapper.json`, `mushroom_log.json` | [Tapper & Mushroom Log Data](tapper-and-mushroom-log-data) |
| `hopper_fuel.json` | [Hopper Fuel](hopper-fuel) |

## Installing it

Put the folder or .zip in your world's `datapacks` folder, then run `/reload` in game (or reopen the world). For a modpack, use a mod that loads datapacks for every world, so players don't have to add it themselves.

Check JEI afterwards. Your recipes, Tapper and Mushroom Log harvests and hopper fuel all show up there.
