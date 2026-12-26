# Config

wd's Selling Bin has two config files. The options are split into sections, and in the file each option goes under the name of its section.

```toml
[price_tooltip]
show_price = "ALWAYS"

[bin]
render_items = true
```

## Client

`config/selling_bin-client.toml`

This can also be changed in game by opening **Mods**, selecting wd's Selling Bin and clicking **Config**.

### Price Tooltip

These go under `[price_tooltip]`. The config screen shows a preview of the tooltip that updates as you change them.

![The config screen, with a preview of the price tooltip above its options](/mods/wds-selling-bin/wiki/images/config-screen.webp)

| Option | Default | What it does |
|---|---|---|
| `show_price` | `HOLDING_SHIFT` | When an item's tooltip shows its price. `NEVER`, `ALWAYS` or `HOLDING_SHIFT` |
| `show_stack_price` | `HOLDING_SHIFT` | When the price of the whole stack is shown next to it. `NEVER`, `ALWAYS` or `HOLDING_SHIFT` |
| `only_stack_price` | false | Shows only the price of the whole stack, without the price of one item |
| `price_currency` | `HIGHEST` | Which currency prices are shown in. See below |
| `specific_currency` | `minecraft:emerald` | The currency prices are shown in when `price_currency` is `SPECIFIC`. If it isn't a currency, the highest one is used |
| `show_currency_names` | false | Writes the currency's name next to its icon and amount |

| `price_currency` | Prices are shown in |
|---|---|
| `LOWEST` | The cheapest currency |
| `HIGHEST` | The most valuable currency the price adds up to |
| `SPLIT` | Whole amounts of each currency, like 1 emerald block and 4 emeralds |
| `SPECIFIC` | The currency set in `specific_currency` |
| `VALUE` | The plain value, without a currency |

### Selling Bin

These go under `[bin]`.

| Option | Default | What it does |
|---|---|---|
| `show_planned_sale` | true | Shows what everything inside the bin would sell for when hovering the arrow |
| `render_items` | true | Shows the items inside selling bins in the world |

## Server

`selling_bin-server.toml`

This can also be changed in game by opening **Mods**, selecting wd's Selling Bin and clicking **Config**. On a dedicated server, only operators can change it.

### Selling

These go under `[selling]`.

| Option | Default | What it does |
|---|---|---|
| `selling_bin_multiplier` | 1.0 | Multiplies every price. 2 makes everything sell for double, 0.5 for half |
| `sell_once_a_day` | false | Bins keep everything put in them and sell it all when a new day starts. Turns off the Sell, Sell All and Auto-Sell buttons |
| `storage` | 1728 | How many items a bin can keep in storage, counted in items, not stacks |
