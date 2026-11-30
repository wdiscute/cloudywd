# Processors

Processors change an item's price based on the item itself, like how damaged it is or what enchantments it has. They go in the `processors` list of a [sellable item](sellable-items).

```json
{
  "values": {
    "minecraft:iron_sword": {
      "base_value": 200,
      "processors": [
        { "type": "selling_bin:durability_processor" }
      ]
    }
  }
}
```

Every processor has a `type`. They run in the order they're listed, and each one works with the price the ones before it left. Processors are shown on the item in EMI and JEI.

## durability_processor

Scales the price by how much durability is left. A brand new item sells for its full price, and one at half durability sells for half.

```json
{ "type": "selling_bin:durability_processor" }
```

## food_processor

Adds the food's hunger plus twice its saturation to the price. Items that aren't food get nothing added.

```json
{ "type": "selling_bin:food_processor" }
```

For example, with a `base_value` of 10, a {{item minecraft:cooked_beef}} (8 hunger, 12.8 saturation) sells for 10 + 8 + 25.6, which rounds down to 43.

On 1.20.1 it adds twice the food's saturation modifier instead of its saturation, which is much smaller (cooked beef sells for 19 there).

## enchantments_processor

Adds a price for each enchantment on the item, times its level. Works on enchanted gear and on enchanted books.

```json
{
  "type": "selling_bin:enchantments_processor",
  "enchantments": {
    "minecraft:sharpness": 50,
    "minecraft:mending": 400
  }
}
```

| Field | What it is |
|---|---|
| `enchantments` | Each enchantment and what one level of it adds. Enchantments that aren't listed add nothing |

A book with Sharpness III and Mending sells for its `base_value` + 150 + 400.

## quality_foods_processor

For the Quality Food mod. Multiplies the price by the food's quality.

```json
{
  "type": "selling_bin:quality_foods_processor",
  "quality_type": {
    "quality_food:iron": 1.25,
    "quality_food:gold": 1.5,
    "quality_food:diamond": 2.0
  }
}
```

| Field | What it is |
|---|---|
| `quality_type` | Each quality and what it multiplies the price by. Food without a quality, or with one that isn't listed, keeps its price |

On 1.20.1 the qualities are written without the namespace, as `iron`, `gold` and `diamond`.

## wine_age_processor

For [Let's Do] Vinery. Multiplies the price by how many years old the wine is.

```json
{
  "type": "selling_bin:wine_age_processor",
  "age_multipliers": {
    "1": 1.5,
    "2": 3.0,
    "3": 5.0
  }
}
```

| Field | What it is |
|---|---|
| `age_multipliers` | Each age in years (written as text) and what it multiplies the price by. Ages that aren't listed keep their price |

## beer_quality_processor

For [Let's Do] Brewery. Multiplies the price by the beer's quality.

```json
{
  "type": "selling_bin:beer_quality_processor",
  "quality_multipliers": {
    "1": 1.5,
    "2": 3.0,
    "3": 5.0
  }
}
```

| Field | What it is |
|---|---|
| `quality_multipliers` | Each quality (written as text) and what it multiplies the price by. Qualities that aren't listed keep their price |

## Which versions have them

`durability_processor`, `food_processor` and `enchantments_processor` work everywhere. The other three are only on 1.20.1 and 1.21.1, and only when their mod is installed. A processor that isn't available does nothing, and the item still sells for the rest of its price.

<div class="wk-tip">Want a processor for another mod? Ask on the <a href="https://discord.gg/tCs89QTuzn" target="_blank" rel="noopener">Discord</a>.</div>
