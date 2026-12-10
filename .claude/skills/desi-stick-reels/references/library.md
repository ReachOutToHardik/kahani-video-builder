# The drawing library

Files in `template/web/` load in this order: `brand.config.js`, `lib.js`, `chars.js`, `words.js`, `timing.js`, then
`lib/05…98` by number, `shots.js`, `main.js`. A later file may redefine a function from an earlier one (the later one wins),
so add new things in a new numbered file rather than editing old ones.

## Coordinates and camera
- Canvas 1080×1920. Places are painted in "world" units: x about −700…1800, y −400…2300 (`ST_X0`, `ST_Y0`, `ST_W`, `ST_H`).
  The back wall meets the floor around y 1000–1260; people stand on the floor at y ≈ 1740.
- `applyCam(ctx, cam, depth)` with `cam = {x, y, z, r}`: centre, zoom, roll. `depth < 1` moves slower (parallax).
  Default full-body framing: `{x: 540, y: 1240, z: 1.15}`. Push in with `z: 1.15 + lt * .03`, drift with `handheld(t, 3)`.
- `drawPlace(ctx, cam, 'key', paintFn)` paints a place once into a cache and draws it. Two variants of one place need two keys
  (`'apt'` / `'aptN'` for night).

## Places (painted backdrops)
| Place | Call | Notes |
|---|---|---|
| Kitchen | `drawPlace(ctx, cam, 'kitchen', paintKitchen)` | tiled wall, window grill, steel plates, stove with a pressure cooker at x≈530, y≈760 (add `steam()`) |
| Kirana shop | `drawPlace(ctx, cam, 'kirana', c => paintKirana(c, 'शर्मा स्टोर'))` | draw the shopkeeper at y≈1640, s≈560, then `kiranaCounter(ctx, 420, 1420, 700)` over him |
| Classroom | `drawPlace(ctx, cam, 'classroom', paintClassroom)` | chalkboard x 84–996, y 424–936; `chalkWrite(ctx, str, x, y, size, p)` reveals text |
| Bus stop | `drawPlace(ctx, cam, 'busstop', paintBusStop)` | road y 1148–1560 (bus wheels at y≈1520 with `drawBus(ctx, x, 1520, .7, t)`), pavement from 1586 |
| Hospital | `drawPlace(ctx, cam, 'hospital', paintHospital)` | OPD door left, reception right, joined steel chairs |
| Railway platform | `drawPlace(ctx, cam, 'platform', c => paintPlatform(c, 'रामपुर जंक्शन', 'RAMPUR JN.'))` | yellow station board, canopy, tracks behind; `drawTrain(ctx, x, 1200, .9)` slides coaches in (slide x yourself) |
| Temple | `drawPlace(ctx, cam, 'temple', paintTemple)` | saffron shikhara with flag (frame wider, z≈1, to see it), lit doorway, marigold toran, bell, diyas on the steps |
| Village courtyard | `drawPlace(ctx, cam, 'village', paintVillage)` | mud walls with white patterns, clay-tile roof edge, charpai, tulsi chaura, hand pump |
| Rooftop (chhat) | `drawPlace(ctx, cam, 'roofN', c => paintRooftop(c, 1))` | night: stars, moon, lit windows, black water tanks, clothes line; `0` for day (use a different key) |
| Hostel room | `drawPlace(ctx, cam, 'hostel', paintHostel)` | bunk bed, posters, barred window, study table with lamp and books |
| Sabzi mandi | `drawPlace(ctx, cam, 'mandi', paintMandi)` | two tarp stalls with veg heaps; `sabziCart(ctx, x, y, s)` in front of a seller (seller at y≈1700) |
| ATM booth | `drawPlace(ctx, cam, 'atm', paintATM)` + `atmScreen(ctx, ['Insufficient', 'Balance'], a, '#ffb0a8')` | machine screen text per frame, glass door, slips in the bin |
| Train coach | `trainCoach(ctx, cam, t)` (not drawPlace) | sleeper berths, the countryside rushing past the windows; sit people side-on on the berth (`PROFILE_SIT`, seat y≈1130, s≈560) |
| Office meeting | `meetingScene(ctx, cam, t, {host, guest, hostPose, guestPose, screen})` | host behind a desk, guest side-on in a visitor chair; `screen: {rowState, title, rows}` adds a wall screen |
| Plain office | `officeRoom(ctx, cam, t)` | the room only; add `officeDesk`, `deskPhone`, `drawDesk` etc. |
| Modern flat | `drawPlace(ctx, cam, 'apt', c => paintApartment(c, 0))` | balcony glass, wood-slat TV wall, sofa, rug; `1` for night |
| Bedroom (night) | `drawPlace(ctx, cam, 'bed', paintBedroom)` | moonlight through blinds, bed side-on |
| Open office | `drawPlace(ctx, cam, 'office', paintOffice)` + `officeDesk(ctx, x, y)` | |
| Car showroom | `drawPlace(ctx, cam, 'showroom', paintShowroom)` + `drawCar(ctx, x, y, s, col, dark)` | |
| Park | `drawPlace(ctx, cam, 'park', paintPark)` | trees, path, lawn |
| Bank hall | `drawPlace(ctx, cam, 'bank', paintBank)` + `loanDesk(ctx, x, y)` over the officer | |
| Painted Indian room | `roomBG(ctx, cam, t, {wall, floor, curtain, night, winX, winY, photo, tube, tubeOn, switchboard, fan})` | the older home interior: window, tube light, ceiling fan |
| Rented room | `rentedRoom(ctx, cam, t, o)` | tired walls, damp patches |
| New house | `drawPlace(ctx, cam, 'house', paintHouse)` + `houseLights(ctx, t)` | fairy lights, diyas |
| Wedding mandap | `drawPlace(ctx, cam, 'mandap', paintMandap)` + `mandapLive(ctx, t)`, `petals(ctx, t)` | |
| Chai stall street | `streetBG(ctx, cam, t, {dusk})` | layered street, the stall, `kettle`, `chaiGlass`, `chalkBoard` |
| Sea and ship | `drawSky`, `drawSea`, `drawShip`, deck pieces | from the original stick-figure kit |

