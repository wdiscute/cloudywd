# Making a Datapack

## The quick way

<div class="wk-tip"><b>Use the <a href="/mods/wds-selling-bin/datapack-generator">Datapack Generator</a>.</b> Fill in what you want, and it builds the datapack for you, ready to drop into your world or modpack.</div>

[Open the Datapack Generator →](/mods/wds-selling-bin/datapack-generator)

## Doing it by hand

A datapack is a folder (or a .zip of it) with a `pack.mcmeta` file and a `data` folder. The Selling Bin reads two files, both in the `selling_bin` namespace.

```
my_datapack/
├── pack.mcmeta
└── data/
    └── selling_bin/
        └── data_maps/
            └── item/
                ├── selling_bin_value.json
                └── selling_bin_currencies.json
```

This is a `pack.mcmeta` for Minecraft 1.21.1.

```json
{
  "pack": {
    "pack_format": 48,
    "description": "My Selling Bin datapack"
  }
}
```

Use `"pack_format": 15` for 1.20.1. The file paths are the same on every version.

| File | Page |
|---|---|
| `selling_bin_value.json` | [Sellable Items](sellable-items) |
| `selling_bin_currencies.json` | [Currencies](currencies) |

You need both. Without a currency there's nothing to get paid in, and without sellable items there's nothing to sell.

## Adding to or replacing other datapacks

Every datapack's entries are added together, so your datapack adds to the [built-in ones](built-in-datapacks) and to whatever a modpack already has. If two datapacks list the same item, the one loaded last wins.

To throw away every entry from the datapacks loaded before yours, add `"replace": true` next to `"values"`.

```json
{
  "replace": true,
  "values": {
    "minecraft:emerald": 100
  }
}
```

## Installing it

Put the folder or .zip in your world's `datapacks` folder, then run `/reload` in game (or reopen the world). For a modpack, use a mod that loads datapacks for every world, so players don't have to add it themselves.

Check EMI or JEI afterwards. Your sellable items and currencies show up under the uses of the Selling Bin.
