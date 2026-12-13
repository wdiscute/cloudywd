# Using in Code

[Text Processors](text-effects) aren't only for tooltips. The same resolver that reads tags in your lang file can turn any string into a `MutableComponent`, so you can use rainbow, fading and glitching text in your own screens, HUDs and widgets.

<div class="wk-warn">The resolver only works on the client. It reads translations and keybinds from the game client, so call it from client code only, never on a server.</div>

## Resolving a string

`Tooltips.resolveTagsToComponent` takes a string with tags and returns a component you can draw anywhere a `Component` goes.

```java
MutableComponent title = Tooltips.resolveTagsToComponent("<ltrgb>Magic Wand</ltrgb>");
```

Vanilla `§` formatting codes in the string work too, the same way they do in tooltip lines. Unknown or unclosed tags are left in as plain text.

## From a translation key

`Tooltips.resolveTagsToComponentFromTranslationKey` translates a key first, then resolves the tags in its text. This keeps your tags in the lang file, where they can be translated like any other text.

```java
MutableComponent title = Tooltips.resolveTagsToComponentFromTranslationKey("gui.mymod.title");
```

```json
{
  "gui.mymod.title": "<ltcolor>c=FF5555;c=5555FF;Spell Book</ltcolor>"
}
```

If the key doesn't exist, the key itself is resolved and shown, like vanilla does with missing translations.

## Passing a stack and entity

Both methods can also take an `ItemStack` and an `Entity`, which are handed to every processor in the text. The built-in tags don't use them, but [custom ones](custom-effects) can, like a tag that counts an item in the player's inventory.

```java
Player player = Minecraft.getInstance().player;
MutableComponent line = Tooltips.resolveTagsToComponent("<mymod_count>Rubies </mymod_count>", stack, player);
```

Either one can be `null`, which is what the shorter versions pass.

## Keeping it animated

Rainbow, Colour and Glitch pick their colours and letters at the moment the text is resolved. A component resolved once stays frozen on that frame, so resolve it again every frame to keep it moving.

```java
@Override
public void render(GuiGraphics guiGraphics, int mouseX, int mouseY, float partialTick)
{
    super.render(guiGraphics, mouseX, mouseY, partialTick);

    MutableComponent title = Tooltips.resolveTagsToComponentFromTranslationKey("gui.mymod.title");
    guiGraphics.drawString(font, title, 10, 10, 0xFFFFFF);
}
```

<div class="wk-tip">The example uses the 1.20.1 and 1.21.1 names. On 26.1 and later, <code>GuiGraphics</code> is called <code>GuiGraphicsExtractor</code>.</div>

Bob and Swing only move when the text is drawn as a tooltip, like with `renderComponentTooltip` or a widget's `setTooltip`. Drawn anywhere else, the letters stay still.

## Checking for tags

`Tooltips.hasTags` tells you whether a string has any known tag that's also closed, so you can skip the resolver for plain text.

```java
Component name = Tooltips.hasTags(text)
        ? Tooltips.resolveTagsToComponent(text)
        : Component.literal(text);
```

## Methods

Every method is static, on the `Tooltips` class.

| Method | What it does |
|---|---|
| `resolveTagsToComponent(String text)` | Resolves the tags in a string |
| `resolveTagsToComponent(String text, ItemStack stack, Entity entity)` | Same, passing a stack and entity to the processors |
| `resolveTagsToComponentFromTranslationKey(String key)` | Translates a key, then resolves its tags |
| `resolveTagsToComponentFromTranslationKey(String key, ItemStack stack, Entity entity)` | Same, passing a stack and entity to the processors |
| `hasTags(String text)` | Whether the string has any known tag that's closed |
| `findClosingTag(String text, String tag, int from)` | Where the closing tag for an opening tag that ends at `from` is, skipping tags of the same name nested inside it. Returns `-1` if it's never closed |
| `flattenToChars(Component component)` | Splits a component into one component per letter, each keeping its style. See [Custom Effects](custom-effects) |
| `registerProcessor(String tag, processor)` | Adds your own tag. See [Custom Effects](custom-effects) |
