# Getting Started

wd's Selling Bin adds the {{item selling_bin}}, a block that trades your items for currency. Drop something in, sell it, and take your money out.

<div class="wk-warn">The Selling Bin doesn't sell anything on its own. What can be sold, what it's worth and what you get paid with all come from datapacks. Turn on one of the <a href="#built-in-datapacks">Built-in Datapacks</a> when making your world, or <a href="#making-a-datapack">make your own</a>.</div>

{{recipe selling_bin}}

## Placing it

The Selling Bin is two blocks wide, so leave a free block beside the spot you place it on.

Whoever places the bin becomes its owner. Sales made in it count toward the owner's advancements, even when someone else presses the button.

Breaking either half picks up the whole bin, and the bin keeps whatever was inside it, stored items included.

## Selling

Right-click the bin to open it and put what you want to sell in the item slot.

![The Selling Bin's screen, with the Sell button at the top, the item slot on the left, the output slot on the right and two small toggle buttons beside it](/mods/wds-selling-bin/wiki/images/selling-bin-gui.png)

| Button | What it does |
|---|---|
| Sell | Sells one item from the stack |
| Sell All | Sells the whole stack and everything in storage |
| Auto-Sell | Sells anything that goes in right away, without pressing a button |
| Sell Sound | Turns the bin's sounds on or off |
| Currency | Picks which currency you get paid in |

Your money shows up in the output slot. Anything that doesn't add up to a whole coin is kept inside the bin and added to your next sale, so nothing is ever lost.

Whatever is inside the bin can be seen from the outside, with the money sitting on top. This can be turned off in the [Config](config).

![A Selling Bin seen from above, full of food with emeralds lying on its cloth](/mods/wds-selling-bin/wiki/images/bin-contents.webp)

## Storage

The bin holds more than one stack. Putting a different item in the item slot, or more of an item whose stack is already full, moves what was there into storage. Shift-clicking items into the bin works the same way. When the item slot empties, the next stack comes back out of storage.

Storage holds 1728 items by default, which servers can change in the [Config](config). Once it's full, the bin won't swap out the item slot anymore.

Hover the arrow to see the money stored in the bin, how many items are in storage, and what everything inside would sell for.

![The Selling Bin's screen while hovering the arrow, showing the stored currency, 192 of 1728 stored items and the sale value](/mods/wds-selling-bin/wiki/images/stored-items.webp)

## Selling once a day

Servers can turn on `sell_once_a_day` in the [Config](config). The bin then keeps everything put in it and sells it all when a new day starts. The Sell, Sell All and Auto-Sell buttons are turned off while this is on.

## Currencies

By default the bin pays you in **Highest Possible**, the most valuable currency your money adds up to. Click the currency button to pick a specific one instead. Switching currency converts the money in the output slot too, so you can change emeralds into emerald blocks and back.

## Checking prices

Hold **Shift** while hovering any item to see what it sells for, shown with the currency's icon. When you're hovering a stack, the price of the whole stack is shown next to it in brackets.

![A stack of 16 steaks showing a price of 0.43 emeralds each and 6.88 for the stack](/mods/wds-selling-bin/wiki/images/price-tooltip.webp)

The [Config](config) lets you choose when prices show, which currency they're shown in, whether the currency's name is written next to the icon, and whether to show only the price of the whole stack.

With EMI or JEI installed, look up the uses of the Selling Bin to see every item that can be sold and every currency, along with their prices.

## Automation

Hoppers and pipes work with the bin.

| Side | What it does |
|---|---|
| Top and sides | Puts items in. Only items that can be sold are accepted |
| Bottom | Takes your money out |

Turn on **Auto-Sell** so items are sold as soon as they arrive.

![A barrel of bread feeding a Selling Bin through a hopper, with another hopper under the bin moving the emeralds to a second barrel](/mods/wds-selling-bin/wiki/images/automation.webp)

## Advancements

Selling anything for the first time earns the **First Sale** advancement. It goes to the bin's owner.
