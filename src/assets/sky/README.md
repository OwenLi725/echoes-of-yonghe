# The sky above the terrace

`HYG.csv` is data adapted from David Nash / Astronexus, [HYG v4.1](https://github.com/astronexus/HYG-Database/blob/main/hyg/CURRENT/hygdata_v41.csv). Both the [original database](https://github.com/astronexus/HYG-Database/blob/main/hyg/CURRENT/LICENSE) and this adapted chart are distributed under [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/). Changes include selecting stars of visual magnitude 6.20 and brighter, excluding the Sun, retaining five columns, converting right ascension from hours to degrees and rounding the positions, magnitudes and colour indices. Coordinates are J2000. The packed application carries attribution and a local copy of the chart.

Generate the same CSV with `python3 scripts/sky_catalog.py /path/to/hygdata_v41.csv`. Use `--check` to compare the checked-in data. The game has no network dependency on the catalogue.

The game uses a latitude of 40 degrees north. Each of the four stories has a chosen sidereal angle. The moving moon, clouds and light trails are imagined. The sky is intended for play, not as a forecast or navigation aid. The [Hong Kong Space Museum](https://hk.space.museum/tc/web/spm/resources/teachers-corner/starry-sky-of-the-four-seasons.html) describes the seasonal patterns and the line from Merak through Dubhe to Polaris.

The original telescope combines green lacquer and gilt details inspired by the [Palace Museum's hand-held instrument](https://www.dpm.org.cn/collection/clock/229323.html) with the [observing telescope on a red hardwood stand](https://www.dpm.org.cn/collection/clock/229327.html). The terrace and its stories are inventions for this walk.
