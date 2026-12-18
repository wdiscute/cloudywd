# API

Other mods and scripts can use the static methods in `com.wdiscute.artisan.ArtisanMachinesAPI`. Call anything that changes a machine or a player on the server.

```java
ArtisanMachinesAPI.parseModifier("""
        { "type": "artisan_machines:multiply_output", "multiplier": 2 }
        """, level.registryAccess())
        .ifPresent(modifier -> ArtisanMachinesAPI.addPlayerModifier(player, modifier));
```

## Player modifiers

[Player modifiers](modifiers/player-modifiers) apply when the player harvests by hand and in hoppers they placed. They're kept on death.

| Method | What it does |
|---|---|
| `getPlayerModifiers(player)` | Gets the player's modifiers |
| `setPlayerModifiers(player, modifiers)` | Replaces them |
| `addPlayerModifier(player, modifier)` | Adds one |
| `removePlayerModifier(player, modifier)` | Removes that exact instance |
| `removePlayerModifiers(player, type)` | Removes all of one type, like `artisan_machines:multiply_output` |
| `hasPlayerModifier(player, type)` | Checks for one of that type |
| `clearPlayerModifiers(player)` | Removes them all |

Hoppers pick up changes the next time they run, if the player is online.

## Modifiers from JSON

These take the same JSON as datapacks (see [Modifiers](modifiers)). Pass `level.registryAccess()` as `registries`.

| Method | What it does |
|---|---|
| `parseModifier(json, registries)` | Parses one modifier. Empty if the JSON isn't a valid modifier |
| `parseModifiers(json, registries)` | Parses a JSON array. Empty list if it isn't valid |

## Machines

These all take a `level` and `pos`. If there's no machine there, they return `null`, `false`, -1 or an empty list.

| Method | What it does |
|---|---|
| `getMachine(level, pos)` | Gets the machine's block entity |
| `isMachine(level, pos)` | Checks for a machine |
| `getState(level, pos)` | `IDLE`, `WORKING` or `HARVESTABLE` |
| `isIdle`, `isWorking`, `isFinished` | Checks the state |
| `getHoursRemaining(level, pos)` | In-game hours left, or -1 if it isn't working |
| `getProgress(level, pos)` | From 0 (idle or just started) to 1 (done) |
| `setHoursRemaining(level, pos, hours)` | Sets the hours left on a working machine. 0 finishes it on the next in-game hour |
| `startWorking(level, pos, output, hours)` | Starts an idle machine without a recipe or inputs. Returns `false` if it didn't start |
| `harvest(level, pos, player)` | Harvests a finished machine and returns the items instead of dropping them. Pass `null` to skip player modifiers |
| `getModifiers(level, pos)` | Current modifiers from the recipe, settings and upgrades |
| `getUpgrades(level, pos)` | The upgrade items inside |
| `getInputs(level, pos)` | The input items inside |

Modifiers still apply to `startWorking`, so `processing_time_multiplier` changes the time and `prevent_start` can block it. `output` is a list of `ChancedStack`, the same as `chanced_results` in [machine recipes](machine-recipes/result-stacks).

## Data and recipes

| Method | What it does |
|---|---|
| `isUpgrade(stack)` | Checks whether the item is an [upgrade](modifiers/upgrade-items) |
| `getUpgrade(stack)` | Which machines the upgrade fits and its modifiers |
| `getMachineSettings(level, pos)` | The machine's [settings](machine-settings) |
| `getHopperCharges(stack)` | Charges the item gives as [hopper fuel](hopper-fuel), or 0 |
| `getRecipes(level, type)` | All recipes of a machine type, in the order machines check them |

## Events

Machines post these on the NeoForge event bus. They're in `com.wdiscute.artisan.event.MachineEvent`.

| Event | When |
|---|---|
| `StartRecipe` | Before a recipe starts. You can change its outputs, hours and modifiers, or cancel it |
| `Finished` | When a machine finishes |
| `HarvestResults` | During a harvest. You can change the items |
| `Harvested` | After a harvest |
