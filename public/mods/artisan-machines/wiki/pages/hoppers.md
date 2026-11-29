# Hoppers

{{items hopper mini_hopper}}

Artisan Hoppers automate your machines. They fill every idle machine around them with ingredients and collect the results from every ready one.

## Range

<div class="wk-warn">These are the default ranges. Modpacks can change them. Check JEI in game for the accurate values.</div>

| Hopper | Area it reaches |
|---|---|
| {{item hopper}} | 9 × 3 × 9 blocks (4 blocks out to each side, 1 up and 1 down) |
| {{item mini_hopper}} | 5 × 3 × 5 blocks (2 blocks out to each side, 1 up and 1 down) |

The hopper checks one block of its area every tick, so it takes a few seconds to get round to every machine. The ranges can be changed in the [config](config).

## Inside the hopper

Right-click the hopper to open it. It has
- **9 input slots** for ingredients to put in the machines around it
- **1 fuel slot** for what powers it
- **9 output slots** for the results it has collected

![The Artisan Hopper's screen, with 9 input slots on the left, the fuel slot in the middle and 9 output slots on the right](/mods/artisan-machines/wiki/images/hopper-gui.png)

When a machine nearby is idle, the hopper tries to start a recipe with the items in its input slots, just like you would by hand. When a machine is ready, it collects the results, but only if they all fit in its output slots.

## Fuel

Hoppers need fuel. Every time a hopper fills or empties a machine, it uses one charge.

By default, one {{item minecraft:coal}} gives 8 charges.

<div class="wk-warn">This is the fuel that comes with the mod. Modpacks can change it. Check JEI in game to see what fuels hoppers in the pack you're playing.</div>

## Connecting other hoppers and pipes

You can feed an Artisan Hopper from other hoppers or item pipes.

| Side | What it does |
|---|---|
| Top | Puts items into the input slots |
| Sides | Put items into the fuel slot |
| Bottom | Takes items out of the output slots |
