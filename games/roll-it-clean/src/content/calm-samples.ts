import {defineWholeLevel,sampleIdentity} from '../core/content';
import type {Level} from '../core/game';
import {sampleCopy} from '../copy';

const boards:Level[]=[
 {id:1401,ribbons:[
  {"id":"petal-0-0","x":231.302877,"y":266.216273,"length":95,"width":36,"axis":"h","angle":-25,"from":"start","z":0,"color":0},
  {"id":"petal-0-1","x":246.517135,"y":321.156647,"length":95,"width":36,"axis":"h","angle":25,"from":"start","z":0,"color":1},
  {"id":"clasp-0","x":308,"y":227,"length":166,"width":36,"axis":"h","angle":90,"from":"start","z":1,"color":3},
  {"id":"petal-1-0","x":223.783727,"y":361.302877,"length":95,"width":36,"axis":"h","angle":65,"from":"start","z":0,"color":1},
  {"id":"petal-1-1","x":168.843353,"y":376.517135,"length":95,"width":36,"axis":"h","angle":115,"from":"start","z":0,"color":2},
  {"id":"clasp-1","x":263,"y":438,"length":166,"width":36,"axis":"h","angle":180,"from":"start","z":1,"color":4},
  {"id":"petal-2-0","x":128.697123,"y":353.783727,"length":95,"width":36,"axis":"h","angle":155,"from":"start","z":0,"color":2},
  {"id":"petal-2-1","x":113.482865,"y":298.843353,"length":95,"width":36,"axis":"h","angle":205,"from":"start","z":0,"color":3},
  {"id":"clasp-2","x":52,"y":393,"length":166,"width":36,"axis":"h","angle":270,"from":"start","z":1,"color":5},
  {"id":"petal-3-0","x":136.216273,"y":258.697123,"length":95,"width":36,"axis":"h","angle":245,"from":"start","z":0,"color":3},
  {"id":"petal-3-1","x":191.156647,"y":243.482865,"length":95,"width":36,"axis":"h","angle":295,"from":"start","z":0,"color":4},
  {"id":"clasp-3","x":97,"y":182,"length":166,"width":36,"axis":"h","angle":360,"from":"start","z":1,"color":0},
 ]},
 {id:1402,ribbons:[
  {"id":"island-0-base","x":41.703193,"y":112.084192,"length":120,"width":36,"axis":"h","angle":15,"from":"end","z":0,"color":0},
  {"id":"island-0-key","x":94.40881,"y":101.14056,"length":80,"width":36,"axis":"h","angle":65,"from":"end","z":1,"color":2},
  {"id":"island-0-free","x":103.689111,"y":41.911543,"length":70,"width":36,"axis":"h","angle":30,"from":"end","z":0,"color":3},
  {"id":"island-1-base","x":317.614292,"y":311.857522,"length":120,"width":36,"axis":"h","angle":165,"from":"start","z":0,"color":1},
  {"id":"island-1-key","x":263.198321,"y":353.090458,"length":80,"width":36,"axis":"h","angle":235,"from":"end","z":1,"color":3},
  {"id":"island-1-free","x":264.310889,"y":238.088457,"length":70,"width":36,"axis":"h","angle":150,"from":"end","z":0,"color":4},
  {"id":"island-2-base","x":37.385708,"y":493.142478,"length":120,"width":36,"axis":"h","angle":-15,"from":"end","z":0,"color":2},
  {"id":"island-2-key","x":91.801679,"y":451.909542,"length":80,"width":36,"axis":"h","angle":55,"from":"end","z":1,"color":4},
  {"id":"island-2-free","x":108.689111,"y":391.911543,"length":70,"width":36,"axis":"h","angle":30,"from":"end","z":0,"color":5},
  {"id":"island-2-tip","x":191.255933,"y":531.766339,"length":80,"width":36,"axis":"h","angle":-20,"from":"start","z":0,"color":0},
 ]},
 {id:1403,ribbons:[
  {"id":"ray-0","x":129.411543,"y":205.737206,"length":70,"width":36,"axis":"h","angle":-60,"from":"end","z":0,"color":0},
  {"id":"ray-1","x":162.694712,"y":225.504563,"length":70,"width":36,"axis":"h","angle":-40,"from":"end","z":0,"color":1},
  {"id":"ray-2","x":187.209826,"y":255.463317,"length":70,"width":36,"axis":"h","angle":-20,"from":"end","z":0,"color":2},
  {"id":"ray-3","x":200,"y":292,"length":70,"width":36,"axis":"h","angle":0,"from":"end","z":0,"color":3},
  {"id":"ray-4","x":199.522551,"y":330.707749,"length":70,"width":36,"axis":"h","angle":20,"from":"end","z":0,"color":4},
  {"id":"ray-5","x":185.835066,"y":366.917837,"length":70,"width":36,"axis":"h","angle":40,"from":"end","z":0,"color":5},
  {"id":"ray-6","x":160.588457,"y":396.262794,"length":70,"width":36,"axis":"h","angle":60,"from":"end","z":0,"color":0},
  {"id":"release","x":50.5,"y":292,"length":65,"width":36,"axis":"h","angle":0,"from":"end","z":1,"color":3},
  {"id":"upper-free","x":25,"y":67,"length":70,"width":36,"axis":"h","angle":0,"from":"end","z":0,"color":4},
  {"id":"lower-free","x":25,"y":517,"length":70,"width":36,"axis":"h","angle":0,"from":"end","z":0,"color":1},
 ]}
];
export const calmSamples=[
 defineWholeLevel(sampleIdentity,'R1',sampleCopy.r1,[{stageId:'R1-s1',level:boards[0]}]),
 defineWholeLevel(sampleIdentity,'R2',sampleCopy.r2,[{stageId:'R2-s1',level:boards[1]},{stageId:'R2-s2',level:boards[2]}]),
];
