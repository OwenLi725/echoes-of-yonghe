<div align="center">

# 雍和拾音 · Echoes of Yonghe

**An offline-first 3D interactive Beijing temple sanctuary, procedural Web Audio musical garden, and four-season walk.**

**一座运行在浏览器里的 3D 东方庭院、零外链实时合成国风音景与四季漫游小世界。**

*Created & Open-Sourced by **OIK***

[![Play Online](https://img.shields.io/badge/Play%20Online-GitHub%20Pages-b53823?style=for-the-badge)](https://owenli725.github.io/echoes-of-yonghe/)
[![Download Offline HTML](https://img.shields.io/badge/Download-Single--File%20HTML-1c4f46?style=for-the-badge)](https://github.com/OwenLi725/echoes-of-yonghe/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-d4a44d?style=for-the-badge)](LICENSE)
[![Three.js WebGL2](https://img.shields.io/badge/Three.js-WebGL2-2b3a42?style=for-the-badge)](package.json)

<br />

![Echoes of Yonghe — Four Seasons Panorama](docs/screenshots/four-seasons.jpg)

</div>

---

## Play Immediately · 立即试玩

- **Play in your browser (desktop & mobile WebGL2)**: [owenli725.github.io/echoes-of-yonghe](https://owenli725.github.io/echoes-of-yonghe/)
- **Direct entry shortcuts**:
  - Nine-Seal Outing Card (`九宫游帖`): [`?play=1`](https://owenli725.github.io/echoes-of-yonghe/?play=1)
  - 511-Board Flower-Window Lantern Puzzle (`花窗点灯`): [`?play=lamps`](https://owenli725.github.io/echoes-of-yonghe/?play=lamps)
  - Willow Guqin & Bamboo Flute Duet (`柳下和鸣`): [`?duet=1`](https://owenli725.github.io/echoes-of-yonghe/?duet=1)
  - Porcelain Rain-Bowl Concert (`接雨成曲`): [`?rain=1`](https://owenli725.github.io/echoes-of-yonghe/?rain=1)
  - Glazed Roof Guardian Riddles (`檐上寻兽`): [`?roof=1`](https://owenli725.github.io/echoes-of-yonghe/?roof=1)
  - Main Hall Three Ages Sanctum (`正殿三世佛`): [`?hall=three`](https://owenli725.github.io/echoes-of-yonghe/?hall=three)
- **Play completely offline (no server needed)**: Download the standalone single-file HTML from [GitHub Releases](https://github.com/OwenLi725/echoes-of-yonghe/releases/latest) and open it directly in desktop Chrome.

---

## Gallery · 实机画面

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/ginkgo-avenue.jpg" alt="Ginkgo Imperial Avenue" width="100%" />
      <p align="center"><b>银杏御道 · Ginkgo Imperial Avenue</b><br/>Golden ginkgo archway, sweeping monk &amp; temple cat Suyou</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/main-hall-sanctum.jpg" alt="Main Hall Three Ages Sanctum" width="100%" />
      <p align="center"><b>正殿三世佛 · Hall of the Three Ages</b><br/>Procedural gilt-bronze sculptures with 7 interactive offering lamps</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/wishing-pond.jpg" alt="Wishing Pond" width="100%" />
      <p align="center"><b>金水许愿池 · Lotus &amp; Koi Wishing Pond</b><br/>Cloisonné basin, koi school, coin toss &amp; floating wish lanterns</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/temple-cat-suyou.jpg" alt="Petting Suyou the Calico Cat" width="100%" />
      <p align="center"><b>寺猫互动 · Three Temple Cats</b><br/>Slow-blink greetings, cheek rubs, paw trails &amp; companion walks</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/winter-lantern-cats.jpg" alt="Winter Lantern Group Photo" width="100%" />
      <p align="center"><b>冬灯伴猫 · Seasonal Group Portraits</b><br/>Exportable framed postcards across 4 seasons &amp; up to 7 companions</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/illustrated-map.jpg" alt="Hand-Painted Map" width="100%" />
      <p align="center"><b>手绘游园图 · Illustrated Two-Sheet Map</b><br/>Walkable pathfinding across 11 scenic zones &amp; northern halls</p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/palm-seasons.jpg" alt="Four Seasons in the Palm" width="88%" /><br/>
  <sub><b>四时同景 · Four Seasons in One Frame</b> — Spring magnolia, summer dragonfly, autumn ginkgo, and winter snowflake</sub>
</p>

---

## Features · 核心玩法与亮点

### English
- **11-Zone 3D Temple Sanctuary (WebGL2 + Three.js)**: Walk continuously from the ginkgo ceremonial archway across the marble Jinshui Bridge, Bell & Drum Towers, Wishing Pond, Tea Pavilion, Main Hall, and Northern Halls with custom ink-edge shaders, subtle bloom, footsteps in snow/rain, and full desktop + touch controls.
- **100% Procedural Web Audio & Playable Instruments (Zero External MP3/WAV)**:
  - **Willow Duet (`柳下和鸣`)**: Pluck a 7-string guqin with open strings & 13-hui harmonics; resident musician Xiaoman answers live on bamboo flute. Export your duet as a stereo WAV file.
  - **Rain-Bowl Concert (`接雨成曲`)**: Catch rainwater in five celadon bowls beneath dragon spouts to tune pitches, record a phrase, and export to stereo WAV.
  - **Bell, Drum, Pipa, Woodfish, Singing Bowl & Roof Guardian Chimes (`檐上寻兽`)**: Every bell, footstep, cat purr, wind rustle, and chime is synthesized locally in Web Audio.
- **Nine-Seal Outing Card (`九宫游帖`) & 511 Lantern Puzzles (`花窗点灯`)**: Complete rows of garden discoveries and solve 511 distinct lights-out window boards to unlock 9 downloadable high-res (`960×2160`) illustrated bookmarks.
- **Four Seasons, Weather & Day Tour (`四时同景` / `云游一日`)**: Switch across Spring, Summer, Autumn, and Winter, rain/snow/dusk/night, open an umbrella in the rain, or take an 18-shot guided dawn-to-night tour.
- **20 Living Residents & 3 Temple Cats (`酥油`, `银杏`, `玄墨`)**: Meet residents with persistent looks and gestures, cross the bridge with Aunt Zhou & Uncle Lu, rub a cat's cheek, walk together leaving tiny paw trails on your keepsake map, or stage an 8-character group portrait.
- **Strict Offline Privacy & Optional 8-Player LAN Room**: Enforces `connect-src 'none'` in standard builds — zero external requests, zero telemetry, zero ads, zero accounts. Wishes and progress stay in your browser's local IndexedDB. Includes an optional macOS Python launcher for up to 8 players on a trusted local Wi-Fi network.

### 简体中文
- **十一境全 3D 东方庭院（WebGL2 + Three.js）**：从银杏御道与牌楼出发，经金水桥、钟鼓楼、许愿池、松风茶寮、雍和正殿直抵北院诸殿；支持四季与雨雪晴夜切换、雪地足印、雨中撑伞、桌面键鼠与手机触控。
- **零外部音频文件・全实时 Web Audio 合成与可演奏国风乐器**：
  - **柳下和鸣**：七弦古琴（支持散音与十三徽泛音），弹下四音后乐手「小满」以竹笛隔水应和，并支持导出立体声 WAV。
  - **接雨成曲**：在龙首水口下以五只青瓷碗接雨调音，演奏四院曲牌或即兴录曲存为 WAV。
  - **钟鼓楼、琵琶、木鱼颂钵、檐上寻兽编钟**：所有乐音、不同路面脚步声、猫呼噜与风声水声均由浏览器本地合成。
- **九宫游帖与 511 局花窗点灯**：集章解锁 8 款三印藏签，挑战 511 局不重复花窗点灯解谜赢得第 9 枚「九灯长明」高清书签（`960×2160 PNG`）。
- **二十位庭院居民与三只寺猫（「酥油」「银杏」「玄墨」）**：与居民偶遇对话、陪周姨陆伯同心过桥、蹲下撸猫蹭手、牵猫慢游绘制双足迹游园图，或拍一张最多八人的四季庭前合影。
- **彻底离线与隐私优先**：默认版本启用严格 `connect-src 'none'`，无任何外连、无埋点、无账号系统，心愿与游记仅保存在本机 IndexedDB；另附局域网 8 人同游启动器（仅限受信任内网）。

> **Artistic Note / 创作说明**：All architecture, figures, residents, cats, music, and rituals are original artistic interpretations inspired by Beijing's historic temple gardens. They do not represent measured reconstructions or official religious services.

---

## Controls · 操作指南

| Key / Input | Action | 说明 |
|---|---|---|
| `W A S D` / Arrow keys / Click ground / Touch stick | Walk | 漫步移动 |
| Drag / Mouse wheel / Pinch | Look around & zoom | 拖动环视与缩放 |
| `Shift` | Walk faster | 加快脚步 |
| `E` | Interact with nearby station or character | 靠近交互 |
| `L` | Open Nine-Seal Outing Card (`九宫游帖`) | 打开九宫游帖 / 花窗点灯 |
| `M` | Open Illustrated Map (`前院` / `北院`) | 打开手绘游园图 |
| `V` / `V` then `G` | Main Hall Sanctum / Hall Relief Light Hunt (`殿中寻纹`) | 正殿观像 / 殿中寻纹 |
| `R` | Four-Stop Sound Walk (`拾音`) | 四站拾音之旅 |
| `Q` | Willow Guqin & Flute Duet (`柳下和鸣`) | 柳下和鸣 |
| `I` | Porcelain Rain-Bowl Concert (`接雨成曲`) | 接雨成曲 |
| `B` | Roof Guardian Riddles (`檐上寻兽`) | 檐上寻兽 |
| `T` / `1–4` | Four Seasons View (`四时同景`) | 四时同景与季节切换 |
| `Y` | Dawn-to-Night Guided Tour (`云游一日`) | 云游一日 |
| `K` / `H` | Crouch to pet cat / Open cat walk keepsake | 蹲下撸猫 / 查看同行游园图 |
| `P` / `G` | Postcard photo / Group portrait | 拍明信片 / 多人合影 |
| `U` | Open or stow umbrella in rain | 雨中开合油纸伞 |
| `F` | Toggle 3rd-person / 1st-person view | 切换第三/第一人称 |
| `Esc` | Close panel or step back | 返回 / 退出当前界面 |

---

## Local Development & Offline Packaging · 本地运行与打包

Requires **Node.js 22.12+**.

```bash
# 1. Install dependencies
npm ci

# 2. Start local dev server (http://127.0.0.1:5190)
npm run dev

# 3. Typecheck and run unit tests
npm run typecheck
npm test

# 4. Build production bundle (dist/)
npm run build

# 5. Build hash-locked single-file offline HTML (standalone/雍和拾音.html)
npm run standalone
```

### macOS One-Click Launchers
After running `npm run build`:
- **Solo local server**: Run `./開啟雍和拾音.command` (serves `dist/` on loopback `127.0.0.1:8820..8834`).
- **Trusted local Wi-Fi multiplayer (up to 8 players)**: Run `./同網同遊.command` on a **trusted private LAN only**. The LAN room exchanges ephemeral anonymous session poses only (no accounts, chat, or telemetry) and has no authentication or TLS — **never expose it to the public internet**.

---

## Project Structure · 目录结构

```text
echoes-of-yonghe/
├── index.html                  # CSP-locked entry (connect-src 'none')
├── src/
│   ├── main.ts                 # Entry loop, routing & URL shortcuts
│   ├── scene/                  # Three.js WebGL2 world, shaders, halls, statues, rigs & cats
│   ├── audio/                  # 100% procedural Web Audio synthesis (qin, dizi, bowls, chimes, rain, purr)
│   ├── rituals/                # Nine-seal card, 511 lamp puzzles, tea, incense, lots, star chart
│   ├── ui/                     # Illustrated maps, portraits, bookmarks, postcards & touch controls
│   ├── world/                  # Walkable navigation grid, collision, seasonal calendar
│   ├── state/                  # Local IndexedDB journal, BroadcastChannel & optional LAN sync
│   └── assets/                 # Baked vertex occlusion, CC0 character GLBs, WebP textures & ART notes
├── scripts/                    # Standalone single-file packer, occlusion bakers & album generators
├── distribution/               # Illustrated offline visitor guide template (遊園手冊.html)
└── tests/                      # 790+ Vitest unit cases & Playwright browser verification suites
```

---

## Credits, References & Licenses · 致谢与开源协议

- **Project Code**: Released under the **[MIT License](LICENSE)** — Copyright © 2026 **OIK**.
- **Third-Party Components & Licenses** (full texts in [THIRD_PARTY.txt](THIRD_PARTY.txt)):
  - **Three.js** (`0.187.0`) — MIT License
  - **KayKit Character Pack: Adventurers 1.0** by Kay Lousberg (adapted character rigs) — CC0 1.0 Universal
  - **HYG Star Database v4.1** by David Nash / Astronexus (`src/assets/sky/HYG.csv`) — CC BY-SA 4.0
  - **Ma Shan Zheng** & **LXGW WenKai TC Medium** (baked plaque/title outlines) — SIL Open Font License 1.1
- **Art & Texture Notes**: See [src/assets/sanctum/ART.md](src/assets/sanctum/ART.md) and [src/assets/palace/ART.md](src/assets/palace/ART.md) for procedural geometry, baked visibility, AI-assisted surface texture disclosures, and cultural/botanical references (Palace Museum, Beijing Municipal descriptions, UNESCO guqin archives, Flora of China, and museum object studies).

---

<div align="center">
  <sub>If you enjoyed wandering the courtyard, consider giving this repo a ⭐ — <b>OIK</b></sub>
</div>
