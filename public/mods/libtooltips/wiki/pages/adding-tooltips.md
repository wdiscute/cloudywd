# Adding Tooltips

There are three ways to give an item tooltip lines. Every tooltip supports [Text Processors](text-effects) and vanilla `§` formatting codes.

<div class="wk-warn"><b>It's highly recommended to use the <a href="/mods/libtooltips/tooltip-editor">Tooltip Editor</a> when making complex tooltips!</b></div>

## Translation keys

The simplest way. Add numbered keys to your lang file, starting at `0`.

| Key | When it shows |
|---|---|
| `tooltip.<namespace>.<item>.<n>` | Only while **Shift** is held |
| `tooltip.always.<namespace>.<item>.<n>` | All the time |

```json
{
  "tooltip.always.mymod.magic_wand.0": "<ltcolor>c=AA55FF;Crackles with energy</ltcolor>",

  "tooltip.mymod.magic_wand.0": "Right-click to cast a spell.",
  "tooltip.mymod.magic_wand.1": "Sneak and right-click to switch spells."
}
```

![A Stick's tooltip with a purple always line and the Shift hint below it](/mods/libtooltips/wiki/images/translation-keys.webp)

Lines are read in order until a number is missing, so `0`, `1`, `2` works but `0`, `2` only shows the first line. Up to 100 lines are read.

When an item has Shift lines, a **[Shift]** hint is added under its name so players know there's more to read. The hint shows whichever key the player has bound to **Expand Tooltip**, Left Shift by default.

Since these are normal translation keys, they can be translated like any other text, and resource packs can add or change tooltips for any item, vanilla ones included.

### Hiding lines

Set a line to `hide` to stop there. That line and every line after it won't show.

```json
{
  "tooltip.mymod.magic_wand.0": "Right-click to cast a spell.",
  "tooltip.mymod.magic_wand.1": "hide"
}
```

This is handy for translations or resource packs that want fewer lines than the original, since they can't remove keys from your lang file.

## Data components

<div class="wk-tip">Only on NeoForge 1.21.1 and newer. Forge 1.20.1 doesn't have data components.</div>

LibTooltips registers two components that hold a list of lines. Use them to give tooltips to a single stack instead of every item of that type.

| Component | When it shows |
|---|---|
| `libtooltips:tooltip_shift` | Only while **Shift** is held |
| `libtooltips:tooltip_always` | All the time |

```java
ItemStack stack = new ItemStack(Items.DIAMOND);
stack.set(Tooltips.TOOLTIP_ALWAYS, List.of("tooltip.mymod.lucky_diamond"));
stack.set(Tooltips.TOOLTIP_SHIFT, List.of("Found in a <ltrgb>very</ltrgb> lucky place."));
```

Each line can be a translation key or plain text. A key is translated first, and anything that isn't a key is shown as it is.

Since they're normal components, they work in commands too.

```
/give @s diamond[libtooltips:tooltip_always=["<ltbob>Shiny!</ltbob>"]]
```

## The ItemTooltip interface

Implement `Tooltips.ItemTooltip` on your item to build its lines in code, for tooltips that change with the stack.

```java
public class ManaCrystal extends Item implements Tooltips.ItemTooltip
{
    @Override
    public List<String> getAlwaysTooltips(ItemStack stack)
    {
        return List.of("Mana " + getMana(stack) + "/100");
    }

    @Override
    public List<String> getShiftTooltips(ItemStack stack)
    {
        return List.of("tooltip.mymod.mana_crystal.info");
    }
}
```

Return an empty list for whichever kind you don't need. Just like data components, each line can be a translation key or plain text.

## Order

Every line gets the default tooltip colour from the [Config](config) (gray, unless the player changed it) and a little indent in front.

Always lines come first, then the Shift lines. Within each, lines from data components come first, then the interface, then translation keys.

## Item names

Item names support [Text Processors](text-effects) too. Put tags in your item's name and they're resolved wherever the name is shown.

```json
{
  "item.mymod.prism": "<ltrgb>Prism</ltrgb>"
}
```

This also works for items renamed in an anvil.
