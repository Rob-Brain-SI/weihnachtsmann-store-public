# Veo-Prompts für die Einstiegsszene

Die Seite läuft schon mit der gezeichneten Szene. Die Clips ersetzen sie, sobald sie da sind. Prompts auf Englisch, weil Veo damit am zuverlässigsten arbeitet.

## So lieferst du die Clips
- Format: 8 Sekunden, 1080p, **ohne Ton**, ohne Text, ohne Logos.
- Clip 1 und 3 in **16:9**, Clip 2 und 4 in **9:16** (Handy).
- Dateien einfach in den Chat hängen oder nach `public/media/` ins Repository legen. Ich wandle sie in schlanke MP4/WebM um, erzeuge ein Standbild und trage sie in `src/data/site.json → hero` ein.
- Wenn ein Clip gut ist, aber am Ende springt: trotzdem schicken, ich blende Anfang und Ende ineinander.

Titel, Buttons und Schnee legt die Seite selbst darüber. Deshalb: oberes Drittel ruhig und dunkel halten, Haus in der unteren Bildhälfte.

## Gemeinsamer Stil (in jedem Prompt enthalten)
> Cinematic, photorealistic, shot on a large-format cinema camera with a 35mm lens, shallow depth of field, soft volumetric light, gentle film grain. Blue hour just after sunset, deep navy sky with faint green aurora, a full moon, steady light snowfall. Warm amber light from windows contrasts with cold blue snow. Fairytale alpine village, timeless, no modern objects, no cars, no text, no logos, no watermarks, no brand names.

## Clip 1 – Hauptszene Desktop (16:9, Loop)
> Static locked-off wide shot, no camera movement. A snow-covered alpine Christmas village at blue hour. In the lower center stands a life-size gingerbread house: brown gingerbread walls, thick white icing along the roof edges, candy decorations, two arched windows and a round-topped red front door with a green wreath, all glowing warm amber from inside. Smoke rises slowly from the chimney. To the right of the house, Santa Claus in a classic red coat lifts wrapped presents from a pile in the snow into a red wooden sleigh with golden runners; two reindeer stand harnessed in front of the sleigh, breathing visible mist. Snow-laden fir trees frame the left and right edges, small village houses with lit windows and a church tower in the background, a decorated Christmas tree with warm lights on the right. The upper third of the frame is calm dark sky with stars and a soft green aurora. Light snow falls throughout. The motion is subtle and continuous so the clip can loop seamlessly. [gemeinsamer Stil]

## Clip 2 – Hauptszene Handy (9:16, Loop)
> Static locked-off vertical shot, no camera movement. Same scene as a tall portrait composition: the glowing gingerbread house sits in the lower third, slightly left of center; to its right Santa Claus loads wrapped presents into a red sleigh with golden runners. The upper two thirds are calm, dark blue-hour sky with stars, a full moon on the right and a soft green aurora, leaving clean space for a title. Snow-covered fir trees at the lower edges. Light snow falls throughout. Subtle, continuous motion for a seamless loop. [gemeinsamer Stil]

## Clip 3 – Abflug (16:9, einmal abspielen)
> Wide shot, slow gentle camera tilt upward. Santa Claus sits in a red sleigh loaded with presents in front of a glowing gingerbread house. The reindeer start to run across the snow to the right, snow sprays from the golden runners, the sleigh lifts off the ground and climbs into the night sky, flying in a wide arc past the full moon, becoming a small silhouette against it. The village with warm lit windows stays below. Magical, joyful, cinematic. [gemeinsamer Stil]

## Clip 4 – Eintreten (9:16 und 16:9, einmal abspielen)
> Slow, smooth dolly push-in toward the round-topped red front door of a life-size gingerbread house at blue hour. The door has a green wreath with red berries and a small golden knob, framed by white icing and two candy canes. As the camera approaches, the door swings open inward by itself and warm golden light floods out until it fills the entire frame. No people. Snow falls gently. [gemeinsamer Stil]

## Optional – Stimmungsbilder für die Räume (16:9, Loop, je 5 Sekunden)
Kein echtes Produkt, keine Marken, keine Schrift. Beispiel „Die Speisekammer“:
> Static shot of a cozy wooden pantry inside a gingerbread house, warm candlelight, shelves with unlabeled glass jars, wrapped parcels with twine, bundles of cinnamon sticks and dried orange slices, a small window with snow falling outside. Subtle flicker of candlelight. No text, no labels, no logos. [gemeinsamer Stil]

Für jeden weiteren Raum schreibe ich den Prompt, sobald du die Raumliste freigegeben hast.

## Checkliste vor dem Schicken
- [ ] Kein Text, kein Logo, keine erkennbare Marke im Bild
- [ ] Weihnachtsmann klassisch (roter Mantel), keine bekannte Film- oder Werbefigur
- [ ] Oberes Drittel ruhig (dort steht der Titel)
- [ ] Haus mit roter Rundbogentür erkennbar (die Tür ist der Eingang zur Seite)
