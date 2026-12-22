# Surface studies for the Yonghe grounds

Original image-generation work for this production, created with OpenAI ImageGen in December 2026. Runtime images are locally encoded WebP atlases. No texture or game asset was taken from the reference site. The patterns are artistic interpretations.

- `courtstone` supplies stone, red lacquer, veined marble and wood grain.
- `beams` has three strips of pigment and four painted ceiling panels.
- `carvings` groups a dragon relief, lotus, lion ring and silk crane roundel.
- `joinery` combines a lattice, peony, polished stone and painted dragon panel.
- `silks` supplies the green, red, ivory and blue robe patterns.
- `hemSilk` has three newly drawn friezes. The egret and lotus pond, birds on a flowering bough, and the sun over mountain waves are woven into the lower robes, cuffs and shoulder pieces. The motifs follow the skinned cloth through each step.
- `garden` combines bark, weathered stone, moss and fallen leaves.
- `boughs` is an alpha atlas with ginkgo, pine, willow and privet sprays.
- `porcelain` carries cobalt lotus, a bronze dragon, a woven knot and carved lotus wood.
- `murals` contains two painted devotional hangings.

The figures, hands, faces, hair, animals and buildings are original 3D meshes. The eyes and expressions use curved surfaces and procedural shading. The animal and visitor skeletons are independent of the archived character study.

