# Advanced Features

This page expects you to already have a tab with sections. If you don't, start with [Registering Sections](registering-sections).

## Section options

These work on every built-in section, and can be chained like `add`.

| Method | What it does |
|---|---|
| `setTitle(title)` | Replaces the default title, with a `Component` or a `String` |
| `setRenderTitle(false)` | Hides the title on the banner. It's still used in the Section Index |
| `setCentered(true)` | Centers the title |
| `setTitleOffset(x, y)` | Moves the title. The default is `5, 5` |
| `setTextColor(color)` | Color of the title |
| `setTextOutline(color)` | Adds an outline to the title |
| `setTextShadow(false)` | Removes the shadow of the title |
| `setSticky(false)` | Stops the banner from sticking to the top while scrolling |
| `setCollapsible(false)` | Stops players from collapsing the section |
| `setCollapsedByDefault(true)` | Starts collapsed, until the player expands it |
| `setDisplayItem(registry -> stack)` | Icon in the Section Index. The default is the first item |
| `setShowInIndex(false)` | Hides the section from the Section Index |

The sections a player collapses or expands are remembered between sessions.

### Banner options

| Method | Works on | What it does |
|---|---|---|
| `setTextureInsideRow()` | Both | Shrinks the banner by 1 pixel on each side, so it sits inside the row |
| `setBannerBorderColor(color)` | `SectionColored` | Color of the border. Call it after `setBannerColor`, which resets it |
| `setTexture(id)` | `SectionTextured` | Uses another texture from the `fancy_tab_section` folder |
| `setTextureRaw(id)` | `SectionTextured` | Uses a texture from anywhere, with its full path |
| `setHorizontalSize(width)` and `setVerticalSize(height)` | Both | Size of the banner, for textures which aren't 162x18 |
| `setTextureOffset(x, y)` | `SectionTextured` | Moves the texture |
| `setOffsetX(x)` and `setOffsetY(y)` | `SectionColored` | Shrinks the banner by this much on both sides |

## Animated banners

`SectionAnimatedTextured` plays a texture with all the frames stacked vertically. It goes in the same folder as a normal banner, so 18 frames of 162x18 make a 162x324 image.

```java
FancyTabSections.addSection(rl("tools"),
        new SectionAnimatedTextured(rl("shiny_things"))
                .setFrames(18)
                .setFrameTimeInMS(200)
                .add(Items.GOLD_INGOT)
);
```

Call `setFrames` and `setFrameTimeInMS` first, as the other methods return a `SectionTextured`.

## Changing a section while it renders

`setOnRenderConsumer` runs every time the banner is drawn, and gives you the section to change.

```java
new SectionColored(rl("rainbow"))
        .setOnRenderConsumer(section ->
                section.setBannerColor(Color.HSBtoRGB((System.currentTimeMillis() % 5000L) / 5000f, 1f, 1f)))
```

## Items from the registry

Some items need the registries, like the ones with enchantments. `add` can take a function that receives the `RegistryAccess` and returns a list of stacks.

```java
.add(registry ->
{
    ItemStack sword = Items.DIAMOND_SWORD.getDefaultInstance();
    sword.enchant(registry.holderOrThrow(Enchantments.UNBREAKING), 3);
    return List.of(sword);
})
```

It runs again on world join and `/reload`.

## Expandable slots

An `ExpandableSlot` groups several items into a single slot, which opens and closes when clicked. All of its items can still be found in the search.

```java
FancyTabSections.addSection(rl("tools"),
        new SectionColored(rl("materials"))
                .add(new ExpandableSlot(
                        ConglomerateOfItems.create()
                                .add(Items.IRON_SWORD)
                                .add(Items.IRON_PICKAXE)
                                .add(Items.IRON_AXE))
                        .setIcon(Items.IRON_INGOT::getDefaultInstance)
                        .setTitle(Component.translatable("gui.mymod.iron_tools")))
);
```

`ConglomerateOfItems` has the same `add` methods as a section. The icon and title are optional, and use the first item and the name of the icon by default. With only one item, it's shown as a normal slot.