## People (character presets)
Use `drawStick(ctx, C2(PRESET, { x, y, s, … }))`. Presets: `HERO` (teal), `ANKIT` (orange, spiky hair), `RAHUL`, `MAA`
(saree), `PAPA` (moustache), `DADA` (grandfather), `PINKY` (ponytail), `PRIYA`, `PRIYA_G`, `BRIDE`, `ARJUN`, `AUNTY1`,
`AUNTY2` (sarees), `UNCLE`, `HALWAI`, `GUPTA`, `SHARMA`, `RAVI`, `SANA`, `JOHNY`, `OFFICER` (glasses), `EXPERT` (headset),
`SALES` (dark suit), `DOCTOR` (white coat, glasses), `TEACHER` (saree), `SHOPKEEPER`, `KID` (draw with s≈420), `DRIVER`.
Make a new one with `{ cols: [shirt, stripe], hat: 'none', belt: false, hair: hairCap('#1d1a1f', spiky), behindHead, headExtra, outfit }`
(`makeSaree(body, border, blouse, dark)` returns a saree outfit).

### `drawStick` options
`x, y` (feet), `s` (size, ≈620 full body), `flip: -1` (face left), `lean`, `bob`, `headTilt`, `squash`, `alpha`,
`shadow: false` (when seated), `arms: {L, R}`, `legs: {L, R}`: each `[a1, a2]` (shoulder/hip angle, elbow/knee bend, radians)
or `{ik: [x, y], bend: ±1}` to reach a point in body units (hand to chest ≈ `[.1, -.47]`).
Poses: `POSE.idle`, `POSE.handsUp`, `POSE.hips`, `SIT.legs` (front-on seated, hide it behind furniture), `PROFILE_SIT` (side-on seated).
`face: { eyes, mouth, look: [x, y], browAng, browOne, blink, pupil }`. Eyes: `normal` (default; keep it), `happy`, `wide`,
`smug`, `half`, `squint`, `spiral`, `x`. Mouths: `smile`, `grin`, `flat`, `frown`, `o`, `smirk`, `teeth`.
`SAD` (in shots.js) is the approved sad face. Walking: `const w = walkTo(lt, t0, t1, x0, x1, s)` then pass `x: w.x, legs: w.legs,
arms: w.arms, bob: w.bob, lean: w.lean`.