The Tibetan lettering in `mantra.png` is a fixed typeset line for the original stele and its keepsake. This avoids broken stacks and missing glyphs on devices without a Tibetan font. The six-syllable formula follows the spelling in [Lotsawa House](https://www.lotsawahouse.org/tibetan-masters/dudjom-lingpa/avalokiteshvara-visualization-mantra). The Chinese couplet is part of the game. Neither face claims to reproduce the inscription.

## Northern courtyards

`northFive.webp` is an original painted map leaf for the northern precinct, in the same production as the surface studies. `occlusion.bin` is a vertex light field generated from the five new sculptures with `npm run bake:bronzes -- --north`. The sculptures are drawn by the engine, including the first-floor view up to the crown. Their appearance is independent of the map.

The [Beijing municipal description](https://mzzjw.beijing.gov.cn/bjmz/201912/t20191215_1235552.html) informed the sequence of courts and iconography. The [Ministry of Culture account](https://www.mct.gov.cn/whzx/whyw/201111/t20111130_706913.htm) informed the five-figure crown, vase, wheel and outstretched hands. The standing figure is eighteen scene units tall. Distances, colors, ground levels, icon sizes, decorative motifs, accessible rooms and gardens have been interpreted for the walk. This is an original work inspired by the site, not a measured reconstruction.

## Encounters

`dawn.webp` is a new illustrated silk backdrop made with ImageGen for the portrait window. The person, facial movement, wardrobe, fur markings, tail and glints are drawn in the live scene using the same rigs as the walk.

## The two towers

The original albedo atlas `foundry.webp` was generated for this scene with ImageGen. A red and blue dragon pair surrounds the worn centre of the drum head. The other squares supply oxidised bronze, a gilded relief and lacquered floral scrolls. Ornament, relief depth, directional light and the motion of the two instruments are evaluated in the 3D scene.

The [Beijing Municipal Cultural Heritage Bureau article on the auspicious bell](https://wwj.beijing.gov.cn/bjww/resource/cms/article/362762/659344/2018100814164098875.pdf#page=68) informed the east and west positions and the bell's proportions, dragon loop, four bands, four strike medallions and eight-lobed mouth. The game combines features of the instrument beside the tower with a playable suspended bell upstairs. The relief panels are original designs and carry no purported transcription. The [site guide](https://oss-cn-beijing.aliyuncs.com/ata-ers/usp/ueditor%2Fuploadfile%2F20191028%2F204758296226.pdf#page=6) informed the double eaves and yellow-glazed hip-and-gable roof. The courtyard proportions and tower interiors are interpretations.

## Dressing room

`painting.webp` is an original ImageGen silk landscape. The terrace, pines, ginkgo and roofs are a static background behind the live portrait. The visitor's silhouette, clothing, poses, gaze, turn and foot shadows are drawn by the same Three.js figure rig used when walking.

## The recitation table

The carved double head, a pearl at the back, radiating scales and an open slit with rounded ends were informed by [National Museum of Taiwan History, wooden fish 2003.001.0893.0001](https://collections.nmth.gov.tw/CollectionContent.aspx?a=132&rno=2003.001.0893.0001). The sculpture, spun bowl, chased floral border, two sprung strikers and silk cushions are original procedural models. The pairing and the strike mechanism are designed for play. The sound uses damped modes and synthesized vowel colours.

## The processional court

The hybrid form of a bronze cauldron and a pavilion follows [Palace Museum, Qing palace bronze production, p. 101](https://img.dpm.org.cn/Uploads/File/2018/06/05/u5b166a41a8b82.pdf#page=8). The openwork drum, curled ears, raised motifs and the changing diameters of the two eaves were studied against [a photograph of the censer at Yonghe](https://commons.wikimedia.org/wiki/File:65634-Beijing-Lama-Temple_(28636241541).jpg). See also [Beijing visitor reference, section four](https://oss-cn-beijing.aliyuncs.com/ata-ers/usp/ueditor%2Fuploadfile%2F20191028%2F204758296226.pdf#page=6) for the approximate scale and six openings. All the metal, carving, lighting and bowls here are originally modelled. The low table, lotus lamp and miniature receptacle are separate fictional pieces for the offering sequence.

## Two successive gates

The walk enters [three Zhaotai portals](https://www.tour-beijing.com/chinese/10_major_attractions_in_beijing/lama_temple.php) from the bridge. The next building is [Yonghemen](https://www.yonghegong.cn/node_7249364.htm). The welcoming figure sits in the middle. The arrangement of the [cusped openings](https://commons.wikimedia.org/wiki/File:Great_Lama_Temple_Beijing_IMG_5747_first_courtyard_Hall_of_the_Heavenly_Kings.jpg) and the [seated monk](https://commons.wikimedia.org/wiki/File:Beijing-Lamakloster_Yonghe-18-Halle_der_himmlischen_Koenige-Meitraya_Buddha-gje.jpg) was studied through photographs. All meshes, the jewellery, the facial relief, the brocade folds and the prayer beads are original work. The companion light field is generated by `npm run bake:bronzes -- --gate`. The reverse side uses an eight-spoked wheel in relief.

`lokapala.webp` is a set of four original painted silk studies created with OpenAI ImageGen. The artistic interpretation shows the guardians as hanging paintings in place of the sculpture groups of the historic hall. The colors draw on [traditional descriptions](https://www.lingyinsi.org/detail_55_8197.html). The ribbon and jewel in the second leaf are a visual interpretation of wind. No photograph is used as a texture.

## The painted pipa

The crane, peony, soundboard grain, lotus paper and birds on blue silk in `songwood.webp` are four original studies made with OpenAI ImageGen. They were placed on modelled surfaces. The lute has a hollowed pear profile, four side pegs, raised wedges, bamboo frets and four vibrating strings. See [Samuel Wong, Tuning & structure, pp. 21–23](https://www.atlasensemble.nl/assets/files/instruments/Pipa/Pipa%20by%20Samuel%20Wong%20Shengmiao.pdf#page=7) and [Evolution Series on open strings](https://www.evolutionseries.com/instruments/tuning/pipa/). The visitor can strum A2, D3, E3 and A3. The phrase, the arrangement of the room and the interactive instrument are fictional. Audio is synthesized locally.

## A garden for reflected light

The river, ink-blue double carp cup and the act of sending a light skyward are part of the game's imaginary garden. They do not describe historic practices or a documented feature of the temple. `lotusPool.webp` consists of original OpenAI ImageGen surface studies of cloisonné, a double carp medallion, a veined leaf and a pebble bed. The lotus blades, whorls, seed heads, stamens, winged darter, coin reliefs and fish are modelled separately. The four varieties of koi are shaded and animated procedurally. Each rising light bears a lotus painted on the apricot paper in `songwood.webp`. No private writing is drawn onto a model or passed to another visitor.

## The three bamboo desks

`lotBands.webp` is an original sheet of three continuous cloisonné patterns made with OpenAI ImageGen. Each is UV-mapped around its own hollow vessel. The ducks on the red ground, the crane on green and the pavilion on blue appear again on the three unprinted papers in `verso.webp`, another original ImageGen study. The lacquered tables, rolled scrolls, notebooks, turned rims, drop rings, tassels, twelve separately articulated slips per vessel, their inscriptions, the red seals, ruled columns and downloadable typesetting are made in code. The print contains the local date, the chosen poem and its catalogue information only.

The poems, personal prompts and routes are inventions for this game. They do not describe an official divination service at Yonghegong. The first figure uses 乾 in the name of the trigram, as in [the discussion of the received text by Shandong University](https://zhouyi.sdu.edu.cn/info/1034/1692.htm).

`lotusSilk.webp` is an original ImageGen embroidery study for the horizontal lining of the counting tray. Every stone, the three markers, the silk thread, knot and tassel, porcelain jar and cabinet are geometry. The moving reflection, anisotropic grain, transmission, contact shadows and ripple of light over the lotus are authored at runtime.

- `pouchSilk` is a six-panel embroidery study. The loom panels follow
  the gathered silk of wearable and display bags. The three cats in the
  ginkgo panel are the local courtyard cats.
- `talismanFaces` has six metalwork designs for the face of the pendants.
  Each is set inside a modelled, stepped gilt bezel. The back seals and
  the player's lettering are drawn separately at runtime on this device.
- `jewelStudy` contains 30 reduced views of our own interactive models.
  Rebuild it with `node scripts/jewelSheet.mjs` against the Vite server.
- `soundFolio` is an original four-panel silk painting. The route book,
  moving score and locally printable song leaf share its wind, water,
  bell and wood panels. The playable instruments use real geometry.

## Seven stars at Tianji

`heavenWheel.webp` is an original painted enamel design made with ImageGen. The four guardian figures stay on a fixed outer border. Each of the three annuli has its own pivot, twelve divisions and individual gem settings. The folding mechanism, court, puzzle and musical reading are invented for the game. The openwork bronze circles take visual cues from the instruments at the [Beijing Ancient Observatory](https://www.bjp.org.cn/ggxt/).

The seven positions on the dial use an orthographic projection of the [J2000 Dipper coordinates](https://atlas.starparty.ca/asterisms/big-dipper) with the [Chinese star names](https://astronomy.hk/en/learn/find-polaris). The globe carries the same seven-point figure, enlarged for the miniature. The small marks elsewhere on the globe are decorative.

## Four seasons over the west terrace

`seasonOfStars.webp` is an original cycle of four ImageGen silk paintings for this walk. In order they show the crane lamps, two magpies, the jade hare and the observatory at night. They accompany the four stories. The sky is rendered with a point cloud that follows the view of the moving telescope.

The star positions are from the separately licensed [HYG chart](../sky/README.md). That note also records references for the instruments and the illustrated sky. The stone steps, crane lamps, engraved horizontal bearing, finder and independently moving tube are modelled here in three dimensions.

`silverRiver.webp` is a painted study of luminous dust made with ImageGen. The sky shader wraps it around the galactic plane, with a second, offset translucent layer. The moonlight, meteors and winds are rendered independently of the mural.

## People in the courtyards

The twenty residents are original characters. Their hand-built heads, clothing and implements share the live visitor rig. A knitted silk band compresses the hair beneath it. Each plait uses three continuous strands, with its upper locks bound to the head and its lower section settling against the turning shoulders. Eyes, brow, freckles and lips are drawn in a curved face chart. The fitted look uses the existing public selection fields and carries no portrait image or personal record.

The palette takes inspiration from the morning procession in [Yonghe Magazine on China.org.cn](https://v.china.com.cn/zhuanti/yonghegong/2016-10/13/content_39480941.htm) and [Chen Liming and Cao Xiaoyan on monastic dress, China Tibetology Research Center](https://www.tibetology.ac.cn/2022-05/07/content_41962678.htm). Clothing, fabric cuts, personal effects and occupations are interpreted for the game.

## Seasonal blocks in the west garden

The [Beijing Municipal Ethnic and Religious Affairs Commission](https://mzzjw.beijing.gov.cn/zwgk/mzdt/202212/t20221210_2877439.html) dates the four versions of Qianlong's *Lama Shuo* to 1792 and places the pavilion before the main hall. [Zhou Runnian's study of the inscription](https://www.tibetology.ac.cn/2018-04/18/content_41706014.htm) identifies the south face as Manchu, the east as Mongolian, the north as Chinese and the west as Tibetan. The [China Tibetology Research Center's catalogue](https://www.tibetology.ac.cn/2021-10/28/content_41720548.htm) gives the dimensions of the rubbings. [Yonghegong: Imperial Universalism and the Art and Architecture of Beijing's Lama Temple](https://fileserver-az.core.ac.uk/download/pdf/213401934.pdf#page=172) describes the pavilion on the central approach.

For the game the open pavilion stands in the western bamboo court. Its four reliefs present a fictional printer's album. The orchid, magpie and bamboo, chrysanthemum and butterfly, and plum in snow were composed for this project with OpenAI ImageGen and encoded as one woodcut atlas, `gardenBlocks.webp`. The inscriptions, seals, decorative borders and printer's implements were designed for the game. The dark and light impressions share a stencil with the four faces and the mounted screens. The player works only on wooden blocks. The camera labels separate the original monument's orientation from the imagery in the garden. The earlier summer calligraphy sheet remains available to visitors with work in progress.

The four 458 × 687 coverage tables in `blockInk.bin` are compiled from the original atlas above with `npm run bake:blocks`. Each uses an independent sampling surface and retains the original grey edges. The seed painting is hashed in the header. Each plate has a separate span, checked at load, and the original decoded sample hashes are kept in the tests. The black stroke, poems, frames and stamp are composed in the game. This removes four synchronous readbacks when the courtyard opens, including during offline play.

## Pine tea pavilion

The server, tableware, first-person grip, glaze, changing liquid, droplets and soft contact shadows were developed for this game. The floral bands and medallions in `teaGlazes.webp` and the jasmine, osmanthus and mandarin illustrations on the bookmark paper `florilegium.webp` were composed using OpenAI ImageGen and encoded as WebP. The poems and geometric borders were made for these three cards. The tea service is an imagined garden encounter.

## Illustrated travel album

`jadeAlbum.webp` and `moonAlbum.webp` contain six original illustrations made for this project using OpenAI ImageGen. They depict the gateway, a bell tower, a spring pavilion, a cat watching koi, a winter sky and a lotus lantern. These paintings provide the chapter headings and printed landscape bands. The forty seal impressions are separate drawings made for this game with the canvas paths in `src/ui/seals.ts`.

## Koi portrait pool

`pondStudy.webp` is an original painting of a shallow pool made with OpenAI ImageGen for the private journal. The carp have their own articulated geometry, scale colours and movements from `src/scene/atelier/koi.ts`, shared with the pond in the garden. The water highlights, concentric rings and grains are rendered in the game.

## Four seasons in the portrait studio

`visitSpring.webp`, `visitSummer.webp`, `visitAutumn.webp` and `visitWinter.webp` are four imagined palace garden paintings made for this project with OpenAI ImageGen. These are original settings for keepsake photographs. The visitors, cats, clothing, props, lacquer stool, contact shadows and movement are drawn live in 3D. The painted backgrounds are artistic interpretations of palace gardens.

## Borrowing light at the rear screen

`redSandal.webp` is an original relief painting made for this project with OpenAI ImageGen. It contains the cliffs, bridge, clouds, pines and buildings. The workshop models the ledges, the five hundred seated figures and the dragon, phoenix and crane in the round. The arrangement, the five metal assignments, lamp puzzle, captions and music are fictional. The game leaves room for a walkable passage. Its dimensions are approximate.

The [Beijing municipal description of Yonghe Temple](https://mzzjw.beijing.gov.cn/bjmz/201912/t20191215_1235552.html) places the red sandalwood mountain behind the teaching seat. The [Ministry of Culture and Tourism's account of the carving](https://www.mct.gov.cn/whzx/whyw/201111/t20111130_706913.htm) describes the five metals, paired listeners, contemplation, riders and the flute. These are factual references only. The project includes no downloaded photographs of the original sculpture.

## Cabinets and reliefs

The exterior marble courses, woven book covers and ties are original modelled details. The [National Palace Museum's explanation of the binding of Tibetan volumes](https://theme.npm.edu.tw/exh105/BuddhistArt/ch/page-2.html) informed the use of silk, boards and coloured bands. The twelve case marks from the Thousand Character Classic and the positioning of the 234 bundles are invented for this garden. The labels are local typesetting. The bindings illustrate the craft, with no reproduced scriptures or catalogue records.

## The two shores

`twoShores.webp` is an original diptych painted with OpenAI ImageGen using the two in-game artists in their own courtyard as the reference. The left half is the painter's album leaf with the reflected bridge. The right half is her friend's view from beneath the willow, now on the reverse of the round fan. The same work appears in the folding memento.

## Three walks

`longBridge.webp` and `lowBlossom.webp` accompany `twoShores.webp` in the illustrated keepsakes. OpenAI ImageGen used the game's own screenshots for the figures, outfits and setting, and the first pair of pictures for brush style. The visitors, conversations, compositions and garden are fictional. The washes and brocade on the cards frame local game artwork. No player photos or profile data are used.

## Arrival

The locally embedded [title artwork](inscription.svg) sets six characters in [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng), copyright 2018 The Ma Shan Zheng Project Authors. Outlines were composed into a gilt inscription with a vermilion 京华 seal. The distribution carries the full SIL Open Font License in THIRD_PARTY.txt. The ginkgo silhouettes drift over our original entrance painting.

## The side hall before Wanfu Pavilion

The approach from the west, two storeys, pierced nanmu case and 99 gilded dragons draw on [the Beijing municipal description](https://mzzjw.beijing.gov.cn/bjmz/201912/t20191215_1235552.html) and the [Ministry of Culture and Tourism account of the six poses](https://www.mct.gov.cn/whzx/whyw/201111/t20111130_706913.htm). The tower, reliefs and figures are original geometry. Nine principal carvings show the six poses. Ninety smaller profiles occupy the curved and straight registers. Their positions, sizes and arrangement are a game composition.

The standing figure takes its gesture and rippling folds from [Yonghe Temple's collection note](https://www.yonghegong.cn/2017-05/05/content_40753366.htm) and [Beijing Art Museum's study of a related bronze](https://www.bjartmuseum.com/ybdt/1738.htm). The flame-shaped back and brass mirror are inspired by [an account of the evening light](https://news.ifeng.com/history/special/2010qifu/ziliao/201002/0204_9458_1537229_2.shtml). See also [the tour guide, page 14](https://oss-cn-beijing.aliyuncs.com/ata-ers/usp/ueditor%2Fuploadfile%2F20191028%2F204758296226.pdf#page=14). Sculpted folds, faces, fingers and curls share a separate hemispherical visibility field for each of three viewing distances, stored in `bronzes.bin`. Rebuild it with `npm run bake:bronzes -- --shrine`.

The journey of the light, six original musical phrases, inscriptions, open lotuses and illuminated handscroll belong to this interpretation. The prints use offscreen views of the actual carvings. Each retains its own orientation and receives a local date. No photographs of the temple, player information or network calls enter the print.

## Inscribed boards

The raised frames, dragons, cloud scrolls and gold finish are original to this scene. The horizontal titles read from right to left. The hanging Yonghemen board reads downward. Only Chinese titles are set here. The real temple's multilingual imperial calligraphy is described by [Yonghe Temple](https://www.yonghegong.cn/2022-06/22/content_78284809.htm). The three fronts of Wanfu Pavilion and the names of its eastern and western neighbours follow the [Beijing tourism description](https://www.visitbeijing.com.cn/article/47QrT0ODl0n). The two inscriptions on the south arch are also listed in [Guochao gongshi, volume 16](https://zh.wikisource.org/zh-hant/國朝宮史/16). This is an interpretation for the walkable garden.

The 53 outlines in `gilded.json` come from [LXGW WenKai TC Medium](https://github.com/lxgw/LxgwWenKaiTC/tree/main/fonts/TTF), copyright 2022-2026 The LXGW WenKai Project Authors. The SIL Open Font License 1.1 is included in THIRD_PARTY.txt. Use `LXGWWenKaiTC-Medium.ttf` with Git blob ID `95b6fd9cfcb1d0b10e7327fe1f807830ea29a7c3`. Rebuild on macOS with `swift scripts/plaque-letters.swift /path/to/LXGWWenKaiTC-Medium.ttf`. Append `--check` to compare without writing.

### Glazed roof ornaments

The main hall follows a [seven-bay frontage](https://www.visitbeijing.com.cn/article/47QrT0ODl0n) and a [single hip-and-gable roof](https://chiculture.org.hk/sites/mainsite/files/2019-05/20208_zhongguomingsha_pdf_hk.pdf#page=52). The [nine ridges](https://www.dpm.org.cn/explore/building/236461.html) meet on a shared curved surface. Scale, gable colours, the lotus pendant and the blessing on the rear elevation are original interpretations.

The four hips each carry a rider on a phoenix, followed by a dragon, phoenix, lion, heavenly horse, sea horse, suanni and fish. The number of guards follows the [description of the Hall of Harmony and Peace](https://v.china.com.cn/zhuanti/yonghegong/2016-11/11/content_40049812.htm). The order and the curling ends of the high ridge draw on the Palace Museum's [account of the figures](https://www.dpm.org.cn/court/talk/208829.html) and [description of the ridge ornament](https://www.dpm.org.cn/explore/building/236438.html). The round coiled dragons and pointed pans are original designs based on [traditional glazed eaves](https://www.dpm.org.cn/historical/talk/251833.html). The scale and details, including the three and five animal processions on other halls, are interpretations for the game.

Each socket is measured on its own roof surface. Distinct near and distant castings share a mould per subject. Regenerate the precomputed crevice lighting on all eighteen with `npm run bake:bronzes -- --roofs`. Append `--check` to compare against `raking.json`. Both tile ends use their own shaded profiles.

### Carved ceiling and the hall print

The timber bays, flaring brackets and small gilded scrolls are original. The [square, octagonal and circular framing of a caisson](https://www.dpm.org.cn/lemmas/241427.html), descending head and pearl inform the central carving. The overlapping scales and varied talons draw on the [Palace Museum comparison of ridge ceramics, p. 13](https://img.dpm.org.cn/Uploads/File/2020/02/19/u5e4d00111f849.pdf#page=13). The [carved stone column bases at Fengxian Dian, p. 8](https://www.dpm.org.cn/Uploads/File/2023/02/15/u63ec3cb1a5b6d.pdf#page=8) and [the paving of Shoukang Gong, p. 5](https://img.dpm.org.cn/Uploads/File/2020/04/15/u5e96b7b0ea9fe.pdf#page=5) informed the floor and lotus drums. The models are a creative interpretation. Their dimensions and ornaments do not document the real hall.

Run `node --experimental-strip-types scripts/bronze-occlusion.mjs --ceiling --check` to verify the hemispherical sampling of the dragon and scroll reliefs in `caisson.json`. The collectible derives its image from the same three-dimensional carvings.

The lettering in `printTitles.json` uses [Ma Shan Zheng Regular](https://github.com/google/fonts/tree/main/ofl/mashanzheng), copyright 2018 The Ma Shan Zheng Project Authors. See the SIL Open Font License in THIRD_PARTY.txt. Rebuild the three short titles with `swift scripts/plaque-letters.swift /path/to/MaShanZheng-Regular.ttf --sheet`. Add `--check` to compare with the committed outlines. The script checks the original font digest.

### Four seasons in the Yulan beds

The branching, coloured timber relief, leaf blades, fruit and flowers are original procedural geometry. [Flora of Shenzhen](https://www.iplant.cn/fsz/info/Yulania%20denudata) guided the broad leaf shoulders, short stalks, lateral ribs, three whorls of white tepals and curved red-brown fruit. The [Flora of China](https://efloras.org/florataxon.aspx?flora_id=2&taxon_id=250090269) and [Macao Biodiversity](https://www.macaubiodiversity.org/yulania-denudata/) describe the pale silky winter buds. Blossoms are deliberately enlarged for the courtyard camera. The arrangement and calendar are artistic choices for this garden.

Four directional light fields use the measured triangle areas in each flowering and leaf canopy. Both detail levels sample the same shape, root frame and light field. A separate set of sunlight instances preserves the full shadow. The existing casting thread transfers the seasonal surfaces as soon as the six central hall meshes have been sent. Blocked threads use the identical path on the page before walking begins.

### Bamboo at the stele pavilion

The early garden bamboo is an original interpretation. [Jiangxi Agricultural University](https://bamboo.jxau.edu.cn/info/1015/1110.htm) describes pale powder, a short ridge, the sheath ring and two or three lanceolate blades on a final twig. [Royal Botanic Gardens, Kew](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A416039-1/general-information) describes the unequal pair of branches. Heights, leaf width and the spacing between joints have been adapted for this game.

The model and the navigation grid draw their roots from the same phyllotactic pattern. At a given height the stems bow together. The long leaves follow their own tips, and snow sits on the upward faces. No external images or plant models are used for either bed.

### Old pines in the courts

The level scaffolds and lifted sprays take cues from the [mature oil pines at Fragrant Hills](https://gygl.beijing.gov.cn/ylkj/ylkj_kjkp/202309/t20230920_3262998.html). Paired needles and a long-lived cone follow the descriptions in [iPlant](https://www.iplant.cn/bk/99BFD823F1C97075) and [Flora of China](https://www.efloras.org/florataxon.aspx?flora_id=2&taxon_id=210001654). The young green cones have a tighter spiral. On the ripened cones the woody shields open around a dark core, each marked by a transverse keel and a small recurved point.

The branching, fissured bark, needles and cones are original geometry and procedural paint. Each old tree is trained around the paths, rooflines and walls of the invented garden. Tree positions and ages are artistic choices. The two river trees leave an opening between the roots and Zhaotai's outer doorposts.

### The willow landing

This waterside stage is an original garden fantasy. The rippled stone apron,
hand-laid planks, bronze studs, cord, two-sided floral rails, lamp standards
and buds were modelled for this walk. No image, motion or geometry was taken
from another game. The mineral and lacquer samples come from this project's
existing palace materials. The angle of the treads and both approaches to
the carp terrace are also used by the game when it places shoes and paws.
