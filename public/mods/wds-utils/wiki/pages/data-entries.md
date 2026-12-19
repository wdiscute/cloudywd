# Data Entries

Data entries are values your mod reads from datapacks. Packs can change them without any code, and they reload with `/reload`.

There are two kinds. A `DataEntry` is a single value that a pack replaces. A `MultiEntry` is a list that every pack can add to and remove from.

## DataEntry

Register one with an id, a codec and a default value. Keep it in a static field.

```java
public static final DataEntry<FishingSettings> FISHING_SETTINGS = DataEntry.register(
        MyMod.rl("settings/fishing"), FishingSettings.CODEC, FishingSettings.DEFAULT);
```

The value is read from `data/<namespace>/<path>.json`, so the entry above reads `data/mymod/settings/fishing.json`.

```json
{
  "bite_chance": 0.4,
  "max_wait": 200
}
```

Read it with `get()`. Until a pack sets it, it's the default.

```java
float chance = FISHING_SETTINGS.get().biteChance();
```

If the file fails to parse, the error is logged and the old value is kept.

## MultiEntry

Register one with an id and the codec of a single element.

```java
public static final DataEntry.MultiEntry<FishProperties> FISH = DataEntry.MultiEntry.register(
        MyMod.rl("fish"), FishProperties.CODEC);
```

Files are read from `data/<any namespace>/<namespace>/<path>.json`, so every pack can ship its own file under its own namespace. The entry above reads `data/mymod/mymod/fish.json`, `data/otherpack/mymod/fish.json` and so on.

Each file has an `add` list and a `remove` list. Both are optional.

```json
{
  "add": [
    { "fish": "otherpack:eel", "rarity": "rare" }
  ],
  "remove": [
    { "fish": "minecraft:cod", "rarity": "common" }
  ]
}
```

Every `add` from every file is joined into one list. Then anything that matches a `remove` entry exactly, field for field, is taken out.

```java
for (FishProperties fp : FISH.get())
    ...
```

## Syncing to clients

Entries only exist on the server by default. Add `.sync` with a stream codec to send them to players when they join and after every `/reload`.

```java
public static final DataEntry<FishingSettings> FISHING_SETTINGS = DataEntry.register(
        MyMod.rl("settings/fishing"), FishingSettings.CODEC, FishingSettings.DEFAULT)
        .sync(FishingSettings.STREAM_CODEC);

public static final DataEntry.MultiEntry<FishProperties> FISH = DataEntry.MultiEntry.register(
        MyMod.rl("fish"), FishProperties.CODEC)
        .sync(FishProperties.STREAM_CODEC);
```

For a `MultiEntry` the stream codec is for a single element.

## Datagen

`DataEntryProvider` writes an entry's file from your datagen.

```java
generator.addProvider(event.includeServer(),
        new DataEntryProvider<>(output, FISHING_SETTINGS, new FishingSettings(0.4f, 200)));
```

`DataEntryProvider.MultiEntry` writes a list file, with an optional list of entries to remove.

```java
generator.addProvider(event.includeServer(),
        new DataEntryProvider.MultiEntry<>(output, FISH, List.of(EEL, SALMON)));

generator.addProvider(event.includeServer(),
        new DataEntryProvider.MultiEntry<>(output, FISH, List.of(EEL), List.of(COD)));
```

List files are written to your own namespace, like `data/mymod/mymod/fish.json`. Call `setCustomDatapackName` to write them under another namespace instead.