## Props worth knowing
Phone and money: `phoneScreen(ctx, x, y, s, a, t, msg)`, `notifStack(ctx, x, y, n, amount, a, t)`, `deskPhone`, `coin`,
`gullak` (piggy pot), `scoreGauge(ctx, x, y, r, score, a, label)`, `creditReport(...)`, `wallScreen(ctx, x, y, w, h, t, rowState, {title, rows})`,
`laptopDashboard`, `loanFile`, `rubberStamp(ctx, x, y, s, label, col, a)`, `closureLetter`, `cutVsOpen` (two-card comparison), `emiCalendar`.
Story beats: `thoughtBubble`, `speechBubble`, `gossipBubble`, `iconBubble`, `lightBulb`, `monthsCard` (time passes), `countdownBadge`,
`checklist`, `weddingCard`, `nameTag`, `newspaper`, `rainCloud`, `tears`, `sweat`, `burst`, `sparkle`, `confetti`, `petals`, `dustMotes`, `sunWarmth`.
Vehicles: `drawBus(ctx, x, y, s, t)`, `drawTrain(ctx, x, y, s, n)`, `autoRickshaw(ctx, x, y, s, t, flip)`, `drawCar`, `sabziCart`.
Things: `scissors`, `cardHalf`, `paperPlane`, `dustbin`, `drawChai`, `kettle`, `steam`, `kadhai`, `doli`, `drawBus`, `drawCar`, `tableLamp`,
`drawCalendar`, `drawClock`, `drawMarksheet`, `bagProp`, `booksProp`, `torchProp`.
Text: `text(ctx, str, x, y, size, fill, stroke, strokeW, font, weight, align)`, `wrapText(ctx, str, x, y, maxW, size, fill, font)`.
Painting helpers (for new places): `lin`, `rad` (gradients), `texture(c, x, y, w, h, alpha)`, `softShadow(c, draw, blur, col)`, `shade(col, k)`, `mix(a, b, t)`, `rng(seed)`.

## Every function, by file

### `lib.js`
`kf(t, keys, fn = ease)`, `rng(seed)`, `shake(t, amp, freq = 1, seed = 0)`, `path(ctx, pts, close = true)`, `rrect(ctx, x, y, w, h, r)`, `fillStroke(ctx, fill, lw = 6, stroke = INK)`, `circle(ctx, x, y, r)`, `ellipse(ctx, x, y, rx, ry, rot = 0)`, `line(ctx, x1, y1, x2, y2, lw, col = INK)`, `shadeShape(ctx, drawPath, side = 1, amt = .16, w = .45, bbox)`, `cloudShape(ctx, x, y, s, seed = 1)`, `drawCloud(ctx, x, y, s, seed = 1, alpha = 1)`, `puff(ctx, x, y, r, t, col = '#f3efe6', seed = 3, alpha = 1)`, `burst(ctx, x, y, r, n = 11, fill = '#ffd23a', seed = 5, inner = .55)`, `star5(ctx, x, y, r, rot = 0, fill = '#ffe14d')`, `sweat(ctx, x, y, s, a = 1)`, `text(ctx, str, x, y, size, fill = '#fff', stroke = INK, sw = 0, font = 'Poppins', weight = 700, align = 'center')`

### `chars.js`
`PAL`, `limbPts(ox, oy, side, a1, a2, l1, l2)`, `drawStick(ctx, o)`, `drawBandana(ctx, hx, hy, hr, col, dot, lw)`, `drawSailorHat(ctx, hx, hy, hr, lw)`, `drawCaptainHat(ctx, hx, hy, hr, lw)`, `drawFace(ctx, hx, hy, hr, f, o, sil)`, `POSE`, `ik(side, sx, sy, tx, ty, l1, l2, bend = 1)`, `sparkle(ctx, x, y, r, a = 1)`, `drawChest(ctx, x, y, s, open = 1)`

