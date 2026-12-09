# Currencies

What the Selling Bin pays with is set with the `selling_bin:selling_bin_currencies` item data map, in

`data/selling_bin/data_maps/item/selling_bin_currencies.json`

```json
{
  "values": {
    "minecraft:emerald": 100,
    "minecraft:emerald_block": 900
  }
}
```

Each entry is an item and how much one of it is worth, as a whole number. Currencies with a value of 0 or less are ignored.

## Picking values

Currency values use the same units as the `base_value` of [sellable items](sellable-items). An item with a `base_value` of 100 sells for one {{item minecraft:emerald}} in the example above, and nine of them make an {{item minecraft:emerald_block}}.

Give your cheapest currency a value that divides evenly into your prices. Anything that doesn't make a whole coin is kept in the bin until the next sale.

## How the bin uses them

In the bin, currencies are listed from cheapest to most valuable. With **Highest Possible** picked, the bin pays in the most valuable currency your money adds up to.

Players can turn currency back into other currencies. The bin counts whatever is in its output slot as money, so picking another currency converts it. Keep that in mind if one of your currencies is also worth something somewhere else.

## Tooltips

Price tooltips show each currency's icon. With `show_currency_names` on in the [Config](config), and in EMI and JEI, the currency's name is written too, using its plural name when there's more than one. The mod looks for a translation key ending in `.plural`, e.g. `item.minecraft.emerald.plural`, and uses the item's normal name if there isn't one. Add these to a resource pack's lang file for your own currencies.

```json
{
  "item.mymod.silver_coin.plural": "Silver Coins"
}
```
