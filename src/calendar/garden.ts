import type {UserSettings,Season,WeatherType} from "../types/sanctuary";
import {getBeijingClockSnapshot} from "./beijingCalendar";

export type GardenLight=Pick<UserSettings,"timeOfDay"|"weather"|"season">;
type Options=Pick<UserSettings,keyof GardenLight|"atmosphereMode">;

// Presets are a viewing choice. Preserve a visitor's custom time and weather
// while the sunlit scene is open. Live follows the calendar without location
// permission or an online weather request.
export function gardenLight(settings:Options,when=Date.now()):GardenLight{
  const {timeOfDay,season,weather,atmosphereMode}=settings;
  if(atmosphereMode==="live"){
    const bj=getBeijingClockSnapshot(when);
    return {timeOfDay:bj.timeOfDay,season:bj.season,weather};
  }
  if(atmosphereMode==="sunlit")return {timeOfDay:"noon",weather:"sunny",season};
  return {timeOfDay,season,weather};
}

// Keep every other visible choice when switching a single control.
// Choosing the weather never stops the Beijing clock.
export function adjustGarden(settings:UserSettings,choice:Partial<GardenLight>,when=Date.now()):UserSettings{
  const mode=settings.atmosphereMode;
  if(mode==="live"&&!choice.timeOfDay&&!choice.season)return {...settings,...choice};
  if(mode==="sunlit"&&!choice.timeOfDay&&!choice.weather)return {...settings,...choice};
  return {...settings,...gardenLight(settings,when),...choice,atmosphereMode:"custom"};
}

export function snowCover(season:Season,weather:WeatherType){
  if(weather==="snow")return 1;
  if(season!=="winter"||weather==="rain")return 0;
  return weather==="mist"?.682:.826;
}