### `gait.js`
`gaitCycleLen(s, o = {})`, `gait(dist, s, o = {})`, `sneakGait(dist, s, o = {})`, `walkTo(t, t0, t1, x0, x1, s, o = {})`

### `lib/05-theme-brand.js`
`drawLogo(ctx, x, y, w, white = false, align = 'center')`, `officeWall(ctx, cam)`

### `lib/10-world-sea-ship.js`
`hex2rgb(h)`, `mix(a, b, t)`, `applyCam(ctx, cam, depth = 1)`, `drawSky(ctx, top = '#3ea6ee', bot = '#c9ecfb', y0 = -400, y1 = 1100)`, `drawSun(ctx, x, y, r, t, power = 1)`, `pillar(ctx, x, base, w, h, seed, haze = 0, sky = '#bfe6f8')`, `drawPillars(ctx, base, set = 'A', haze = 0)`, `drawSea(ctx, horizon, t, depthTo = 2600, palette = ['#7fd3e0', '#18a3c0', '#0d7fa6'])`, `drawShip(ctx, x, y, s, t, o = {})`, `deckGeom(back, vx = 540, vy = -900)`, `drawDeckFloor(ctx, back, vx = 540, vy = -1100, x0 = -600, x1 = 1680, bottom = 2400, tint = 0)`, `drawBulwark(ctx, back, h = 150, x0 = -600, x1 = 1680, col = '#a9412c')`, `drawBarrel(ctx, x, y, s, tint = 0)`, `drawCrate(ctx, x, y, w, h, tint = 0, label)`, `drawCannon(ctx, x, y, s, ang = -.08, flip = 1, tint = 0)`, `drawMast(ctx, x, top, bottom, w = 60)`, `drawRigging(ctx, x0, y0, x1, y1, rungs = 10, w = 120)`, `drawSailCorner(ctx, x, y, w, h, t)`, `drawHatch(ctx, cx, cy, w, h, depthCol = '#0b0709')`, `drawPan(ctx, x, y, s, ang, tint = 0)`, `drawLantern(ctx, x, y, s, lit = 0, t = 0)`, `drawBelowDeck(ctx, tint = 0, lightX = 540, t = 0)`, `darkness(ctx, a, col = '#050407')`, `lightShaft(ctx, x0, y0, wTop, wBot, len, a)`

### `lib/20-cast-home-props.js`
`hairCap(col = '#1d1a1f', spiky = false)`, `DADA`, `RAHUL`, `MAA`, `PAPA`, `PINKY`, `roomBG(ctx, cam, t, o = {})`, `drawSofa(ctx, x, y, w, col = '#8e2a3a')`, `sofaFront(ctx, x, y, w, col = '#8e2a3a')`, `drawBed(ctx, x, y, w, night = 0)`, `drawDesk(ctx, x, y, w, open = 1)`, `drawCalendar(ctx, x, y, s, flip = 0, night = 0)`, `drawClock(ctx, x, y, r, t, speed = 0)`, `drawMarksheet(ctx, x, y, s, stamp = 1, rot = 0)`, `rainCloud(ctx, x, y, s, t, a = 1, rain = 1)`, `thoughtBubble(ctx, x, y, w, h, from, a = 1)`, `speechBubble(ctx, x, y, w, h, tail, pop = 1)`, `jokeIcon(ctx, x, y, s, lt)`, `drawCricket(ctx, x, y, s, t, hop = 0, chirp = 0)`, `drawChai(ctx, x, y, s)`, `laughText(ctx, x, y, size, t, ph = 0, col = '#ffd23a')`, `tears(ctx, x, y, s, t, ph = 0)`

