# EntryOrTag

`EntryOrTag<T>` is a single registry id or a `#tag`, for any registry. Use it for lists of items, blocks, biomes and so on in your codecs and data.

It only stores keys, and tags are looked up when matching. That means it works in data that's read before tags are loaded, like data maps, and it ports between versions without changes.

## In data

Ids are written as is, tags start with `#`.

```json
{
  "biomes": ["minecraft:river", "#minecraft:is_ocean"]
}
```

## Codecs

`EntryOrTag.codec` reads a single one, for the registry you give it.

```java
Codec<EntryOrTag<Item>> codec = EntryOrTag.codec(Registries.ITEM);
```

`EntryOrTag.listCodec` reads either a single one or a list of them, and writes single ones without the list.

```java
public static final Codec<Bait> CODEC = RecordCodecBuilder.create(instance -> instance.group(
        EntryOrTag.listCodec(Registries.BIOME).fieldOf("biomes").forGetter(Bait::biomes)
).apply(instance, Bait::new));
```

```json
{ "biomes": "#minecraft:is_ocean" }
```

## Matching

`matches` checks a holder against it. For a list, use `EntryOrTag.matchesAny`.

```java
Registry<Biome> registry = level.registryAccess().registryOrThrow(Registries.BIOME);
Holder<Biome> biome = level.getBiome(pos);

if (EntryOrTag.matchesAny(bait.biomes(), biome, registry))
    ...
```

## Getting every entry

`getHolders` returns the entry, or every entry in the tag. `EntryOrTag.getHolders` does the same for a list, with tags expanded. Handy for JEI and EMI pages.

```java
List<Holder<Item>> items = EntryOrTag.getHolders(recipe.inputs(), BuiltInRegistries.ITEM);
```

## Building them in code

```java
new EntryOrTag.Entry<>(ResourceKey.create(Registries.ITEM, Utils.rl("minecraft", "cod")));
new EntryOrTag.Tag<>(ItemTags.FISHES);
```

## Names

`getTranslation(prefix)` gives a translation key to show it by. Entries use the prefix, like `item.minecraft.cod`, and tags use `tag.` keys, like `tag.minecraft.fishes`.

```java
Component name = Component.translatable(eot.getTranslation("item"));
```
