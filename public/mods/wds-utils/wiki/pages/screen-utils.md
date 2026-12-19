# Screen Utils

`ScreenUtils` has static helpers for drawing screens and HUDs. They keep drawing code short and keep the version-specific calls in one place, so screens port with few changes.

<div class="wk-tip">The examples use the 1.20.1 and 1.21.1 names. On 26.1 and later, <code>GuiGraphics</code> is called <code>GuiGraphicsExtractor</code>.</div>

## Images

`ScreenUtils.Image` is a texture with its size. Make it once and render it anywhere.

```java
static final ScreenUtils.Image BACKGROUND = new ScreenUtils.Image(MyMod.rl("textures/gui/background.png"), 256, 166);

BACKGROUND.render(guiGraphics, x, y);
```

| Method | What it does |
|---|---|
| `render(guiGraphics)` | At the current pose origin |
| `render(guiGraphics, x, y)` | At a position |
| `render(guiGraphics, x, y, scale)` | Scaled |
| `render(guiGraphics, x, y, xOffset, yOffset, width, height)` | Only a part of the texture, for sprite sheets |
| `renderCentered(guiGraphics, x, y)` | Centered on a position |
| `renderCentered(guiGraphics)` | Centered on the current pose origin |

Images have codecs, so they can come from data. `Image.CODEC` reads the id and size, `Image.codecFixedSize(w, h)` reads only the id.

```json
{ "identifier": "mymod:textures/gui/background.png", "texture_width": 256, "texture_height": 166 }
```

For a one-off texture, `ScreenUtils.image(guiGraphics, rl, x, y, width, height)` draws it without making an `Image`.

## Tint and alpha

Set a color before drawing an image to tint it. The color resets after each image.

```java
ScreenUtils.setColor(0xFF55FF55);
BACKGROUND.render(guiGraphics, x, y);

ScreenUtils.setAlphaF(0.5f);
BACKGROUND.render(guiGraphics, x, y);
```

| Method | What it does |
|---|---|
| `setColor(argb)` | Tint with an ARGB color |
| `setColorF(a, r, g, b)` | Tint from 0-1 values |
| `setColorI(a, r, g, b)` | Tint from 0-255 values |
| `setAlpha(alpha)` | Only the alpha, 0-255 |
| `setAlphaF(alpha)` | Only the alpha, 0-1 |
| `resetColor()` | Back to no tint |

## Text

```java
ScreenUtils.text(guiGraphics, font, Component.translatable("gui.mymod.title"), x, y, 0xFFFFFFFF, false);
ScreenUtils.centeredText(guiGraphics, font, title, centerX, y, 0xFFFFFFFF, true);
```

| Method | What it does |
|---|---|
| `text(...)` | Text at a position, from a `Component` or a `String`. Shadow is on unless you pass `false` |
| `text(..., sizeToScissor)` | Same, cut off after `sizeToScissor` pixels |
| `centeredText(...)` | Text centered on `x` |
| `scrollingText(...)` | Text that scrolls back and forth when it's wider than `minX` to `maxX` |
| `centeredScrollingText(...)` | Same, centered when it fits |

`ScreenUtils.Text` is a record of a component, color and shadow, for text you draw often.

## Items

| Method | What it does |
|---|---|
| `item(guiGraphics, stack, x, y)` | A 16x16 item |
| `item(guiGraphics, stack, x, y, poseStack, scale)` | A scaled item |
| `itemSilhouette(guiGraphics, stack, x, y, scale)` | The item drawn all black |
| `renderItem(guiGraphics, stack, rotY, rotX, rotZ, x, y, scale)` | The item in 3D, rotated |

## Shapes and colors

| Method | What it does |
|---|---|
| `fill(guiGraphics, x, y, width, height, color)` | A filled rectangle |
| `outline(guiGraphics, x, y, width, height, color)` | A rectangle outline |
| `fillGradient(guiGraphics, x, y, width, height, topLeft, topRight, bottomRight, bottomLeft)` | A rectangle with a color per corner |
| `fillGradient(guiGraphics, x, y, width, height, topLeft, bottomRight)` | A diagonal gradient |
| `lerpArgb(t, from, to)` | A color between two colors |
| `gradient(time, speed, colors...)` | A color that cycles through the colors over time |

```java
int color = ScreenUtils.gradient(System.currentTimeMillis(), 1000, 0xFFFF5555, 0xFF5555FF);
ScreenUtils.fill(guiGraphics, x, y, 50, 4, color);
```

Note that `fill` and `outline` take a width and height, not a second corner.

## Tooltips

`ScreenUtils.Tooltip` collects a tooltip while drawing and renders it once at the end, on top of everything.

```java
@Override
public void render(GuiGraphics guiGraphics, int mouseX, int mouseY, float partialTick)
{
    super.render(guiGraphics, mouseX, mouseY, partialTick);

    //slot
    if (hovered)
        ScreenUtils.Tooltip.set(stack);

    //info button
    if (overInfo)
        ScreenUtils.Tooltip.set(Component.translatable("gui.mymod.info"));

    ScreenUtils.Tooltip.render(guiGraphics, font, mouseX, mouseY);
}
```

| Method | What it does |
|---|---|
| `set(stack)` | An item's tooltip |
| `set(component)` | A one line tooltip |
| `set(list)` | A tooltip from a list of lines |
| `add(component)` | Adds a line |
| `add(index, component)` | Adds a line at a position |
| `addTranslatable(key)` | Adds a translated line |
| `addLiteral(text)` | Adds a plain line |
| `render(guiGraphics, font, x, y)` | Draws and clears it |
| `raw(...)` | Draws a tooltip right away |

## Recipe viewers

`ScreenUtils.displayRecipe(stack)` opens the recipes for an item in EMI, or in JEI when EMI isn't installed. It does nothing when neither is.

```java
if (clickedFish)
    ScreenUtils.displayRecipe(fishStack);
```
