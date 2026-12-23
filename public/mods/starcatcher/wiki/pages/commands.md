# Commands

Every Starcatcher command starts with `/starcatcher` and can only be used by operators, or in a singleplayer world with cheats on.

Values in `<>` are needed, and the ones in `[]` can be left out. Fish use their id, like `starcatcher:aurora`, and the game suggests them as you type.

## Guide

Changes which fish players have caught in their {{item starcatcher_guide}}.

| Command | What it does |
|---|---|
| `guide award <players> <fish>` | Counts as catching that fish. Use `all` for every fish or `random` for a random one. |
| `guide award <players> <fish> <percentile> <ticks> <perfect> <golden>` | The same, but you pick how the catch went. The percentile goes from 0 to 100, and lower is bigger. |
| `guide revoke <players> <fish>` | Removes a fish from their guide. Use `all` to remove every fish. |

For example, `/starcatcher guide award @s starcatcher:aurora 5 100 true false` gives you a perfect catch in the top 5%, caught in 5 seconds.

## Give

| Command | What it does |
|---|---|
| `give <players> <fish> [golden]` | Gives a fish with a random size and weight, like a normal catch. Golden ones are always the biggest. |

This only gives the item, so it doesn't count as a catch.

## Fish of the Day

| Command | What it does |
|---|---|
| `fish_of_the_day` | Shows the current [Fish of the Day](fish-of-the-day). |
| `fish_of_the_day set <fish>` | Changes it until the next moonrise. |
| `fish_of_the_day reroll` | Picks a new random one. |

## Leaderboard

| Command | What it does |
|---|---|
| `leaderboard remove <player>` | Hides a player from the [leaderboard](stats-and-leaderboard), even if they keep fishing. |
| `leaderboard restore <player>` | Lets them show up on it again. |

## Tournament

These only work on [tournaments](tournaments) that have already started.

| Command | What it does |
|---|---|
| `tournament list` | Lists the active tournaments. Hover over one to see its scores, or click it to copy its id. |
| `tournament score <player> add <amount>` | Adds to a player's score. Use a negative amount to take points away. |
| `tournament score <player> set <amount>` | Sets a player's score. |
| `tournament catch <player> <fish> [percentile] [ticks] [perfect]` | Scores a fish as if the player had caught it, using the tournament's own rules. |
| `tournament end [tournament]` | Ends a tournament early, with a winner and prizes. |
| `tournament cancel [tournament]` | Cancels a tournament and gives everyone their entry cost back. |
| `tournament remove_player <player>` | Removes a player and gives them their entry cost back. |
| `tournament add_player <name>` | Adds a fake player to the tournament you're in, for testing. |

Without a name, `end` and `cancel` use the tournament you're in. Put names with spaces in quotes, like `"Friday Fishing"`. If two tournaments share a name, use the id instead.

## Config

Changes the server config without a restart. Learn what each option does in [Config](config).

| Command | What it does |
|---|---|
| `config` | Lists every server config. Click one to change it, or hover over it to see what it does. |
| `config <key>` | Shows a config's value, its default and what it accepts. |
| `config <key> <value>` | Changes a config. |
| `config <key> reset` | Puts a config back to its default. |

## Modifier

Puts modifiers straight on a player, so they apply no matter what rod or gear they use.

| Command | What it does |
|---|---|
| `modifier add <players> <modifier> [options]` | Adds a modifier. |
| `modifier remove <players> <modifier>` | Removes a modifier added with this command. |
| `modifier clear <players>` | Removes every modifier added with this command. |

For example, `/starcatcher modifier add @a starcatcher:extra_golden_chance {weight:0.5}` gives everyone 50% more golden chance. The [datapack generator](/mods/starcatcher/datapack-generator) lists every modifier and its options.

## Debug

Handy for modpack makers, or to find out why a fish isn't biting.

| Command | What it does |
|---|---|
| `debug why <fish>` | Checks everything a fish needs where you're standing, and shows what's stopping it. |
| `debug pool` | Lists every fish you can catch where you're standing and how likely each one is. Click one to check it with `debug why`. |
| `debug modifiers [player]` | Lists every modifier a player has and where it comes from. |
| `debug minigame [fish]` | Starts a practice minigame. You need to hold a rod in your main hand, and you don't get the fish. |
| `debug item catch_data <size> <weight> <percentile> <rarity>` | Changes the catch details of the item you're holding. |
| `debug item tackle_skin <tackle_skin>` | Puts a tackle skin on the rod you're holding. |
| `debug give_messages` | Gives you every [message in a bottle](messages-in-a-bottle). |
| `debug star_position` | Shows where in the star sky you're looking. |
| `debug showcase displays` | Places every fish on displays in three sizes. Use `plaques` for plaques instead. |
| `debug showcase entities [alive]` | Spawns every fish. They don't move unless you add `true`. |
