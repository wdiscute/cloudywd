# Config Screen

wd's Utils can give your mod a config screen in the mods list, built from your existing `ModConfigSpec`s. No screen code needed.

## Registering it

Call `Utils.registerConfigScreen` from your mod's constructor, after registering your configs. The number is the accent color, as ARGB.

```java
public MyMod(ModContainer container)
{
    container.registerConfig(ModConfig.Type.CLIENT, MyConfig.SPEC_CLIENT);
    container.registerConfig(ModConfig.Type.COMMON, MyConfig.SPEC_COMMON);
    Utils.registerConfigScreen(0xFF6C8CFF);
}
```

It's safe to call on a dedicated server, where it does nothing.

## What it shows

Every client, common, server and startup config of your mod gets its own group. Server configs only show in singleplayer.

Each `push` in your spec becomes a collapsible section, and the section's comment shows under its name. The sidebar lists every group and jumps to it on click.

Each value picks a widget from its type.

| Value | Widget |
|---|---|
| Boolean | Toggle switch |
| Enum | Arrows that cycle through the allowed values |
| Number with a range of 1000 or less | Slider with a number box |
| Number with a bigger range, or no range | Number box |
| String | Text box |
| List | Comma separated text box |
| `ConfigColor` | Color swatch with a picker and a hex box |
| `ConfigItem` | Item icon with an id box that autocompletes on **Tab** |

Hovering a value shows its comment and default. Values that need a restart (`worldRestart()` or `gameRestart()`) get a `*` next to their name and say so in the tooltip.

Edits aren't applied until **Save**. Changed values are marked, and the footer can revert them all. Each row also has a button to reset it to its default. **Ctrl + F** jumps to the search box, which filters by name and path.

## Names

A value's name comes from its `translation(...)` key when that key exists in your lang file. Otherwise the path is turned into a name, so `x_offset` shows as "X offset".

```java
public static final ModConfigSpec.DoubleValue HUD_SCALE = BUILDER
        .comment("Size of the hud")
        .translation("mymod.configuration.hud_scale")
        .defineInRange("scale", 1.5, 0.1, 6);
```

## Colors

`ConfigColor.define` adds a color value. It's stored as a `#RRGGBB` string, or `#AARRGGBB` when alpha is on. Pass the builder with any `comment` or `push` already applied.

```java
public static final ConfigColor HUD_COLOR = ConfigColor.define(BUILDER
        .comment("Color of the hud"), "color", 0xFF6C8CFF, false);

public static final ConfigColor HUD_BACKGROUND = ConfigColor.define(BUILDER
        .comment("See-through background color"), "background", 0x80000000, true);
```

`get()` returns the color as an ARGB int.

```java
int color = MyConfig.HUD_COLOR.get();
```

## Items

`ConfigItem.define` adds an item value, stored as an item id.

```java
public static final ConfigItem FAVOURITE_ITEM = ConfigItem.define(BUILDER
        .comment("Item shown on the hud"), "favourite_item", "minecraft:diamond");
```

`get()` returns a [MaybeStack](maybestack), so an id from a missing mod won't crash.

```java
ItemStack stack = MyConfig.FAVOURITE_ITEM.get().toStack();
```
