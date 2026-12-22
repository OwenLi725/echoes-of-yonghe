import type {Season} from "../types/sanctuary";
import {SEASON_LABELS} from "../calendar/beijingCalendar";
import "./seasons.css";

const plates:Record<Season,[string,string]>={
  spring:["玉兰",`
    <path d="M1 55Q29 50 41 28L46 15M25 44L23 34 19 31M36 36L50 33" fill="none" stroke="#72452f" stroke-width="2.5"/>
    <path d="M14 33Q6 22 18 16Q23 22 19 31M49 34Q51 25 61 26Q59 34 49 34" fill="#84924d"/>
    <path d="M39 31Q25 12 42 2Q54 15 39 31" fill="#f7b69f"/>
    <path d="M39 31Q42 9 60 10Q60 28 39 31M39 31Q18 26 23 7Q36 10 39 31" fill="#fffcdf"/>
    <path d="M39 31Q34 12 46 10Q51 21 39 31M19 33Q3 36 4 25Q18 22 19 33" fill="#fff5e5"/>
    <path d="M31 28L38 31L48 27L43 34L39 34Z" fill="#a15b3e"/>
    <path d="M49 43Q53 36 60 41Q55 46 49 43" fill="#fff7ed"/>
  `],
  summer:["荷风",`
    <path d="M37 50L37 20M12 51Q18 42 15 31" stroke="#43765d" stroke-width="2" fill="none"/>
    <path d="M5 34Q-3 27 13 24T36 32Q39 42 20 39L17 33L15 38Z" fill="#498c70"/>
    <path d="M0 50Q6 41 24 45T54 48Q65 49 57 55H0" fill="#295e58"/>
    <path d="M36 30Q26 11 38 2Q50 13 36 30" fill="#ef8191"/>
    <path d="M37 32Q19 31 20 10Q36 17 37 29Q38 14 53 10Q54 30 37 32" fill="#ffbbbd"/>
    <path d="M37 32Q26 19 37 10Q44 19 37 32M36 32Q21 37 13 19Q30 20 36 32M37 32Q43 20 60 20Q53 36 37 32" fill="#fff6dd"/>
    <path d="M6 31L19 32L12 26M18 32L25 29M40 42L58 42M11 46L25 47" stroke="#a6c992" fill="none"/>
    <circle cx="8" cy="31" r="1.6" fill="#fff"/>
  `],
  autumn:["银杏",`
    <path d="M51 55L26 23M41 43Q35 33 47 19M40 43L22 39" stroke="#aa6717" stroke-width="1.6" fill="none"/>
    <path d="M32 32Q20 25 6 28Q-1 24 5 15Q3 11 12 7L19 13L16 6Q22 2 26 5Q35 0 34 10Q26 20 32 32" fill="#ee9c17"/>
    <path d="M40 33Q40 22 37 15Q40 6 48 13Q57 12 54 21Q63 25 55 32Q45 27 40 33" fill="#ffc33b"/>
    <path d="M28 30L8 16M29 27Q21 20 23 9M40 32L49 16M42 29L54 24" fill="none" stroke="#ffe08c"/>
    <path d="M34 42Q23 51 13 48Q6 45 10 40Q9 33 15 33Q26 40 34 42Z" fill="#c6631e"/>
    <circle cx="53" cy="40" r="3" fill="#e8a335"/>
  `],
  winter:["松雪",`
    <path d="M0 47L22 40L39 26L55 16M18 41L12 27M40 26L32 14" fill="none" stroke="#614434" stroke-width="3"/>
    <path d="M27 32L8 36L0 26L8 31L4 22L15 30L16 17L21 29L28 23L26 31M29 22L17 12L30 17L25 6L34 14L41 5L38 20L29 22M48 24L42 8L50 14L55 4L55 18L64 10L60 23ZM36 38L51 28L46 37L60 33L51 43L38 44Z" fill="#255753"/>
    <path d="M3 27Q0 22 9 22Q16 15 21 21Q32 22 25 27L16 27L11 30ZM25 13Q18 9 27 6Q38 3 45 7Q50 14 39 13L32 11ZM40 34Q43 27 53 29T60 36L53 34L48 36Z" fill="#fffef7"/>
    <circle cx="56" cy="16" r="2.7" fill="#b14532"/><circle cx="61" cy="19" r="2.5" fill="#c35041"/>
    <path d="M7 8H15M11 4V12" stroke="#fff"/>
  `]
};

export function seasonTiles(active:Season){
  return `<div class="season-tiles" role="group" aria-label="四季">
    ${(Object.keys(plates) as Season[]).map(id=>{
      const [name,plate]=plates[id];
      return `<button type="button" data-season="${id}" aria-pressed="${id===active}">
        <svg viewBox="0 0 64 56" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${plate}</svg>
        <span><b>${SEASON_LABELS[id]}</b>${name}</span></button>`;
    }).join("")}</div>`;
}