## Section order

Sections can be placed next to another one, which is useful to add sections to the tab of another mod.

```java
FancyTabSections.addSectionBefore(rl("tools"), rl("axes"), new SectionColored(rl("shovels")).add(Items.IRON_SHOVEL));
FancyTabSections.addSectionAfter(rl("tools"), rl("axes"), new SectionColored(rl("hoes")).add(Items.IRON_HOE));
```

The second ID is the section to place it next to. It has to be registered already, or yours goes at the end.

## Sections of other mods

Mods can load in any order, so wait for `FMLCommonSetupEvent` before using the sections of another mod. By then, every mod has registered theirs.

`getSection` gives you any section by its ID, or `null` if there is none. You can use it to add items to a section which already exists.

```java
private void commonSetup(FMLCommonSetupEvent event)
{
    event.enqueueWork(() ->
    {
        Section<?> axes = FancyTabSections.getSection(Identifier.fromNamespaceAndPath("othermod", "axes"));
        if (axes != null)
            axes.add(MyItems.RUBY_AXE);
    });
}
```

## Tab settings

`TabSettings` changes the whole tab instead of a single section. Set everything in one call, as a second call replaces the first.

```java
FancyTabSections.setTabSettings(rl("tools"),
        new TabSettings()
                .setTitleColor(0xFF7A5230)
                .setShowIndex(false)
);
```

| Method | What it does |
|---|---|
| `setTitleColor(color)` | Color of the tab's title |
| `setShowTitle(false)` | Hides the tab's title |
| `setAlignedRight(true)` | Moves the tab's button to the right side |
| `setTabsBefore(ids...)` | Tabs which appear before this one |
| `setTabsAfter(ids...)` | Tabs which appear after this one |
| `setShowIndex(false)` | Hides the Section Index and its button |
| `setIndexHighlightColor(color)` | Color over the current section in the index. Keep it partially transparent |
| `setIndexOutlineColor(color)` | Color around the hovered slot in the index |

`setTabsBefore` and `setTabsAfter` only work on tabs registered with `registerCreativeModeTab`.

### Tab textures

| Method | Files, inside `assets/<namespace>/textures/gui/` | Size |
|---|---|---|
| `setTexture(id)` | `sprites/<path>_top_selected.png`, `_top_unselected`, `_bottom_selected` and `_bottom_unselected` | 26x32 |
| `setScrollbarTexture(id)` | `sprites/<path>.png` | 12x15 |
| `setIndexTexture(id)` | `<path>/slot_border.png`, `slot_border_top.png` and `slot_border_bottom.png` | 24x24 |
| | `<path>/scroll_up.png` and `scroll_down.png` | 24x8 |
| | `<path>/toggle_collapsed.png` and `toggle_expanded.png` | 8x8 |

`setBackgroundTexture(id)` takes the full path of a 256x256 image instead, like `rl("textures/gui/my_background.png")`.

## Vanilla tabs

Sections can be added to any tab, including vanilla ones. By default they replace the items the tab already had.

Use `setKeepOriginalItems` to keep those items, in their own section at the top.

```java
Identifier combat = Identifier.withDefaultNamespace("combat");

FancyTabSections.setTabSettings(combat, new TabSettings().setKeepOriginalItems(true));
FancyTabSections.addSection(combat,
        new SectionColored(rl("more_combat"))
                .add(MyItems.RUBY_SWORD)
);
```

`setOriginalSection(section)` lets you use your own section for them, with your own title and banner.

## Items added by other mods

Items added to your tab with `BuildCreativeModeTabContentsEvent` are shown in an "Other" section at the bottom, unless one of your sections already has them.

Use `setShowOtherSection(false)` in the tab settings to hide it, or `setOtherSection(section)` to use your own section.

## Refreshing a tab

Items are reloaded on world join and `/reload`. If yours change while playing, like with a config, call `refreshTab` to update the tab and the search.

```java
FancyTabSections.refreshTab(rl("tools"));
```

It does nothing on the server.

## Custom sections

If none of this is enough, you can write [your own Section](custom-sections).