### `lib/30-painted-rooms.js`
`noiseTile()`, `texture(c, x, y, w, h, alpha, mode = 'multiply', scale = 1.6)`, `softShadow(c, draw, blur, col = 'rgba(25,12,6,.35)`, `lin(c, x0, y0, x1, y1, stops)`, `rad(c, x, y, r0, r1, stops)`, `paintOutside(c, x, y, w, h, night, sunIn)`, `paintWindow(c, wx, wy, night, o)`, `paintPhoto(c, px, py, night)`, `paintShelf(c, x, y, night)`, `paintTubeLight(c, x, y, on, night)`, `paintSwitchboard(c, x, y, night)`, `buildRoom(o)`, `roomBG(ctx, cam, t, o = {})`, `drawFanReal(ctx, fx, fy, t, night)`, `drawDoorway(ctx, x, y, w, h)`, `drawSofa(ctx, x, y, w, col = '#7e2634')`, `sofaFront(ctx, x, y, w, col = '#7e2634')`, `drawBed(ctx, x, y, w, night = 0)`, `drawDesk(ctx, x, y, w, open = 1)`

### `lib/40-street-chai-cast.js`
`layerCanvas(paint)`, `paintFar(c, dusk)`, `paintMid(c, dusk)`, `paintStall(c, s, dusk)`, `paintNear(c, dusk)`, `streetBG(ctx, cam, t, o = {})`, `stoveFlame(ctx, x, y, t)`, `steam(ctx, x, y, t, n = 3, s = 1, a = .6)`, `kettle(ctx, x, y, s, t, steamOn = true, rot = 0)`, `chaiGlass(ctx, x, y, s, fill = 1)`, `chalkBoard(ctx, x, y, price, prev, t, strike = 1, write = 1)`, `GUPTA`, `SHARMA`, `RAVI`, `PRIYA`, `AMAN`, `SANA`, `JOHNY`, `nameTag(ctx, x, y, name, a = 1)`, `newspaper(ctx, x, y, s, holes = true)`, `iconBubble(ctx, x, y, kind, dir, a, t)`, `lightBulb(ctx, x, y, a, t)`, `coin(ctx, x, y, s = 1)`, `dustMotes(ctx, t, n = 40, a = .5)`, `sunWarmth(ctx, a = .35)`

### `lib/50-places-bank-house.js`
`placeCanvas(key, paint)`, `drawPlace(ctx, cam, key, paint, depth = 1)`, `HERO`, `OFFICER`, `EXPERT`, `rentedRoom(ctx, cam, t, o = {})`, `tableLamp(ctx, x, y, on = 1)`, `paintBank(c)`, `monitorBack(ctx, x, y)`, `loanFile(ctx, x, y, s, stamp)`, `creditReport(ctx, x, y, s, flag, fixed = 0, mag = -1, t = 0)`, `rubberStamp(ctx, x, y, s, label, col, a)`, `paintHouse(c)`, `nameplate(ctx, x, y, s, a = 1)`
- `tie(ctx, x, y, s)`: a tie on a standing/sitting figure whose origin is (x, y), upright
- `gullak(ctx, x, y, s, fill)`: a clay money pot with a slot, notes peeking out as it fills
- `loanDesk(ctx, x, y)`: front panel only (drawn over the officer)
- `emiCalendar(ctx, x, y, n, a = 1)`: twelve months, each one ticked green as it lands
- `deskMonitor(ctx, x, y, t, row)`: a monitor facing us on the expert's desk, the report on it
- `monthsCard(ctx, t, a)`: "a few months later": calendar pages tearing off

### `lib/60-gauge-dashboard-house.js`
`thoughtBubble(ctx, x, y, w, h, from, a = 1)`, `scoreGauge(ctx, x, y, r, score, a = 1, label = 'CREDIT SCORE')`, `laptopDashboard(ctx, t, scan)`, `paintHouse(c)`
- `houseLights(ctx, t)`: fairy lights along the parapet and the balcony, twinkling; diyas flickering on the steps

### `lib/70-saree.js`

