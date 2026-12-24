# Audit and roadmap

## Bugs found and fixed

| Bug | Fix |
| --- | --- |
| Characters stood in front of furniture in eight rooms, hiding stickers | Moved the characters and the furniture around them |
| Glow behind string lights and the neon star showed as pale patches on the wall | Removed those glows |
| Houses crowded each other and labels overlapped on the map | Spread the plots, lowered the largest opening zoom |
| Clouds hid houses | Made them fainter |
| Coins and buttons showed behind the title screen | Hidden until Play |
| A tap or focus on a house card while it slid in could scroll the whole page and cut off the top buttons for the rest of the room | The page can no longer scroll, and every screen size is tested for it |
| Finishing the cottage after buying the bakery early showed a card saying the bakery was still shut | That card and the "is open" message are skipped |
| Momo and Bear were cropped in the festival photo | Moved the group inward |

## Covered by the test suite

- All ten rooms can be finished, one real drag per sticker.
- Wrong drops and interrupted drags never lose a sticker; a reload mid-room keeps progress.
- Version 1 saves migrate and damaged saves are repaired.
- The festival runs once, survives being interrupted, and the town stays festive.
- A fourth plot added as data alone gets a road and a working house.
- Four screen sizes from 320 x 568 to 1440 x 900, with no console errors or warnings.

Script time per frame with the CPU slowed 4x, on a desktop test browser: map 3.9 ms median, drag 0.2 ms median. The 28-sticker room loads in 3.2 s under the same limit. This measures script only.

## Still to check

- Real phones: frame rate including the GPU, and memory on older devices.
- iOS Safari: touch, sound, saving photos.
- Installing the app, playing offline, the Share sheet.
- Sound and music by ear.

## Balance

- **Early unlock for House 2: 300 coins.** It was 750, which House 1 (450 coins at most) could never pay for. Two clean rooms now pay exactly 300, so a player can open the bakery before the balcony.
- **Coins buy nothing after House 2.** Town decorations are the natural use, and they fit the plot-based map.

## Monetization (nothing here is implemented)

Order matters: prove that players return before charging anyone.

### 1. Rewarded ad for a hint

- **Offer:** hints stay free and unlimited as they are now, and the 10-second idle hint never goes away. The ad buys back the no-hint bonus after a hint was used, or doubles a finished room's coins.
- **Why not sell hints:** a stuck player who meets an ad leaves. A happy player with a finished room may watch one.
- **Where it connects:** the finish screen, plus one new coin source in `src/20-save.js`.
- **Rules:** the player starts every ad, never during a drag, with a daily limit.

### 2. Remove ads

- **Offer:** a one-time purchase that grants the ad rewards without the ad.
- **Needs:** something to remove. With rewarded ads only, sell it as a "supporter pack" with an exclusive sticker set.
- **Where it connects:** an entitlement checked with the store or a server. A flag in the browser's save can be edited by anyone.

### 3. VIP house

- **Offer:** a paid house beyond the story, such as an era behind the Clock House. Keep Moon Villa free: it holds the ending.
- **Where it connects:** `vip` already draws the crown. `unlock` needs a third kind beside `after` and `price`, answered by the entitlement check.
- **Preview:** make the first room free, so players buy something they have already tried.

### Before any of it

1. Add accounts or a store wrapper, because saves live in one browser and a purchase must survive a new phone.
2. Decide the audience. The art will attract children, and ads and purchases aimed at them carry legal duties (COPPA, GDPR-K, store family policies) that limit ad networks and tracking. Get advice on this before choosing an ad network.
3. Measure rooms finished per visit and next-day return first.

## Next content

1. The Clock House, whose rooms show the town in earlier eras.
2. Town decorations bought with coins.
3. Full daily sticker album, replacing the current simple gift.
