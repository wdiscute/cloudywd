# Registering Sections

Everything on this page goes inside your mod's constructor. The [Tab Generator](/mods/fancy-tab-sections/tab-generator) can also write the code for you, with a preview of the tab.

## Creative Mode Tab

Sections are added to a Creative Mode Tab, so you need one first. You can register your tab as usual, or use FTS's helper.

```java
FancyTabSections.registerCreativeModeTab(modEventBus, rl("tools"), Items.DIAMOND_AXE);
```

`rl("tools")` is the ID of the tab, under your mod's namespace. The item is the icon of the tab, and its name uses the translation key `itemGroup.<namespace>.<path>`.

If the icon is a block, or an item with its own class, use `() -> new ItemStack(MyBlocks.CRATE.get())` instead.

<div class="wk-warn">FTS does not register a Creative Mode Tab for you!</div>

If you register the tab yourself, leave out its `displayItems`. Sections replace them.

## Adding a section

Call `FancyTabSections.addSection` with the ID of the tab and a new section.

```java
FancyTabSections.addSection(rl("tools"),
        new SectionColored(rl("axes"))
                .setBannerColor(0xFF1A1A2E)
                .add(Items.DIAMOND_AXE)
                .add(Items.NETHERITE_AXE)
);
```

That's all you need. Sections show up in the order you add them, and so do their items.

The title of the section uses the translation key `section.<namespace>.<path>`, so add it to your lang file.

```json
{
  "itemGroup.mymod.tools": "Tools",
  "section.mymod.axes": "Axes"
}
```

Every section needs its own ID, even in different tabs. It's also used to remember which sections the player collapsed.

Colors are ARGB, so they start with `0xFF` to be fully visible.

## Using a texture

`SectionTextured` works the same way, but draws a texture as the banner.

```java
FancyTabSections.addSection(rl("tools"),
        new SectionTextured(rl("swords"))
                .add(Items.DIAMOND_SWORD)
                .add(Items.NETHERITE_SWORD)
);
```

The texture is 162x18, and goes in `assets/<namespace>/textures/gui/fancy_tab_section/<path>.png`. For this example that's `swords.png`.

## Adding items

`add` takes more than vanilla items, and you can call it as many times as you want.

| Method | What it adds |
|---|---|
| `.add(Items.DIAMOND_AXE)` | An item |
| `.add(MyItems.RUBY)` | A modded item, from its `DeferredItem` |
| `.add(MyBlocks.CRATE)` | A modded block, from its `DeferredBlock` |
| `.add(MyItems.ITEMS)` | Every item in a `DeferredRegister.Items` |
| `.add(() -> new ItemStack(Items.ARROW, 16))` | An `ItemStack` |
| `.addItemTag(ItemTags.PLANKS)` | Every item in a tag |
| `.add(Items.AIR)` | An empty slot |

## More

Animated banners, expandable slots, tab settings and more are in [Advanced Features](advanced-features).

For full examples, check the [example mod](https://github.com/MC-Expanded/Fancy-Tabs-Sections/blob/26.4/src/main/java/net/mcexpanded/fancytabsections/FTSExampleMod.java) or [Starcatcher, which uses this library](https://github.com/wdiscute/starcatcher/blob/v3-1.21.1/src/main/java/com/wdiscute/starcatcher/registry/SCCreativeModeTabs.java).
