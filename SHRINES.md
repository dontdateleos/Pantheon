# Shrine briefs: one statue set per god

Each god gets their own statue shrine to replace the hooded statues on their side of the street.
The game already has a slot for each: drop a cut-out PNG at `docs/img/shrines/<god>.png` and add
it to `SHRINE_ART` in `index.html`, and it replaces the placeholder banner on all three of that
god's statues, darkening as it takes damage and crumbling to rubble when broken.

## Shared style (put this on every prompt)

> Cut-paper noir illustration, alternate-history 1940s occult New York. A single weathered stone
> statue shrine standing on a low plinth at a rainy street corner at night, lit from one side by
> warm street-lamp light, wet stone with rain streaks, candles, offerings and wilted flowers at
> its base. Angular hand-cut paper shapes, limited palette of ink black, bone and the god's spot
> colour. Full statue visible, three-quarter view from slightly above, plain transparent
> background, no text, no people.

Make each at roughly 1024×1536, statue centred and standing on the bottom edge. A second,
**cracked** version of each (same angle, split stone, a fallen fragment) lets the game swap art
at low health later.

## The fourteen

| God | Spot colour | The statue |
|---|---|---|
| **Shango** | crimson `#d1293d` | A crowned king with a double-headed axe raised overhead, carved lightning running down the stone, a Batá drum and red-and-white beads at the plinth. |
| **Týr** | steel blue `#6f97d6` | A one-handed warrior in a long coat, his right wrist ending in a bronze cap, a round rune shield at his side, a stone wolf curled asleep around the plinth. |
| **Baron Samedi** | bone `#e8e0cf` | A tall skeletal gentleman in a top hat and tails leaning on a skull-headed cane, a vèvè carved into the plinth, a rum bottle and cigars left as offerings. |
| **Hecate** | violet `#9b6bff` | A triple-faced veiled woman, three heads facing three roads, holding twin torches with violet flame, iron keys hanging from her belt, a black dog at her feet. |
| **Anansi** | green `#34c873` | A dapper trickster in a fedora seated on a golden stool, eight thin arms spreading behind him like spider legs, real silk webs strung from the statue to the lamp post. Not a portrait of any real person. |
| **Hermes** | teal `#3fb8d8` | A slim messenger mid-stride on one foot, winged cap and sandals, a caduceus in hand, a bronze mailbox set into the plinth stuffed with letters. |
| **Hou Yi** | jade `#1f9e6e` | An archer drawing a great bow skyward, nine carved sun-discs on the plinth with eight of them shattered, a quiver of jade-fletched arrows. |
| **Sekhmet** | gold `#f5b82e` | A lion-headed woman enthroned, sun disc behind her head, red linen carved in stone, a stone lioness either side of the plinth, sand drifted against it. |
| **Amaterasu** | dawn gold `#ffd98a` | A serene woman emerging from a carved cave mouth, a round bronze mirror at her chest, a small torii arch over the plinth, cherry petals in the rain. |
| **Dionysus** | wine `#d6336f` | A reclining reveller with a wine cup raised, grapevines growing over the stone, a satyr mask carved in the plinth, a broken amphora and spilled wine at its base. |
| **Māui** | ocean teal `#2bb3a3` | A grinning young demigod hauling a great fish-hook on a rope, the rope bracing against the plinth, carved waves breaking around his feet, fire cupped in his other hand. |
| **Quetzalcoatl** | turquoise `#31d1b8` | A feathered serpent coiled up a stone column, its plumed head arched over the top, jade and turquoise mosaic on the plinth, maize offerings. |
| **Baba Yaga** | acid green `#b5d83a` | A hunched crone standing in her giant mortar, pestle raised, skull lanterns glowing green on posts beside her, the plinth on two chicken legs. |
| **Sun Wukong** | flame orange `#ff6a2b` | A monkey king leaping off the plinth, golden staff spinning, a circlet on his brow, a swirl of cloud carved under his feet, peaches as offerings. |
