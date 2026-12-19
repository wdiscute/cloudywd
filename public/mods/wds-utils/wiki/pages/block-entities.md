# Ticking Block Entities

`TickableBlockEntity` gives every block entity the same ticker, with separate server and client ticks.

## The block entity

Implement the interface and override what you need.

```java
public class SmokerBlockEntity extends BlockEntity implements TickableBlockEntity
{
    int progress;

    @Override
    public void tickServer(ServerLevel level, BlockPos pos, BlockState state)
    {
        progress++;
    }

    @Override
    public void tickClient(Level level, BlockPos pos, BlockState state)
    {
        level.addParticle(ParticleTypes.SMOKE, pos.getX() + 0.5, pos.getY() + 1, pos.getZ() + 0.5, 0, 0.05, 0);
    }
}
```

| Method | When it runs |
|---|---|
| `tickServer(ServerLevel, pos, state)` | Every tick on the server. Calls `tick` by default |
| `tickClient(Level, pos, state)` | Every tick on the client. Calls `tick` by default |
| `tick(Level, pos, state)` | Both sides, when you don't need them apart |

## The block

Return `TickableBlockEntity.getTicketHelper` from your block's `getTicker`.

```java
@Override
public <T extends BlockEntity> BlockEntityTicker<T> getTicker(Level level, BlockState state, BlockEntityType<T> type)
{
    return TickableBlockEntity.getTicketHelper(level);
}
```

It works for any block entity, so every block in your mod can use the same line.
