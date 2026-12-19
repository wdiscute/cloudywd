# MaybeStack

A `MaybeStack` is an item stack stored by id. It can point at an item from a mod that isn't installed, and turns into an `ItemStack` only when you need one. That makes it safe for configs, datapacks and compat with optional mods.

It holds an `identifier`, a `count` and a component `patch`.

## Making one

```java
new MaybeStack(Items.DIAMOND);
new MaybeStack(Items.DIAMOND, 16);
new MaybeStack(MyItems.RUBY);
new MaybeStack("othermod", "fancy_fish");
new MaybeStack(Utils.rl("othermod", "fancy_fish"), 4);
new MaybeStack(stack);
```

`MaybeStack.of` takes an id and copies the item's default components when the item exists.

```java
MaybeStack ms = MaybeStack.of(Utils.rl("othermod", "fancy_fish"));
```

`MaybeStack.EMPTY` is an empty stack.

## Using it

| Method | What it does |
|---|---|
| `toStack()` | The `ItemStack`, with the count and components. Empty if the item doesn't exist |
| `toItem()` | The `Item`, or air if it doesn't exist |
| `isEmpty()` | Whether the stack is empty or the item is missing |

```java
ItemStack stack = ms.toStack();
if (!stack.isEmpty())
    player.addItem(stack);
```

## In data

`MaybeStack.CODEC` reads it from JSON. Only `identifier` is needed, `count` defaults to 1.

```json
{
  "identifier": "minecraft:diamond",
  "count": 3,
  "data_components_patch": {
    "minecraft:custom_name": "\"Shiny\""
  }
}
```

`MaybeStack.STREAM_CODEC` sends it over the network.

<div class="wk-tip">On Forge 1.20.1 the patch is item NBT instead of data components, and on 26.x the identifier is an <code>Identifier</code>. The JSON field names are the same.</div>
