# Registering Sections

To register a section, call [FancyTabSections#addSection](https://github.com/MC-Expanded/Fancy-Tabs-Sections/blob/1.21.1/src/main/java/net/mcexpanded/fancytabsections/FancyTabSections.java#L34-L37) inside your mod's constructor, providing a `Section`.

![Calling FancyTabSections.addSection inside a mod's constructor](/mods/fancy-tab-sections/wiki/images/add-section.png)

Fancy Tab Sections provides an example class with several implementation examples, which can be [found here](https://github.com/MC-Expanded/Fancy-Tabs-Neo/blob/1.21.1-NEOFORGE/src/main/java/net/mcexpanded/fancytabsections/FTSExampleMod.java).

There are 2 built-in, ready-to-use classes which implement Section, `SectionTextured` and `SectionColored`.

## Example

```
//this adds a solid coloured section to the CreativeModeTab registered under the ID "fancytabsections:dirty_tools"
FancyTabSections.addSection(rl("dirty_tools"),
        //identifier of the section
        new SectionColored(rl("very_dirty_tools"))
                //title to display in the "empty row" (banner) of the section
                //by default the title will use the translation key `section.[namespace].[path]`, just as shown here
                .setTitle(Component.translatable("section.fancytabsections.very_dirty_tools"))
                //background color of the "empty row" - ARGB
                .setBannerColor(0xFF1a1a2e)
                //text color - ARGB
                .setTextColor(0xFFBBAA66)
                //text shadow
                .setTextShadow(true)

                //adds an item
                .add(Items.BRUSH)
                //adds a modded item, using the DeferredItem<Item>
                .add(FTSExampleModItems.MISSINGNO)
                //adds an ItemStack
                .add(() ->
                {
                    ItemStack exampleItemStack = Items.STONE_AXE.getDefaultInstance();
                    exampleItemStack.setDamageValue(20);
                    return exampleItemStack;
                })
                //adds a registry dependent item
                .add((registry) ->
                {
                    //in this example we use the registry to access the minecraft:pickaxes tag, and all items from it!
                    return registry.lookup(Registries.ITEM)
                            .map(lookup -> lookup.get(ItemTags.PICKAXES)
                                    .map(named -> named.stream()
                                            .map(holder -> holder.value().getDefaultInstance()).toList()
                                    ).orElse(List.of()))
                            .orElseGet(List::of);
                })
);
```

You may also look at [Starcatcher, which implements this library](https://github.com/wdiscute/starcatcher/blob/v3-1.21.1/src/main/java/com/wdiscute/starcatcher/registry/SCCreativeModeTabs.java).

## Creative Mode Tabs

<div class="wk-warn">FTS does not register a Creative Mode Tab for you!</div>

You can either register your tab as usual, or use FTS's helper.

```
//register creative mode tab
FancyTabSections.registerCreativeModeTab(modEventBus, rl("fancy_things"), Items.DIAMOND);
```
