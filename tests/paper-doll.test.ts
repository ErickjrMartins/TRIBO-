import assert from 'node:assert/strict';
import {test} from 'node:test';
import {movementFrame} from '../client/champion-frame.js';
import {paperDollLayers,type PaperDollFrame} from '../client/paper-doll.js';
import {apply,newPlayer} from '../server/rules.js';
import {armorDefinition} from '../shared/armors.js';
import {equipmentAppearance} from '../shared/paper-doll.js';
import type {Item} from '../shared/game.js';

test('uma peça muda sua camada e qualquer camada ausente invalida o quadro inteiro',()=>{
  const rect=[0,0,96,96] as const;
  const frame:PaperDollFrame<'hands'|'head'|'boots'>={champion:'guerreiro',female:false,pose:'idle',
    direction:'down',frame:0,size:[96,96],pivot:[48,89],layers:[
    {asset:'base',rect},
    {slot:'head',visuals:{steel:[{asset:'steel-helmet',rect}]}},
    {slot:'hands',visuals:{steel:[{asset:'steel-gloves',rect}],dragon:[{asset:'dragon-gloves',rect}],hidden:[]}},
  ]};
  const layers=(hands?:string)=>paperDollLayers(frame,{head:'steel',hands})?.map(layer=>layer.asset);
  assert.deepEqual(layers('steel'),['base','steel-helmet','steel-gloves']);
  assert.deepEqual(layers('dragon'),['base','steel-helmet','dragon-gloves']);
  assert.deepEqual(layers(),['base','steel-helmet']);
  assert.deepEqual(layers('hidden'),layers());
  assert.equal(layers('constructor'),undefined);
  assert.equal(paperDollLayers(frame,{head:'steel',boots:'steel'}),undefined);
  assert.equal(paperDollLayers(frame,{head:'unknown'}),undefined);
});

test('a aparência é derivada dos itens equipados e respeita saves anteriores',()=>{
  const player=newPlayer('Ardan','guerreiro',false);
  const before=equipmentAppearance(player);
  assert.ok(before?.['Arma principal']);
  const definition='armaduras04-guerreiro-aco-luvas';
  const item:Item={...armorDefinition(definition)!.gear,id:'luvas-instancia',origin:'Teste'};
  player.items.push(item);
  assert.throws(()=>apply(player,{action:'equip',id:item.id}),/Nível 20/);
  assert.deepEqual(equipmentAppearance(player),before);
  player.level=20;
  assert.throws(()=>apply(player,{action:'equip',id:'luvas-fora-do-save'}),/incompatível/);
  apply(player,{action:'equip',id:item.id});
  const withGloves={...before,Luvas:definition};
  assert.deepEqual(equipmentAppearance(player),withGloves);
  assert.deepEqual(equipmentAppearance(JSON.parse(JSON.stringify(player))),withGloves);
  apply(player,{action:'unequip',id:item.id});
  assert.deepEqual(equipmentAppearance(player),before);
  assert.equal(equipmentAppearance({...player,female:true}),undefined);
});

test('mapa segue o relógio, o pivô e a escala originais nos quatro sentidos',()=>{
  for(const pose of ['idle','run'] as const){
    const {entry}=movementFrame('guerreiro',pose,'down',0)!;
    for(const [direction,row] of [['down',0],['left',1],['right',1],['up',2]] as const){
      for(let index=0;index<entry.framesPerDirection;index++){
        const time=(index+.5)*entry.cycleMs/entry.framesPerDirection;
        const frame=movementFrame('guerreiro',pose,direction,time)!;
        assert.equal(frame.index,row*entry.framesPerDirection+index);
        assert.equal(frame.flip,direction==='right');
        assert.deepEqual(frame.origin,{x:.5,y:89/96});
        assert.equal(frame.scale,.51);
      }
      assert.equal(movementFrame('guerreiro',pose,direction,entry.cycleMs)?.frame,0);
    }
  }
});
