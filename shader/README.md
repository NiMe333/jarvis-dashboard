# JARVIS reactor studio

Zaženi `npm --prefix shader run dev` iz korenske mape projekta in odpri [urejevalnik](http://127.0.0.1:5190/). Začetni pogled prikazuje nivoje od jedra do kroglaste mreže. Nadzorna plošča privzeto prikaže celoten 3D model.

## Delo po nivojih

V meniju **Level** izberi nivo. **Selected only** prikaže samo ta nivo, **Through this level** mu doda vse prejšnje nivoje, **Full reactor** pa prikaže celotno sestavo. Z vlečenjem lahko vse prikazane nivoje skupaj zavrtiš za 360° po obeh oseh. **Front view** ponastavi pogled. Za ustavitev animacije nastavi **Speed** na 0.

| Nivo | Izvorna datoteka | Vsebina |
| --- | --- | --- |
| 01 | [Core](src/model/levels/01-core.js) | Mreža jedra, vozlišča, rob in sijaj |
| 02 | [Inner rings](src/model/levels/02-inner-rings.js) | Notranji obroči in oznake |
| 03 | [Outer rings](src/model/levels/03-outer-rings.js) | Zunanji loki in merilne skale |
| 04 | [Glass panels](src/model/levels/04-panels.js) | Ukrivljene prosojne plošče |
| 05 | [Energy trails](src/model/levels/05-energy.js) | Svetlobne orbite in [podatkovne oznake](src/model/levels/data-traces.js) |
| 06 | [Particles and links](src/model/levels/06-particles.js) | Delci, vozlišča, vezja in lokalni sijaj |
| 07 | [Grid and background](src/model/levels/07-grid.js) | Kroglasta 3D-mreža in ozadje |

Na nivoju 04 svetloba potuje po robovih stekla. Na nivoju 06 [impulzi](src/model/signals.js) v 6,4 sekunde dosežejo osem parov vozlišč. Ob prihodu vozlišče za hip zasveti. Mreža na nivoju 07 ima polmer 384 enot, zato zunanji loki segajo čez njen obris.

## 01 / Core

V [01-core.js](src/model/levels/01-core.js) se mreža vrti okoli lastne osi, sij jedra pa utripa. **Spin** določa hitrost te animacije. [core-grid.js](src/model/levels/core-grid.js) razdeli ploskve ikozaedra na manjše trikotnike in vozlišča preslika na kroglo. Pri privzeti gostoti 4 ima zunanja mreža 320 trikotnikov. Osnovno merilo jedra je 90 %. Skupno merilo obeh notranjih nivojev določa **Core + rings**. Notranja zvezda se vrti skupaj z zunanjo mrežo brez prečnih povezav. Nad vsako petkotno ploskvijo je en krak zvezde, skupaj jih je 12. **Irregularity** je privzeto 1. Vsak trikotnik ima na sredini vrh. Vsi vrhovi so enako oddaljeni od središča jedra. Za enakomerno krogelno mrežo nastavi **Irregularity** in **Relief** na 0. Izhodišče je središče jedra. Celotna širina pogleda nadzorne plošče je 1000 enot. Povečava v urejevalniku spreminja kamero, zato model pri izvozu ohrani svoje mere.

| Nastavitev | Ključ v [theme.json](src/vector/theme.json) | Učinek |
| --- | --- | --- |
| Density | `core.density` | Gostota mreže od 2 do 5 |
| Irregularity | `core.irregularity` | Zamik vozlišč glede na enakomerno razporeditev |
| Relief | `core.relief` | Višina izbočenih trikotnikov na zunanji mreži |
| Inner star | `core.weave` | Svetlost notranje zvezde |
| Energy | `core.energy` | Svetlost plazme in notranjega sijaja |
| Wire width | `core.wire` | Debelina povezav |
| Node size | `core.nodes` | Velikost svetlih vozlišč |
| Orb radius | `core.orbSize` | Polmer žareče krogle v središču |
| Halo | `core.halo` | Skupna jakost obeh slojev sijaja |
| Inner glow | `core.innerGlow` | Topel sij okoli sredice, ki sledi nastavitvi Orb radius |
| Outer glow | `core.outerGlow` | Zlat sij tik pod zunanjo mrežo |
| Spin (rad/s) | `core.rotation` | Kotna hitrost mreže pri **Speed** 1 |

**Color scope → Core** spremeni barve samo za jedro. **Global palette** spremeni skupne barve. **Use global colors** odstrani lokalne barvne nastavitve. **Reset** povrne vse nastavitve iz datoteke teme.

## 02 / Inner rings

V [02-inner-rings.js](src/model/levels/02-inner-rings.js) se svetlobni obroč ob jedru počasi nagiba za največ 1,5° v vsako smer. Njegove črtice se vrtijo osemkrat počasneje od navitij. Navitja in skala se samodejno vrtijo v nasprotnih smereh. Pri pogledu s strani sij ploskev oslabi. Trije nizi lokov in črtkane oznake se samodejno vrtijo z različnimi hitrostmi. Po spustu miške loki ohranijo ročni zamik in nadaljujejo vrtenje. **Shift + vlečenje** obrne samo loke. **Front view** povrne prvotno orientacijo. Sprednja in zadnja stran si delita geometrijo. Med njima so bočne ploskve navitij, stekla in obročev. Drsnik **Core + rings** spreminja velikost nivojev 01 in 02 skupaj (`innerScale`, privzeto 0,85). Ostale nastavitve so v razdelku `rings` datoteke [theme.json](src/vector/theme.json).

| Nastavitev | Ključ | Učinek |
| --- | --- | --- |
| Depth | `depth` | Debelina obročev in navitij v obe smeri od sredine |
| Coil light | `copper` | Svetlost bakrenih navitij |
| Glass light | `glass` | Svetlost turkiznih segmentov |
| Rim light | `rim` | Svetlost obročev ob jedru in na obodu |
| Spin (rad/s) | `rotation` | Hitrost vrtenja navitij, skale, lokov in črtkanih oznak |
| Light pulse | `pulse` | Jakost utripanja svetlobe na obeh straneh. Pri 0 je svetloba stalna. |

Za ločeno urejanje barv izberi **Color scope → Inner rings**. Barvi **Copper** in **Steel** določata odtenek navitij in nosilcev.

## Ločljivost

**Resolution** določa ločljivost 3D-izrisa. Privzeti kvadratni format 4K meri 3840 × 3840 pik. Pri manj zmogljivi grafični kartici lahko izbereš 2160 × 2160 ali **Native**, ki sledi velikosti prikaza in gostoti pik zaslona. Zgornjo mejo določa grafična kartica. Nastavitev `resolution` je del teme in velja tudi na nadzorni plošči.

## Shranjevanje

- **PNG** izvozi trenutni pogled 3D-modela s prosojnim ozadjem pri izbrani ločljivosti.
- **Save theme** prenese celotno temo. Za trajno spremembo z njo zamenjaj [theme.json](src/vector/theme.json). Izbor nivoja ostane samo v urejevalniku.
- **Export GLB** izvozi izbrane 3D nivoje v začetnem položaju brez animacije. Zunanji pregledovalniki lahko prosojnost in sijaj prikažejo drugače.
- **Full SVG** izvozi celotno [vektorsko različico](src/vector/README.md). Nastavitve geometrije jedra veljajo za 3D.

## Zgradba projekta

[reactor.js](src/model/reactor.js) določa vrstni red nivojev, pripadajoče plasti in povečavo. [mesh.js](src/model/mesh.js) sestavi geometrijo, [view.js](src/model/view.js) upravlja kamero in animacijo, [export.js](src/model/export.js) pa pripravi GLB. [main.js](src/main.js) povezuje urejevalnik z obema prikazoma. Izvirni shaderji so v [src/shaders](src/shaders).

Iz korenske mape zaženi preverjanje z naslednjimi ukazi.

```sh
node --test shader/src/model/reactor.test.js shader/src/vector/index.test.js
npm --prefix shader run build
npm run build
```
