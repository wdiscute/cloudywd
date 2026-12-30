# Config

Starcatcher has a client config, for how things look and sound to you, and a server config, for how the mod plays for everyone. There's also a [common config](config/common) with a single option.

![Starcatcher's config screen](images/config-screen.webp)

## Changing The Config

Open **Mods**, select Starcatcher and click **Config**. The "All Settings" button in your {{item starcatcher_guide}}'s settings opens the same screen, and so does running `/starcatcher config`.

The server config only shows there in singleplayer. On a server, operators can run `/starcatcher config list` to see every option and click one to change it, without a restart. See [Commands](commands/config).

You can also edit the files yourself. They're called `starcatcher-client.toml`, `starcatcher-server.toml` and `starcatcher-common.toml`.

## Client

### Minigame & Sounds

| Option | Default | What it does |
|---|---|---|
| Minigame Hit Delay | 0 | Shifts when your hits are registered, from -20 to 20. Change it if your hits feel early or late because of input or display delay. |
| Debug Minigame Info | Off | Shows extra text during the minigame, for debugging. |
| Enable Villager Sounds | On | Plays villager sounds when you win or lose the minigame. Tackle skins with their own sounds aren't affected. |
| Sweet-spot Hit Sounds | On | Plays a sound when you hit a sweet-spot. |
| Minigame Miss Sound | On | Plays a sound when you miss. |

### Accessibility

| Option | Default | What it does |
|---|---|---|
| Mora Jai Box Icons | On | Shows symbols on [Mora Jai Box](mora-jai-boxes) tiles to help tell the colours apart. |

### Moving & Resizing

The minigame, tournament overlay, radar, tracker, fish caught notification and tournament announcement each have their own position and scale. The easiest way to change them is in your guide's settings, where you can drag them around the screen.

![Dragging the overlays around in the guide's settings](images/moving-overlays.webp)

### Overlays & Poses

| Option | Default | What it does |
|---|---|---|
| Overlay Update Frequency | 1000 | How often the overlays refresh, in milliseconds. 1000 is once a second. |
| Show Caught Fish Overlay | On | Shows the fish you just caught above the hotbar, with its size, weight and percentile. |
| Constellations Require Spyglass | On | Constellations only show while you hold a spyglass. Turn it off to always see them at night. |
| Star Terrain Check Delay | 10 | How many ticks between checks for terrain in front of each constellation star, from 1 to 100. Lower hides stars behind mountains faster but costs more performance. |
| Fish Holding Pose | On | Players hold fish above their heads. |
| Rod Holding Pose | On | Players hold a cast rod with both hands when the other hand is empty. |

### Guide Appearance

| Option | Default | What it does |
|---|---|---|
| Remove New Fish Notif on Hover | On | Clears a new fish's notification when you hover over it. When off, you need to open its entry. |
| Size Unit | Metric | The unit for fish size. You can pick metric or imperial, or measure your fish in bananas, worms and baguettes. |
| Weight Unit | Metric | The unit for fish weight. You can pick metric or imperial, or weigh your fish in cheeseburgers, ducks and hamsters. |
| Guide Sort Order | Alphabetical | The order fish are listed in. They can also be sorted by mod, rarity, caught, caught golden, times caught, newest discovery or best percentile. You can change it from the guide's index too, where right clicking goes back to the previous one. |
| Show Golden Fish in Guide | On | Shows a fish as golden once you've caught a golden one. |
| Uncaught Fish Silhouette Color | Dark gray | The color of fish you haven't caught yet. |

## Server

### First Join

| Option | Default | What it does |
|---|---|---|
| Give Guide | On | Gives each player a guide the first time they join. |
| Give Rod | On | Gives a player a {{item starcatcher_rod}} and a guide the first time they catch something with a vanilla rod. Vanilla rods can't fish by default, so this only matters with "Disable Vanilla Rod" turned off. |
| Disable Vanilla Rod | On | Stops the vanilla {{item minecraft:fishing_rod}} from fishing. It can still be used for crafting. |

### Minigame

| Option | Default | What it does |
|---|---|---|
| Enable Fishing Minigame | On | Turn it off to catch fish without playing the minigame. |
| Minigame Treasure Chances | 2% | The chance for each sweet-spot you hit to bring up a [treasure](treasures). Every rarity has its own. |
| Skipped Minigame Treasure Chances | 5% | The chance of a [treasure](treasures/without-the-minigame) when the minigame is skipped. Every rarity has its own. |
| Hide Treasures | Off | Hides what the [treasure](treasures) is during the minigame. |
| Hide Catches | Off | Hides what's on your hook during the minigame. |

### Difficulty

These multiply the difficulty of every fish. They all start at 1 and go from 0 to 10, so 2 doubles a value and 0.5 halves it.

| Option | What it changes |
|---|---|
| Global Vanishing Rate Multiplier | How fast sweet-spots fade away. |
| Global Moving Speed Multiplier | How fast sweet-spots move. |
| Global Penalty Multiplier | How much progress you lose for missing. |
| Global Decay Multiplier | How fast you lose progress over time. |
| Global HP Multiplier | How much progress a fish needs to be caught. |
| Global Handle Speed Multiplier | How fast the handle spins. |

### Bobber

How long you wait for a bite, before baits and other modifiers. There are 20 ticks in a second.

| Option | Default | What it does |
|---|---|---|
| Minimum Ticks To Fish | 100 | The shortest wait before a fish can bite. |
| Maximum Ticks To Fish | 500 | The longest wait before a fish bites. |
| Base % Chance To Bite Per Second | 9.5 | The chance of a bite every second in between, from 0 to 100%. |

### Guide

| Option | Default | What it does |
|---|---|---|
| Enable Guide Help | On | Shows the help pages in the guide. |
| Hide Guide Entries Until Found | On | Hides a fish's name and picture until you catch it. |
| Allow Open Guide Keybind | On | Lets players open the guide with a key, without having the item. The key isn't set by default, so pick one in your controls first. |
| Enable FTBTeams Sharing | On | Shares caught fish with your team. See [Compatibility](compatibility/ftb-teams). |

### Caught Fish

| Option | Default | What it does |
|---|---|---|
| Size, Weight, Rarity & Golden NBT Saving | On | Saves these details on each fish you catch, so the item can show them. |
| Golden Fish Single Catch Only | On | Each player can only catch the golden version of a fish once. Turn it off to let them catch more. |
| Fish Model Max Scale | 1.5 | How big the model of the biggest fish is. |
| Fish Model Min Scale | 0.5 | How big the model of the smallest fish is. |

### Items & Blocks

| Option | Default | What it does |
|---|---|---|
| Enable Rod Durability | Off | Makes Starcatcher's rods wear out as you fish. |
| Worms From Bonemealing Farmland | On | Lets players find worms by using bone meal on farmland. |
| Restrict Tackle Box To Tag | On | Only lets items in the `#starcatcher:placeable_in_tackle_box` tag inside [tackle boxes](tackle-boxes). |
| Max Tackle Box Fish | 1000 | The most fish a tackle box's fish slot can hold. |
| Max Fish Crate Fish | 1000 | The most fish a [fish crate](fish-crates) can hold, up to 1,000. |
| Aquarium Fish Movement Cooldown | 20 | How many ticks fish in an [aquarium](aquariums) wait before moving again. Up to 99 random ticks are added on top. |

### Mora Jai Boxes

Set the rewards for each [box difficulty](mora-jai-boxes/difficulty) separately. Durations are in seconds, up to 3600. Each roll setting goes from 0 to 10.

| Option | Easy | Medium | Hard |
|---|---|---|---|
| Angler's Might Duration | 30 | 120 | 600 |
| Main Loot Rolls | 1 | 1 | 1 |
| Minimum Extra Rolls | 1 | 1 | 2 |
| Maximum Extra Rolls | 1 | 2 | 3 |

Set the duration to 0 to turn off the effect, Main Loot Rolls to 0 to skip the main prize, or both extra rolls to 0 to skip extras. If the maximum is below the minimum, the minimum wins. Boxes with a set prize, like a smithing template, skip the loot rolls.

### Natural Spawning

| Option | Default | What it does |
|---|---|---|
| Enable Natural Spawning | Off | Fish spawn in the water and lava where they can be caught. |
| Natural Spawning Max Rarity | Uncommon | The highest rarity that can spawn this way. |
| Enable Targeted Bait Throwing | On | Lets players throw [targeted bait](baits/throwing-targeted-bait) for a chance to spawn its fish. |

## Common

| Option | Default | What it does |
|---|---|---|
| Create Fish Without Create | Off | Lets [Create's mechanical fish](compatibility/create) be caught without Create installed. On servers, only the server's setting matters. Reload the world after changing it. |
