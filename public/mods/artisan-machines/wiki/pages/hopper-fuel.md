# Hopper Fuel

What powers the [Artisan Hoppers](hoppers) is set with the `artisan_machines:hopper_fuel` item data map, in

`data/artisan_machines/data_maps/item/hopper_fuel.json`

```json
{
  "values": {
    "minecraft:coal": 8,
    "minecraft:charcoal": 8,
    "minecraft:coal_block": 80
  }
}
```

Each entry is an item and how many charges it gives. A hopper uses one charge every time it fills or empties a machine. Only items in this list can go in the hopper's fuel slot.

By default, only {{item minecraft:coal}} is a fuel, giving 8 charges.
