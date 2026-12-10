export const naturalMaterials={
  erva_medicinal:{name:'Erva medicinal',description:'Erva fresca usada para preparar poções de vida.'},
  flor_mana:{name:'Flor de mana',description:'Flor azul usada para preparar poções de mana.'},
  madeira:{name:'Madeira',description:'Galhos aproveitáveis para cabos, suportes e reforços.'},
  minerio_cobre:{name:'Minério de cobre',description:'Metal maleável usado em ligas para o ferreiro.'},
  cristal_magico:{name:'Cristal mágico',description:'Cristal bruto usado em aprimoramentos por coleta.'},
  cogumelo_pantano:{name:'Cogumelo do pântano',description:'Ingrediente de antídotos e preparações da alquimista.'},
  fruto_cacto:{name:'Fruto de cacto',description:'Fruto suculento usado para extrair essências de mana.'},
  erva_espectral:{name:'Erva espectral',description:'Ingrediente para poções recuperadoras mais concentradas.'},
  minerio_magma:{name:'Minério de magma',description:'Minério vulcânico de forjas avançadas.'},
} as const;
export type NaturalMaterial=keyof typeof naturalMaterials;
