# Addon API

For mods that build on wd's Selling Bin.

## Player processors

Players can carry their own [processors](processors), which apply to everything sold in bins they own, on top of each item's own processors. Use them for things like upgrades or skills that raise prices. They're saved on the player and kept after death.

```java
SellingBinApi.addProcessor(player, processor);
SellingBinApi.removeProcessor(player, processor);
SellingBinApi.hasProcessor(player, processor);
SellingBinApi.getProcessors(player);
```

A processor is only added once, so adding one the player already has does nothing. Bins keep a copy of their owner's processors, refreshed whenever the owner is online and something is sold.

## SellingBinSellEvent

Posted on the NeoForge event bus every time a bin sells something. Change the price to make the sale worth more or less.

```java
@SubscribeEvent
public static void onSell(SellingBinSellEvent event)
{
    if (event.getSoldStack().is(Items.DIAMOND))
        event.setPrice(event.getPrice() * 2);
}
```

| Method | What it gives |
|---|---|
| `getPlayer()` | The bin's owner, or null when they're offline |
| `getSoldStack()` | A copy of the sold item, with a count of 1 |
| `getAmount()` | How many were sold |
| `getPrice()` | What the whole sale is worth, in the same units as [currency](currencies) values |
| `setPrice(int)` | Changes what the sale is worth |
| `getBlockEntity()` | The selling bin |
