# Custom Sections

You can write your own Section when the built-in ones aren't enough, usually to draw a different banner.

## Extending AbstractSectionWithTitle

This is the easiest way, as you keep every method from [Section options](advanced-features) and only have to draw the banner.

```java
public class SplitSection extends AbstractSectionWithTitle<SplitSection>
{
    public SplitSection(Identifier id)
    {
        super(id);
    }

    @Override
    public void render(GuiGraphicsExtractor guiGraphics, Font font, int topLeftX, int topLeftY)
    {
        //left half
        guiGraphics.fill(topLeftX, topLeftY, topLeftX + 81, topLeftY + 18, 0xFF553377);
        //right half
        guiGraphics.fill(topLeftX + 81, topLeftY, topLeftX + 162, topLeftY + 18, 0xFF335577);
        //title
        super.render(guiGraphics, font, topLeftX, topLeftY);
    }
}
```

The banner is 162x18, and the collapse button is drawn on top of it for you. It's then used like any other section.

```java
FancyTabSections.addSection(rl("tools"),
        new SplitSection(rl("axes"))
                .setCentered(true)
                .add(Items.DIAMOND_AXE)
);
```

## Implementing Section

You can also implement `Section` directly, if you don't want any of those methods. Only three are required.

| Method | What it does |
|---|---|
| `id()` | The ID of the section |
| `items()` | The items of the section. Keep them in a field, as it has to return the same `ConglomerateOfItems` every time |
| `render(...)` | Draws the banner, including the title |

The title, icon, collapsing and Section Index have defaults you can override. For the banner to stick to the top while scrolling, implement `StickySection` too.

The [example mod](https://github.com/MC-Expanded/Fancy-Tabs-Sections/blob/26.4/src/main/java/net/mcexpanded/fancytabsections/FTSExampleMod.java) has a full implementation, called `ExampleCustomSection`.
