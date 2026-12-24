# Fish Crates

A {{item fish_crate}} holds up to 1,000 fish of any kind, and you can see your catches pile up inside as it fills.

![A fish crate filled with fish](images/fish-crate.webp)

{{recipe fish_crate}} {{items fish_crate}}

## Storing Fish

Right click the crate with a fish to put the whole stack inside. It takes every Starcatcher fish, along with cod, salmon, pufferfish and tropical fish.

It works with any item in the `#starcatcher:storable_fishes` tag, which includes raw fish from most other mods. Datapacks can add more items to it.

Right click it without a fish to open it. From there you can also shift click fish from your inventory to store them.

## Taking Fish Out

Fish of the same kind share a slot, so a big collection stays easy to look through. Click a slot with a plus on it to expand it and see each fish, with golden ones first and the rest from biggest to smallest.

![The fish crate screen, with a slot for each kind of fish](images/fish-crate-ui.webp)

| Click | What it does |
|---|---|
| Left click | Takes a stack of that fish, or expands the slot if it has a plus. |
| Right click | Takes a single fish. |
| Shift click | Moves the fish to your inventory. On a slot with a plus, it moves every fish of that kind. |

## Moving a Crate

Break a crate and it keeps every fish inside, so you can carry it to its new home. A fish crate can't be put inside shulker boxes.

## Automation

Hoppers can put fish in and take them out. A comparator next to the crate gives a stronger signal the more fish it has.

## Changing The Limit

The most fish a crate can hold is set by "Max Fish Crate Fish" in Starcatcher's server config, up to 1,000.
