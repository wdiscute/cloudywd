# Custom Effects

You can add your own tags next to the [built-in ones](text-effects). Each tag is handled by a processor, a function that turns the text inside the tag into a `MutableComponent`.

## Registering a tag

Call `Tooltips.registerProcessor` on the client, while your mod loads.

```java
Tooltips.registerProcessor("shout", (text, stack, entity) ->
        Tooltips.resolveTagsToComponent(text.toUpperCase() + "!", stack, entity));
```

`<shout>hello</shout>` now shows "HELLO!".

Tag names can use letters, numbers and underscores, and are matched without caring about case. Registering a tag that already exists replaces it, so pick names that won't clash with other mods, like starting them with your mod's name.

| Argument | What it is |
|---|---|
| `text` | Everything between the opening and closing tag, as a raw string |
| `stack` | The item whose tooltip or name is being shown. Can be null |
| `entity` | The player looking at the tooltip. Can be null |

<div class="wk-tip">Pass the text through <code>Tooltips.resolveTagsToComponent</code> like the example above, so other tags and formatting codes inside yours still work.</div>

## Example

A tag that shows how many of the item the player has in their inventory.

```java
Tooltips.registerProcessor("mymod_count", (text, stack, entity) ->
{
    int count = 0;
    if (stack != null && entity instanceof Player player)
        count = player.getInventory().countItem(stack.getItem());

    return Tooltips.resolveTagsToComponent(text + count, stack, entity);
});
```

```json
{
  "tooltip.mymod.ruby.0": "<mymod_count>You have </mymod_count> rubies."
}
```

## Styling each letter

Effects like rainbow and fading text style every letter on its own. `Tooltips.flattenToChars` splits a resolved component into one component per letter, each keeping the style it had.

```java
Tooltips.registerProcessor("mymod_alternate", (text, stack, entity) ->
{
    List<MutableComponent> chars = Tooltips.flattenToChars(Tooltips.resolveTagsToComponent(text, stack, entity));

    MutableComponent result = Component.empty();
    for (int i = 0; i < chars.size(); i++)
    {
        MutableComponent c = chars.get(i);

        //leave letters that an inner tag already coloured alone
        if (c.getStyle().getColor() == null)
            c.setStyle(c.getStyle().withColor(i % 2 == 0 ? 0xFF5555 : 0x5555FF));

        result.append(c);
    }

    return result;
});
```

Tooltips are rebuilt every frame while they're open, so reading the time in a processor is enough to animate it.

## Using tags in your own text

The same resolver can be used anywhere you show text, not just tooltips. See [Using in Code](in-code).
