# Getting Started

Fancy Tab Sections enables developers to make Sections for their Creative Mode Tabs. The library is designed to be Jar-in-Jar'd, meaning no extra downloads are needed for the end user.

![A Creative Mode Tab split into Sections, each with its own banner](/mods/fancy-tab-sections/wiki/images/sections-in-game.webp)

## Tab Generator

The [Tab Generator](/mods/fancy-tab-sections/tab-generator) lets you build your tab on the website with a live preview. You can add sections, items and textures, or import the Java class you already have.

![The Tab Generator, with a live preview of a tab](/mods/fancy-tab-sections/wiki/images/tab-generator.webp)

When you're done, download the code and lang file and add them to your mod.

## Gradle Setup

To get started, add Modrinth's maven to your repositories.

```
repositories
{
    //modrinth
    maven {
        url = "https://api.modrinth.com/maven"
    }
}
```

You can then add Fancy Tab Sections to your dependencies.

```
dependencies {
    //fancy tab sections
    jarJar(implementation("maven.modrinth:fancytabsections:7.0-NEOFORGE-1.21.1"))
}
```

`7.0-NEOFORGE-1.21.1` should be the latest version, which can be found on the Modrinth and CurseForge pages.

On Forge 1.20.1, with the `net.neoforged.moddev.legacyforge` plugin, use `modImplementation` instead.

```
dependencies {
    //fancy tab sections
    jarJar(modImplementation("maven.modrinth:fancytabsections:7.0-FORGE-1.20.1"))
}
```

You can now start using the library.

<div class="wk-warn"><b>Do not add a version range to your <code>neoforge.mods.toml</code>!</b><br><br>Backwards-compatible Jar-in-Jar libraries such as FTS should not have a version range in your mods.toml. Doing so will prevent other mods from loading newer versions, possibly causing crashes!<br><br>FTS does not need to be defined in your mods.toml, as it's always included regardless.</div>

## Older Minecraft versions

The code in this wiki is for 26.1 and newer. The methods are the same on older versions, apart from these differences.

| Version | Difference |
|---|---|
| 1.21.1 and 1.20.1 | `Identifier` is called `ResourceLocation` |
| 1.21.1 and 1.20.1 | `GuiGraphicsExtractor` is called `GuiGraphics` |
| 1.20.1 | `add` takes a `RegistryObject<Item>` instead of a `DeferredItem`. For anything else, like blocks, use `.add(() -> new ItemStack(MyBlocks.CRATE.get()))` |
| 1.20.1 | `add` can't take a whole `DeferredRegister` |
| 1.20.1 | Enchantments don't need the registry, so it's `stack.enchant(Enchantments.UNBREAKING, 3)` |

Once it's set up, head to <a href="#registering-sections">Registering Sections</a>.
