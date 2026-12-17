# Timber Courtyard physics checks

Run `node --test tests/open-timber-physics.test.mjs`. The seven tests use real Havok with Babylon’s NullEngine at 120 Hz. The harness launches from the normal rails with the game’s aim, muzzle, power and impulse. It uses the public card, scene options, shared recognition code and swept landing check. It records raw collision callbacks separately to check what earned recognition. It does not inject contacts or velocities at a destination. This is a physics check. Rendered control checks are separate.

## What stayed fixed

Both Free Play cards inherit their station, three rails, opening aim, Survey and wind from the corresponding production card. At both ends the solid geometry, materials and feature tags match a production yard with all three landing disks inactive. The single powered pad remains. The loading platform is fixed. There is no additional roof fill, movable pallet, control switch, receiver, extended tee or second pad. Sky collection remains part of Delivery.

A test shot landing on the Mill Bell footprint received an ace on Delivery and no claim in Free Play. Both stopped at the usual swept height of 0.92 m. The active disk stands 7 cm higher than the passive one. On this shot a last-step contact with the active disk shifted the interpolated landing by 3.8 mm. The passive-disk control matched Free Play exactly. A neighboring carry landed at identical coordinates in both modes.

## What earned recognition

| Real flight | Result |
| --- | --- |
| Yard Gate through the two banks | Through the gallery. Repeating the shot reproduced the ledger. |
| Lumber Walk through the banks in reverse | Reverse gallery. A separate 8.1° Bank B glance earned zero. |
| Skip from either station | Second wind once per shot. Eligible post-activation travel measured 59.3 m from Gate and 43.9 m from Lumber. |
| Sloping mill roof | Up on the mill. The rebound alone did not count as Mill return. |
| Loading platform into the mill wall | Mill return with a qualified horizontal reversal. |
| Lumber Walk via the saw | Saw to mill. A different launch also earned Mill return. |
| Three top faces in order | Down the stacks and Tread run in the notebook. Only the stronger sequence earns a relationship award. |
| Top, side, top | Down the stacks only. An isolated tread side departure completed neither sequence. |

The empty maximum-power lob spent over seven seconds in flight and earned no points or RUN. The notebook follows the completed line’s recognized claims. Neither a point threshold nor a challenge clear is required.

## Existing limitation

A hard side exit ended in 1.17 s. Another launch came to rest inside the production mill roof. It reached the original 13-second cutoff on the next physics step at 13.008 s, still inside the yard. The test counted 1,075 collision callbacks and just two qualified redirects. The earlier score lab’s hidden roof fill and longer timeout are absent here. Keep the current boundary unless a subsequent geometry revision is approved.
