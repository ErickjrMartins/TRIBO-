export default {
  "version": 1,
  "status": "prototipo_estatico_conceitual",
  "pose": {"champion":"guerreiro","female":false,"pose":"guard","direction":"right","frame":0},
  "hands": {"main":[322,221],"off":[177,249]},
  "canvas": {"width": 500, "height": 627, "footPivot": [205,555]},
  "base": {"path":"sprites/base/guerreiro.png","rect":[0,0,417,627]},
  "foregroundArmPolygon": [[151,221],[172,214],[191,219],[203,235],[240,243],[271,234],[282,220],[298,210],[321,204],[340,211],[346,238],[327,253],[301,268],[278,281],[228,289],[190,290],[170,276],[154,249]],
  "order": ["base","boots","torso","weapon","foregroundArm","gloves","head"],
  "slots": {
    "head": {"label":"Capacete","pieces":[{"file":"capacete.png","rect":[143,77,132,130]}]},
    "torso":{"label":"Peitoral","pieces":[{"file":"peitoral.png","rect":[125,165,138,172]}]},
    "gloves":{"label":"Luvas","pieces":[{"file":"luvas.png","rect":[164,210,178,83]}]},
    "boots":{"label":"Botas","pieces":[{"file":"bota_esquerda.png","rect":[45,439,83,120]},{"file":"bota_direita.png","rect":[266,438,94,119]}]},
    "weapon":{"label":"Arma","pieces":[{"file":"espada.png","rect":[284,14,190,224]}]}
  },
  "sets":{"aco":{"label":"Aço"},"dragao":{"label":"Dragão"}},
  "note":"Coordenadas de um único quadro conceitual. Nunca extrapolar para outro frame ou sprite de produção."
} as const;
