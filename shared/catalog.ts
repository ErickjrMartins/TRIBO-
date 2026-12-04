import {armorCatalog} from './armors.js';
import {weaponCatalog} from './weapons.js';

export const equipmentCatalog=[...weaponCatalog,...armorCatalog];
const catalogById=new Map(equipmentCatalog.map(entry=>[entry.gear.definition,entry]));
export const catalogDefinition=(id:string)=>catalogById.get(id);
