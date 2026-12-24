# Tournaments

Fishing tournaments let you put your skills to the test by competing against other anglers! Configure the tournament settings however you want and invite your friends over for a friendly fishing competition.

To get started, you'll just need a Tournament Stand.

{{recipe tournament_stand}} {{items tournament_stand}}

## Hosting a Tournament

Use a Tournament Stand to open the tournament screen. As the organizer, you can name the tournament, pick how it ends, choose how catches are scored and set an entry cost. Scroll over a setting to change it, and hold Shift to change it 10 times faster.

![The tournament screen, with the settings on the left and the players signed up on the right](images/tournaments.png)

Other players sign up at the same stand, and can withdraw before it starts. They can also still join after it has started. As the organizer, click the red X next to a player to remove them, which gives them their entry cost back. Click the one next to your own name to stop organizing, and the next player to open the stand takes over.

Once everyone is ready, press **Start**. Everyone signed up sees an announcement on screen when the tournament starts and when it ends, along with the winner.

You can sign up to as many tournaments as you like, but you can only play in one at a time. When one of them starts, you're taken off the others.

The scoreboard opens by itself when the tournament starts. Press **Tab** to toggle it, or pick another key in your controls. Past tournaments and their results can be looked up at any stand.

![The scoreboard during a tournament](images/tournament-scoreboard.webp)

To cancel a tournament that's already running, click **Cancel** twice. Breaking the stand cancels it too. Either way, everyone gets their entry cost back.

Operators can also manage running tournaments with [commands](commands/tournament).

## Ending

| End condition | How it ends |
|---|---|
| Duration | The tournament ends when the time runs out. |
| First To | The tournament ends as soon as someone reaches the target score. There is no time limit, and the winner is announced with how long they took. |

## Scoring Modes

Only fish count towards your score. Each tournament uses one of these scoring modes. New tournaments start on Total Catches, with **Perfect Catch 2x** turned on.

| Mode | How it scores |
|---|---|
| Complex | Each fish scores its rarity's points, plus size and perfect catch bonuses. |
| Total Catches | Each fish caught is worth 1 point. With **Perfect Catch 2x** turned on, perfect catches are worth 2. |
| Biggest & Fastest | Every species has two points up for grabs, one for the biggest catch and one for the fastest catch. Beat someone's record and you steal their point. |
| Unique Species | Each new species you catch is worth 1 point. Catching the same fish again doesn't count. |

### Complex Scoring

| Setting | What it does |
|---|---|
| Rarity points | Points for each catch, set separately for every rarity. By default, Common is worth 1 point, going up to 5 for Legendary. |
| Percentile Mult. | Bonus points for bigger fish. |
| Perfect Catch Mult. | Multiplies the points of a perfect catch. |

## Entry Cost

The organizer can make players pay to sign up. Hold the item you want as the cost in your main hand and left click the cost slot, then scroll over it to change the amount. Right click it to make the tournament free again. The cost can't be changed while anyone else is signed up.

Players need the items in their inventory to sign up. When the tournament ends, the winner takes everything that was paid in. If nobody catches a single fish, or the tournament is canceled, everyone gets their entry back. Players who are offline or dead at the end get their items when they log in or respawn.
