# Text Processors

Wrap text in a tag to animate or change it. Tags work in every tooltip line, however it was [added](adding-tooltips), and in item names.

<div class="wk-warn"><b>It's highly recommended to use the <a href="/mods/libtooltips/tooltip-editor">Tooltip Editor</a> to make complex effects!</b></div>

```
Hold it with <ltrgb>style</ltrgb>!
```

| Tag | What it does |
|---|---|
| `<ltrgb>` | Rainbow text that scrolls through every colour |
| `<ltcolor>` | Solid colour, or a fade between colours |
| `<ltbob>` | Letters bob up and down |
| `<ltrotate>` | Letters swing side to side |
| `<ltobf>` | Letters randomly glitch out |
| `<ltkeybind>` | Shows the key a keybind is bound to |
| `<ltlangkey>` | Shows the text of another translation key |

## Options

Some tags take options. Write them at the start of the tag, each one followed by a `;`, then the text.

```
<ltbob>a=2;w=1;uniform;fast uniform bob</ltbob>
```

Options can go in any order. Anything that isn't an option is treated as the text, so the first word that isn't one ends the list.

Most options have a short and a long name, like `w=` and `wave=`, which do the same thing.

## ltrgb

Rainbow text. Every letter is a little further along the rainbow than the one before it, and the colours keep scrolling. It has no options.

```
<ltrgb>rainbow text</ltrgb>
```

## ltcolor

Colours the text. Give it one colour for solid text, or several for a fade that loops through them in order.

```
<ltcolor>c=FFAA00;orange text</ltcolor>
<ltcolor>c=FF5555;c=5555FF;red and blue fade</ltcolor>
<ltcolor>uniform;w=2;c=55FF55;c=FFFF55;c=55FFFF;whole word fades together</ltcolor>
```

| Option | Default | What it does |
|---|---|---|
| `c=` `color=` | | A colour as hex, like `FF5555`. Add it more than once for a fade |
| `w=` `wave=` | `10` | Seconds it takes to go through every colour once |
| `p=` `phase=` | `1` | How far apart in time the first and last letters are, in seconds |
| `uniform` | | Every letter shows the same colour at once |

The text can also be a translation key.

```
<ltcolor>c=FFAA00;tooltip.mymod.warning</ltcolor>
```

## ltbob

Letters bob up and down in a wave.

```
<ltbob>bobbing text</ltbob>
<ltbob>a=2;w=1;uniform;fast uniform bob</ltbob>
```

| Option | Default | What it does |
|---|---|---|
| `a=` `amplitude=` | `1` | How high the letters move, in pixels |
| `w=` `wave=` | `2.5` | Seconds for one bob |
| `p=` `phase=` | `1` | How far apart in time the first and last letters are, in seconds |
| `uniform` | | Every letter moves together |

## ltrotate

Letters swing side to side, each one around its own middle.

```
<ltrotate>swinging text</ltrotate>
<ltrotate>a=30;w=2;p=0.5;wide fast swing</ltrotate>
```

| Option | Default | What it does |
|---|---|---|
| `a=` `angle=` `amplitude=` | `15` | How far the letters swing, in degrees |
| `w=` `wave=` | `4` | Seconds for one swing |
| `p=` `phase=` | `1` | How far apart in time the first and last letters are, in seconds |
| `uniform` | | Every letter swings together |

## ltobf

Letters randomly turn into obfuscated text for a moment, like they're glitching.

```
<ltobf>glitching text</ltobf>
<ltobf>c=0.5;d=0.1;fast heavy glitch</ltobf>
<ltobf>c=0.05;d=2;rare long glitch</ltobf>
```

| Option | Default | What it does |
|---|---|---|
| `c=` `chance=` | `0.1` | Chance for each letter to glitch, from `0` (never) to `1` (always) |
| `d=` `duration=` | `0.5` | Seconds each glitch lasts before rolling again |

Each letter rolls on its own, so they don't all glitch at once. The text can also be a translation key.

## ltkeybind

Shows the key the player has bound to a keybind, using the keybind's name. Any text before it is shown in front of the key.

```
<ltkeybind>keybind=key.jump;Press </ltkeybind> to jump
```

With the default controls this shows "Press Space to jump", and it updates when the player rebinds the key. Left Shift is shown as just "Shift".

The keybind can also go at the end, as in `<ltkeybind>Press ;keybind=key.jump</ltkeybind>`.

Use `key.libtooltips.expand` to show the key that expands tooltips.

## ltlangkey

Shows the text of another translation key, with any tags inside it resolved. Use it to share text between several tooltips.

```json
{
  "tooltip.mymod.ruby.0": "<ltlangkey>tooltip.mymod.gem_info</ltlangkey>",
  "tooltip.mymod.sapphire.0": "<ltlangkey>tooltip.mymod.gem_info</ltlangkey>",

  "tooltip.mymod.gem_info": "Can be <ltcolor>c=55FFFF;polished</ltcolor> at a grindstone."
}
```

## Nesting

Tags can go inside each other, including tags of the same kind.

```
<ltbob><ltrgb>bobbing rainbow</ltrgb></ltbob>
<ltcolor>c=FF5555;red <ltcolor>c=5555FF;blue</ltcolor> red again</ltcolor>
<ltrgb>rainbow <ltcolor>c=FFFFFF;white</ltcolor> rainbow</ltrgb>
```

When two tags change the same thing, the inner one wins. A colour inside a rainbow stays that colour, and bobbing text inside rotating text only bobs. Each letter can only have one motion, either bobbing or rotating.

## Formatting codes

Vanilla `§` formatting codes work alongside tags.

```
<ltbob>§lbold §cred§r bob</ltbob>
§c§ored italic <ltrotate>rotate</ltrotate> still red§r normal
```

A code before a tag carries into it and keeps going after it, until `§r`. A tag's own colour wins over a colour code from before the tag, but a colour code inside the tag wins over the tag.

```
§c<ltcolor>c=5555FF;this is blue</ltcolor>
<ltcolor>c=5555FF;§cthis is red</ltcolor>
```
