# Config

Artisan Machines has two config files.

## Client

`config/artisan_machines-client.toml`

These can also be changed in game by opening **Mods**, selecting Artisan Machines and clicking **Config**.

| Option | Default | What it does |
|---|---|---|
| `bob` | 0.4 | How much machines bob while they work (0 to 99) |
| `bob_upgrade` | 0.4 | How much upgraded machines bob while they work (0 to 99) |
| `render_harvestable_indicator` | true | Shows an exclamation mark above machines that are ready to collect |
| `show_modifier_tooltips` | true | Shows what an upgrade does in its item tooltip |

## Server

`artisan_machines-server.toml`

In singleplayer worlds, these can also be changed in game by opening **Mods**, selecting Artisan Machines and clicking **Config**.

| Option | Default | What it does |
|---|---|---|
| `tick_delay` | 20 | How many ticks machines wait between updates (1 to 9999). Higher is better for performance. Also how often a [`start_recipe`](modifiers/start-recipe) chance is rolled |
| `hopper_range_x` | 4 | How far the [Artisan Hopper](hoppers) reaches east and west |
| `hopper_range_y` | 1 | How far the Artisan Hopper reaches up and down |
| `hopper_range_z` | 4 | How far the Artisan Hopper reaches north and south |
| `mini_hopper_range_x` | 2 | How far the Mini Artisan Hopper reaches east and west |
| `mini_hopper_range_y` | 1 | How far the Mini Artisan Hopper reaches up and down |
| `mini_hopper_range_z` | 2 | How far the Mini Artisan Hopper reaches north and south |
| `mushroom_log_hours` | 24 | In-game hours between each {{item mushroom_log}} attempt |
| `mushroom_log_range_x` | 3 | How far the Mushroom Log checks east and west |
| `mushroom_log_range_y` | 1 | How far the Mushroom Log checks up and down |
| `mushroom_log_range_z` | 3 | How far the Mushroom Log checks north and south |

Ranges are counted out from the block in each direction, so a range of 4 covers 9 blocks.
