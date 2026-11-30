# Getting Started

wd's Selling Bin adds the {{item selling_bin}}, a block that trades your items for currency. Drop something in, sell it, and take your money out.

<div class="wk-warn">The Selling Bin doesn't sell anything on its own. What can be sold, what it's worth and what you get paid with all come from datapacks. Turn on one of the <a href="#built-in-datapacks">Built-in Datapacks</a> when making your world, or <a href="#making-a-datapack">make your own</a>.</div>

{{recipe selling_bin}}

## Placing it

The Selling Bin is two blocks wide, so leave a free block beside the spot you place it on.

Breaking either half picks up the whole bin, and the bin keeps whatever was inside it.

## Selling

Right-click the bin to open it. You can also right-click it while holding a sellable item to put the stack straight in without opening it.

![The Selling Bin's screen, with the Sell button at the top, the item slot on the left, the output slot on the right and two small toggle buttons beside it](/mods/wds-selling-bin/wiki/images/selling-bin-gui.png)

| Button | What it does |
|---|---|
| Sell | Sells one item from the stack |
| Sell All | Sells the whole stack |
| Auto-Sell | Sells anything that goes in right away, without pressing a button |
| Sell Sound | Turns the bin's sounds on or off |
| Currency | Picks which currency you get paid in |

Your money shows up in the output slot. Anything that doesn't add up to a whole coin is kept inside the bin and added to your next sale, so nothing is ever lost.

## Currencies

By default the bin pays you in **Highest Possible**, the most valuable currency your money adds up to. Click the currency button to pick a specific one instead. Switching currency converts the money in the output slot too, so you can change emeralds into emerald blocks and back.

## Checking prices

Hold **Shift** while hovering any item to see what it sells for. When you're hovering a stack, the price of the whole stack is shown next to it. You can make prices always show in the [Config](config).

With EMI or JEI installed, look up the uses of the Selling Bin to see every item that can be sold and every currency, along with their prices.

## Automation

Hoppers and pipes work with the bin.

| Side | What it does |
|---|---|
| Top and sides | Puts items in. Only items that can be sold are accepted |
| Bottom | Takes your money out |

Turn on **Auto-Sell** so items are sold as soon as they arrive.
