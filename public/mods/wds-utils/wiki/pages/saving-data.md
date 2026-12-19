# Saving Data

`ValueHelper` stores and reads anything that has a codec in a `CompoundTag`. It's a shorter way to save records, lists and maps in block entities, entities and saved data.

## Storing

```java
@Override
protected void saveAdditional(CompoundTag tag, HolderLookup.Provider registries)
{
    super.saveAdditional(tag, registries);
    ValueHelper.store("stored_fish", MaybeStack.CODEC.listOf(), storedFish, tag);
    ValueHelper.store("progress", Codec.INT, progress, tag);
}
```

A `null` value is skipped.

## Reading

`read` returns an `Optional`, which is empty when the key is missing or can't be read.

```java
@Override
protected void loadAdditional(CompoundTag tag, HolderLookup.Provider registries)
{
    super.loadAdditional(tag, registries);
    storedFish = ValueHelper.read("stored_fish", MaybeStack.CODEC.listOf(), tag).orElse(List.of());
    progress = ValueHelper.read("progress", Codec.INT, tag).orElse(0);
}
```

## Codecs that need registries

Some codecs need registry access, like ones that read tags or data driven registry entries. Pass the `HolderLookup.Provider` as the last argument.

```java
ValueHelper.store("enchantments", ItemEnchantments.CODEC, enchantments, tag, registries);
enchantments = ValueHelper.read("enchantments", ItemEnchantments.CODEC, tag, registries).orElse(ItemEnchantments.EMPTY);
```
