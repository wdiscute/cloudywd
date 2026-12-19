# Getting Started

wd's Utils is the library behind all my mods. It bundles the helpers they share, like a config screen, datapack-driven values, entity syncing, codecs for items and tags, and drawing helpers for screens.

It's made to keep mods easy to port. The same classes exist on every supported version, so code written against them moves between versions with few changes.

The library is designed to be Jar-in-Jar'd, meaning no extra downloads are needed for the end user.

<div class="wk-tip">This wiki covers <b>v3.5</b>. Examples use the NeoForge 1.21.1 names.</div>

## Gradle Setup

Add Kaupenjoe's maven to your repositories.

```
repositories
{
    //Kaupen
    maven {
        name = "Kaupenjoe"
        url = "https://maven.kaupenjoe.net/releases"
    }
}
```

You can then add wd's Utils to your dependencies.

```
dependencies {
    //wdutils
    jarJar(implementation("com.wdiscute:wdUtils:3.5-NEOFORGE-1.21.1"))
}
```

Swap the end of the version for the one you're making your mod for.

| Minecraft | Version |
|---|---|
| Forge 1.20.1 | `3.5-FORGE-1.20.1` |
| NeoForge 1.21.1 | `3.5-NEOFORGE-1.21.1` |
| NeoForge 26.1.2 | `3.5-NEOFORGE-26.1.2` |
| NeoForge 26.2 | `3.5-NEOFORGE-26.2` |
| NeoForge 26.3 | `3.5-NEOFORGE-26.3` |
| NeoForge 26.4.1 | `3.5-NEOFORGE-26.4.1` |

On Forge 1.20.1 use `jarJar(modImplementation(...))` instead.

<div class="wk-warn"><b>Do not add a version range to your <code>neoforge.mods.toml</code>!</b><br><br>Backwards-compatible Jar-in-Jar libraries such as wd's Utils should not have a version range in your mods.toml. Doing so will prevent other mods from loading newer versions, possibly causing crashes!<br><br>wd's Utils does not need to be defined in your mods.toml, as it's always included regardless.</div>

## What's inside

Everything lives in the `com.wdiscute.utils` package.

| Feature | What it's for |
|---|---|
| [Config Screen](config-screen) | A searchable config screen for your mod, with color and item pickers |
| [Data Entries](data-entries) | Values and lists loaded from datapacks, synced to clients |
| [Synced Entities](synced-entities) | Sync an entity's saved data to clients without data accessors |
| [MaybeStack](maybestack) | An item stack that can point at items that aren't loaded |
| [EntryOrTag](entry-or-tag) | Lists of ids and `#tags` for codecs and data |
| [Saving Data](saving-data) | Store anything with a codec in NBT |
| [Codec Helpers](codec-helpers) | Pairs, counters and bigger stream codec composites |
| [Screen Utils](screen-utils) | Images, text, tooltips and fills for screens and HUDs |
| [Ticking Block Entities](block-entities) | One ticker for every block entity |
| [Inventory Management](inventory) | Check and take item costs from a player |
| [Utils](utils) | Colors, list checks, time formatting and other small helpers |
| [Basic Items](basic-items) | Ready-made item classes |
