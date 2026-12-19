# Synced Entities

`SyncedSavedDataEntity` sends an entity's saved data to clients. Whatever you write in `addAdditionalSaveData` is read back with `readAdditionalSaveData` on the client copy of the entity, so there's no need for `EntityDataAccessor`s.

## Setting it up

Implement the interface on your entity. Nothing else is needed.

```java
public class Bobber extends Entity implements SyncedSavedDataEntity
{
    int bites;

    @Override
    protected void addAdditionalSaveData(CompoundTag tag)
    {
        tag.putInt("bites", bites);
    }

    @Override
    protected void readAdditionalSaveData(CompoundTag tag)
    {
        bites = tag.getInt("bites");
    }
}
```

The data is sent when a player starts tracking the entity. A player that implements it also gets its own data when logging in.

## Sending changes

Call `syncSavedData()` on the server after changing something. It sends the data to every player tracking the entity, and to the entity itself if it's a player. On the client it does nothing.

```java
bites++;
syncSavedData();
```

To sync on a timer instead, override `savedDataSyncInterval()` with the number of ticks between syncs. It's 0 by default, which turns it off.

```java
@Override
public int savedDataSyncInterval()
{
    return 20;
}
```

## Syncing only part of it

Override `writeSyncedSavedData` and `readSyncedSavedData` to send only what the client needs.

```java
@Override
public void writeSyncedSavedData(CompoundTag tag)
{
    tag.putInt("bites", bites);
}

@Override
public void readSyncedSavedData(CompoundTag tag)
{
    bites = tag.getInt("bites");
}
```

<div class="wk-warn"><b>Projectiles must sync a subset.</b> A projectile's full saved data clears its owner on the client, so override both methods and leave the owner out.</div>

## Reacting on the client

`onSavedDataSynced()` runs on the client right after new data was read.

```java
@Override
public void onSavedDataSynced()
{
    if (bites > 3)
        level().addParticle(ParticleTypes.SPLASH, getX(), getY(), getZ(), 0, 0.1, 0);
}
```
