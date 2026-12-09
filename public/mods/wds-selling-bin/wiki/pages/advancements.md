# Advancements

wd's Selling Bin adds one advancement, **First Sale**, for selling anything in a bin.

## The item_sold trigger

Your own advancements can use the `selling_bin:item_sold` trigger. It fires every time something is sold in a bin, and goes to the bin's owner, the player who placed it. Sales in a bin whose owner is offline don't count.

```json
{
  "criteria": {
    "sold_a_diamond": {
      "trigger": "selling_bin:item_sold",
      "conditions": {
        "item": {
          "items": "minecraft:diamond"
        }
      }
    }
  }
}
```

| Field | What it is |
|---|---|
| `item` | An item predicate the sold item has to match. Leave it out and any sale counts |
| `player` | Conditions the owner has to meet, like in any other trigger. Optional |

Advancements go in `data/<namespace>/advancement/` of a [datapack](making-a-datapack).
