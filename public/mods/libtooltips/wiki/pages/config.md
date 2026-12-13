# Config

LibTooltips comes inside the mods that use it, so you might not even know you have it. It adds the extra lines you see on their items, and the **[Shift]** hint that shows more.

## Expanding tooltips

Hold **Shift** while hovering an item with a [Shift] hint to see its full description. The key can be changed in Controls, under **LibTooltips**, as **Expand Tooltip**.

## Options

The config is client-side, so every player can set it up the way they like, even on servers. On NeoForge it can be changed in-game from the Mods list. It's saved in `config/libtooltips-client.toml`.

| Option | Default | What it does |
|---|---|---|
| `enable_tooltips` | `true` | Turns every tooltip from LibTooltips on or off |
| `show_shift_hint` | `true` | Shows the [Shift] line telling you which key expands the tooltip |
| `line_before` | `false` | Adds an empty line between the [Shift] hint and the description |
| `line_after` | `false` | Adds an empty line after the description |
| `default_color` | `777777` | The colour of tooltip text that isn't coloured by anything else, as hex like `777777` or `#777777` |
| `spaces_before_tooltip` | `2` | How many spaces go in front of each line, from 0 to 10 |
