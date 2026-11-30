# Sellable Items

What can be sold and what it's worth is set with the `selling_bin:selling_bin_value` item data map, in

`data/selling_bin/data_maps/item/selling_bin_value.json`

```json
{
  "values": {
    "minecraft:diamond": {
      "base_value": 500,
      "processors": []
    },
    "#c:foods": {
      "base_value": 10,
      "processors": [
        { "type": "selling_bin:food_processor" }
      ]
    }
  }
}
```

Each entry is an item (or a `#tag` for every item in it) and how much it's worth.

| Field | What it is |
|---|---|
| `base_value` | What one of the item is worth, in the same units as [currency](currencies) values |
| `processors` | A list of [processors](processors) that change the price, for example by durability or enchantments. Use `[]` for none |

Values are whole numbers. What a value is worth in coins depends on your currencies. With the emeralds datapack, 100 is one {{item minecraft:emerald}}.

## How the price is worked out

1. Start with `base_value`.
2. Each processor in the list changes the price, in the order they're listed.
3. The result is multiplied by `selling_bin_multiplier` from the [Config](config).

The order of processors matters. A processor that multiplies the price also multiplies what the processors before it added.

## Making something unsellable

An item worth 0 or less can't be sold. Use this to take one item out of a tag.

```json
{
  "values": {
    "#c:foods": {
      "base_value": 10,
      "processors": [{ "type": "selling_bin:food_processor" }]
    },
    "minecraft:rotten_flesh": {
      "base_value": 0,
      "processors": []
    }
  }
}
```

List the item after the tag, so its own entry is the one that's kept.
