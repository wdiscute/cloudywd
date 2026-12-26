# Getting Started

LibTooltips lets developers add tooltips to their items with nothing more than translation keys. Lines can show all the time or only while holding **Shift**.

It also supports several text processors to add color or other effects. 

The library is designed to be Jar-in-Jar'd, meaning no extra downloads are needed for the end user.

## Tooltip Editor

The [Tooltip Editor](/mods/libtooltips/tooltip-editor) lets you write your tooltips on the website and see how they'll look in game. You can add effects and colors with a click, and import a lang file you already have.

![The Tooltip Editor, with a live preview of a Magic Wand's tooltip](/mods/libtooltips/wiki/images/tooltip-editor.webp)

When you're done, download the lang file and add its lines to your mod or resource pack.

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

You can then add LibTooltips to your dependencies.

```
dependencies {
    //libtooltips
    jarJar(implementation("maven.modrinth:libtooltips:4.0-NEOFORGE-1.21.1"))
}
```

`4.0-NEOFORGE-1.21.1` should be the latest version, which can be found on the Modrinth and CurseForge pages. Swap the end of it for the version you're making your mod for.

| Minecraft | Version |
|---|---|
| Forge 1.20.1 | `4.0-FORGE-1.20.1` |
| NeoForge 1.21.1 | `4.0-NEOFORGE-1.21.1` |
| NeoForge 26.1.2 | `4.0-NEOFORGE-26.1.2` |
| NeoForge 26.2 | `4.0-NEOFORGE-26.2` |
| NeoForge 26.3 | `4.0-NEOFORGE-26.3` |
| NeoForge 26.4 | `4.0-NEOFORGE-26.4` |

You can now start using the library.

<div class="wk-warn"><b>Do not add a version range to your <code>neoforge.mods.toml</code>!</b><br><br>Backwards-compatible Jar-in-Jar libraries such as LibTooltips should not have a version range in your mods.toml. Doing so will prevent other mods from loading newer versions, possibly causing crashes!<br><br>LibTooltips does not need to be defined in your mods.toml, as it's always included regardless.</div>

## Your first tooltip

Add these lines to your mod's `en_us.json`, swapping `mymod` and `my_item` for your item's id.

```json
{
  "tooltip.mymod.my_item.0": "A very fancy item.",
  "tooltip.mymod.my_item.1": "Hold it with <ltrgb>style</ltrgb>!"
}
```

Your item will now show those 2 lines as tooltip when shift is held.

Use the <a href="/mods/libtooltips/tooltip-editor">Tooltip Editor</a> to write more complex tooltips using text processors.
