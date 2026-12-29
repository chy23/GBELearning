export const ISLAND_MODULE_ID = 'island' as const;
export {
  buyIslandFurniture,
  buyIslandTheme,
  computeIslandComfortScore,
  getIslandBonus,
  placeFurnitureOnGrid,
  removeFurniturePlacement,
  rotateFurniturePlacement,
} from './logic/islandEngine';
export { IslandFurnitureSprite } from './ui/IslandFurnitureSprite';
export { IslandHomeView } from './ui/IslandHomeView';