### `lib/80-wedding.js`
`makeSaree(body, border, blouse, dark)`, `ARJUN`, `PRIYA_G`, `BRIDE`, `AUNTY1`, `AUNTY2`, `UNCLE`, `HALWAI`, `weddingCard(ctx, x, y, s, a, t)`, `countdownBadge(ctx, x, y, n, a)`, `kadhai(ctx, x, y, s, t)`, `gossipBubble(ctx, x, y, str, a, big = false)`, `creditReportDup(ctx, x, y, s, flag, fixed = 0, mag = -1, t = 0)`, `paintMandap(c)`, `mandapLive(ctx, t)`, `petals(ctx, t, n = 40, a = 1)`
- `chained(ctx, x, y, s, a, t)`: a loan file wrapped in a chain with a padlock
- `checklist(ctx, x, y, s, ticks, a)`: the wedding to-do list: three ticks and one loan still pending
- `loansBubble(ctx, x, y, n, a, stampOk = false)`: "2 LOANS" (the bank) or "1 LOAN, PAID" (Arjun)
- `doli(ctx, x, y, s, t, bride = true)`: a decorated palanquin on two poles, the bride's face at the window

### `lib/90-city-life.js`
`ANKIT`, `SALES`, `paintApartment(c, night)`, `dustbin(ctx, x, y, s, lid = 0, glow = 0)`, `paintBedroom(c)`, `paintOffice(c)`, `drawCar(c, x, y, s, col = '#d8262e', dark = '#8a1018')`, `paintShowroom(c)`, `paintPark(c)`, `gravestone(ctx, x, y, s, a = 1)`, `ghostCard(ctx, x, y, s, t, o = {})`, `scissors(ctx, x, y, s, open)`, `cardHalf(ctx, x, y, s, rot, side)`, `torchProp(c, k, h)`, `closureLetter(ctx, x, y, s, a, t, stamped)`, `deskPhone(ctx, x, y, s, buzz, t)`, `wallScreen(ctx, x, y, w, h, t, rowState, o = {})`, `paperPlane(ctx, x, y, s, rot)`, `confetti(ctx, t, a = 1)`
- `officeDesk(ctx, x, y)`: Ankit's desk, front panel and a monitor seen from the side
- `phoneScreen(ctx, x, y, s, a, t, msg)`: a big phone with an SMS
- `darkMask(ctx, alpha, holes)`: darkness with torch beams cut out of it
- `notifStack(ctx, x, y, n, amount, a, t)`: bank notifications piling up over the phone, the due growing
- `cutVsOpen(ctx, x, y, s, a, t, openStamp)`: what Ankit saw vs what the bank saw

### `lib/95-more-places.js`
`DOCTOR`, `TEACHER`, `SHOPKEEPER`, `KID`, `DRIVER`, `paintKitchen(c)`, `paintKirana(c, sign = 'जनरल स्टोर')`, `kiranaCounter(ctx, x, y, w)`, `paintClassroom(c)`, `chalkWrite(ctx, str, x, y, size, p)`, `paintBusStop(c)`, `drawBus(ctx, x, y, s, t, col = '#c0392b')`, `paintHospital(c)`, `meetingDesk(ctx, x, y, w)`, `officeRoom(ctx, cam, t, sign = true)`, `meetingScene(ctx, cam, t, o = {})`
- `officeChair(ctx, x, seatY, s, backSide)`: backSide: 0 = backrest behind (facing us), 1 = backrest on the right (facing left)

### `lib/96-places-travel-village.js`
`paintPlatform(c, name = 'रामपुर जंक्शन', nameEn = 'RAMPUR JN.')`, `drawTrain(ctx, x, y, s, n = 3, col = '#1f4f8a')`, `paintTemple(c)`, `paintVillage(c)`, `paintRooftop(c, night = 1)`, `paintHostel(c)`, `vegHeap(c, x, y, w, kind)`, `paintMandi(c)`, `sabziCart(ctx, x, y, s)`, `paintATM(c)`, `atmScreen(ctx, lines, a = 1, col = '#ffffff')`, `paintCoach(c)`, `trainCoach(ctx, cam, t, night = 0)`, `autoRickshaw(ctx, x, y, s, t = 0, flip = 1)`

### `lib/98-end-card.js`
`endCard(ctx, t, lt, o = {})`, `wrapText(ctx, str, x, y, maxW, size, fill, font = 'Poppins', weight = 700)`