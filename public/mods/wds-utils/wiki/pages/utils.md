# Utils

The `Utils` class has small static helpers used all over my mods.

## Ids

```java
ResourceLocation fish = Utils.rl("mymod", "eel");
ResourceLocation cod = Utils.rl("cod");
```

`rl(path)` without a namespace uses `minecraft`.

## Lists

```java
if (Utils.containsAny(tags, "rare", "legendary"))
    ...
```

| Method | What it does |
|---|---|
| `containsAny(list, values...)` | Whether the list has at least one of the values |
| `containsAll(list, values...)` | Whether the list has every value |
| `containsNone(list, values...)` | Whether the list has none of the values |

## Null checks

| Method | What it does |
|---|---|
| `orElse(value, fallbacks...)` | The value, or the first fallback that isn't `null` |
| `ifNotNull(value, action)` | Runs the action with the value when it isn't `null` |
| `ifNull(value, action)` | Runs the action when the value is `null` |

```java
String name = Utils.orElse(customName, defaultName, "Unnamed");
```

## Colors

| Method | What it does |
|---|---|
| `toColorF(r, g, b, a)` | An ARGB int from 0-1 values |
| `toColorI(r, g, b, a)` | An ARGB int from 0-255 values |
| `intToRed(color)` | The red of a color, 0-255 |
| `intToGreen(color)` | The green of a color, 0-255 |
| `intToBlue(color)` | The blue of a color, 0-255 |

## Animation

`smooth(min, max, seconds)` goes smoothly from `min` to `max` and back, once every `seconds`. Good for pulsing HUD elements.

```java
float scale = Utils.smooth(0.9f, 1.1f, 2);
```

## Time

`calculateRealLifeTimeFromTicks` turns ticks into a short time, like `1h 5m 20s`.

```java
String time = Utils.calculateRealLifeTimeFromTicks(level.getGameTime());
```

## Other helpers

| Method | What it does |
|---|---|
| `i18nExists(key)` | Whether a translation key exists, on the client |
| `hasShiftDown()` | Whether **Shift** is held, on the client |
| `holderEntity(type)` | A `Holder` for an entity type |
| `holderEntity(ns, path)` | A `Holder` for an entity type by id |
| `alwaysTrue(...)`, `alwaysFalse(...)`, `nothing(...)` | Placeholders for method references |
| `Utils.r` | A shared `Random` |

## Teleporting

`TeleportTransition` holds a level, position, rotation and an action to run after teleporting.

```java
TeleportTransition tt = new TeleportTransition(sl, new Vec3(0, 100, 0), Vec3.ZERO, 0, 0, o -> o.fallDistance = 0);
tt.teleport(sp);
```
