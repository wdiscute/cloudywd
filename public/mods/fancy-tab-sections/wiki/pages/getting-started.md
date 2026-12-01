# Getting Started

Fancy Tab Sections enables developers to make Sections for their Creative Mode Tabs. The library is designed to be Jar-in-Jar'd, meaning no extra downloads are needed for the end user.

![A Creative Mode Tab split into Sections, each with its own banner](/mods/fancy-tab-sections/wiki/images/sections-in-game.webp)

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
    jarJar(implementation("maven.modrinth:fancytabsections:6.2-NEOFORGE-1.21.1"))
}
```

`6.2-NEOFORGE-1.21.1` should be the latest version, which can be found on the Modrinth and CurseForge pages.

You can now start using the library.

<div class="wk-warn"><b>Do not add a version range to your <code>neoforge.mods.toml</code>!</b><br><br>Backwards-compatible Jar-in-Jar libraries such as FTS should not have a version range in your mods.toml. Doing so will prevent other mods from loading newer versions, possibly causing crashes!<br><br>FTS does not need to be defined in your mods.toml, as it's always included regardless.</div>

Once it's set up, head to <a href="#registering-sections">Registering Sections</a>.
