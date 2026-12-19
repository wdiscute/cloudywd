# Basic Items

Ready-made item classes for simple items, so you don't need a class per item.

| Class | What it is |
|---|---|
| `BasicItem` | A plain item |
| `SingleStackBasicItem` | Stacks to 1 |
| `FireResistantBasicItem` | Doesn't burn in fire or lava |
| `FireResistantSingleStack` | Stacks to 1 and doesn't burn |
| `BasicEquipableItem` | Armor that goes in the slot you give it |

They're all in `com.wdiscute.utils.item`, and take your item properties.

```java
public static final DeferredItem<Item> RUBY = ITEMS.register("ruby", () -> new BasicItem(new Item.Properties()));
public static final DeferredItem<Item> GOLDEN_ROD = ITEMS.register("golden_rod", () -> new FireResistantSingleStack(new Item.Properties()));
```

`BasicEquipableItem` also takes an armor material, armor type and slot.

```java
public static final DeferredItem<Item> FISHING_HAT = ITEMS.register("fishing_hat",
        () -> new BasicEquipableItem(new Item.Properties(), ArmorMaterials.LEATHER, ArmorItem.Type.HELMET, EquipmentSlot.HEAD));
```
