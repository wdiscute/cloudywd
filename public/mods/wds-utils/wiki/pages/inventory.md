# Inventory Management

`InventoryManagement` checks and takes item costs from a player's inventory. Costs are lists of [MaybeStack](maybestack)s, so they can come straight from data and go above 64.

## Checking a cost

```java
List<MaybeStack> cost = List.of(new MaybeStack(Items.GOLD_INGOT, 128), new MaybeStack(Items.COD, 3));

if (InventoryManagement.hasEnoughItems(cost, player.getInventory()))
    ...
```

Counts are added up across every stack of the item.

## Paying a cost

```java
if (InventoryManagement.hasEnoughItems(cost, player.getInventory()))
    InventoryManagement.payItems(cost, player.getInventory());
```

<div class="wk-warn"><code>payItems</code> doesn't check if the player can afford it, it takes whatever is there. Always check with <code>hasEnoughItems</code> first.</div>

Both methods ignore the stack's components, and match by item only. An item listed twice in the cost isn't added together.

Both also take a `List<ItemStack>` instead of an inventory, to check or pay from any list of stacks.

## Other helpers

| Method | What it does |
|---|---|
| `getListFromInventory(inventory)` | Every non-empty stack in the inventory |
| `splitIntoItems(inventory)` | The stacks grouped by item |
| `splitIntoItems(list)` | Same, for a list of stacks |
| `new ContainerIterator(container)` | Loops over any `Container` with a for loop |

```java
for (ItemStack stack : new InventoryManagement.ContainerIterator(container))
    ...
```
