# Codec Helpers

Small types and helpers that make codecs and stream codecs shorter to write.

## Duo, Trio and Quad

`Utils.Duo`, `Utils.Trio` and `Utils.Quad` are records that hold two, three or four values, each with codec and stream codec builders.

```java
Utils.Duo<Integer, String> pair = new Utils.Duo<>(3, "cod");
pair.first();
pair.second();
```

The codec names its fields `first`, `second`, `third` and `forth` by default.

```java
Codec<Utils.Duo<Integer, String>> codec = Utils.Duo.codec(Codec.INT, Codec.STRING);
```

```json
{ "first": 3, "second": "cod" }
```

Pass a name after each codec to pick your own field names.

```java
Codec<Utils.Duo<MaybeStack, Integer>> codec = Utils.Duo.codec(
        MaybeStack.CODEC, "item",
        Codec.INT, "weight");
```

```json
{ "item": { "identifier": "minecraft:cod" }, "weight": 10 }
```

`streamCodec` builds the network version.

```java
StreamCodec<RegistryFriendlyByteBuf, Utils.Duo<MaybeStack, Integer>> streamCodec = Utils.Duo.streamCodec(
        MaybeStack.STREAM_CODEC, ByteBufCodecs.INT);
```

## Counter

`Counter<T>` counts how many times each value was added.

```java
Counter<ResourceLocation> caught = new Counter<>();
caught.add(fish);
caught.add(fish, 5);
caught.set(fish, 2);
caught.reset(fish);
int count = caught.get(fish);
```

| Method | What it does |
|---|---|
| `add(entry)` | Adds 1 |
| `add(entry, count)` | Adds `count` |
| `set(entry, count)` | Sets the count |
| `reset(entry)` | Removes the entry |
| `get(entry)` | The count, or 0 |
| `mostCommon()` | The highest count |
| `leastCommon()` | The lowest count |
| `toMap()` | A read-only map of every count |

The add, set and reset methods return the counter, so calls can be chained. It has a codec and a stream codec too.

```java
Codec<Counter<ResourceLocation>> codec = Counter.codec(ResourceLocation.CODEC);
Codec<Counter<ResourceLocation>> named = Counter.codec(ResourceLocation.CODEC, "fish_caught");
StreamCodec<ByteBuf, Counter<ResourceLocation>> streamCodec = Counter.streamCodec(ResourceLocation.STREAM_CODEC);
```

```json
{ "fish_caught": { "minecraft:cod": 4, "minecraft:salmon": 1 } }
```

## Bigger stream codec composites

Vanilla's `StreamCodec.composite` stops at six fields. `ExtraComposites.composite` goes up to thirteen, used the same way.

```java
public static final StreamCodec<RegistryFriendlyByteBuf, FishProperties> STREAM_CODEC = ExtraComposites.composite(
        ResourceLocation.STREAM_CODEC, FishProperties::fish,
        ByteBufCodecs.INT, FishProperties::weight,
        ByteBufCodecs.FLOAT, FishProperties::size,
        ByteBufCodecs.BOOL, FishProperties::canBeCaught,
        ByteBufCodecs.STRING_UTF8, FishProperties::rarity,
        ByteBufCodecs.INT, FishProperties::minY,
        ByteBufCodecs.INT, FishProperties::maxY,
        FishProperties::new
);
```

## Enums

Implement `StringRepresentableAutoForEnums` on an enum to get a `StringRepresentable` whose name is the constant in lowercase.

```java
public enum Rarity implements StringRepresentableAutoForEnums
{
    COMMON,
    RARE,
    LEGENDARY;

    public static final Codec<Rarity> CODEC = StringRepresentable.fromEnum(Rarity::values);
}
```

```json
{ "rarity": "legendary" }
```
