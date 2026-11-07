import type {Level} from '../core/game';
export interface StrategyLevel {id:number;stages:Level[];}
// 固定八幕，配色与真实出口共同求解；制作过程见 prepare-strategy-samples.mjs。
export const strategySamples:StrategyLevel[]=[
 {
  "id": 1,
  "stages": [
   {
    "id": 1,
    "ribbons": [
     {
      "id": "s1-1",
      "x": 40,
      "y": 129,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 7,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s1-2",
      "x": 40,
      "y": 174,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 9,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s1-3",
      "x": 40,
      "y": 294,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 5,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s1-4",
      "x": 40,
      "y": 414,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 3,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s1-5",
      "x": 115.99999999999999,
      "y": 95,
      "length": 430,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 8,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s1-6",
      "x": 266,
      "y": 95,
      "length": 430,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 1,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s1-7",
      "x": 40,
      "y": 234,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 2,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s1-8",
      "x": 40,
      "y": 354,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 10,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s1-9",
      "x": 191,
      "y": 95,
      "length": 430,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 4,
      "color": 0,
      "from": "start"
     }
    ]
   }
  ]
 },
 {
  "id": 2,
  "stages": [
   {
    "id": 2,
    "ribbons": [
     {
      "id": "s2-1",
      "x": 57.46343185075065,
      "y": 284.8058086454473,
      "length": 180,
      "width": 32,
      "angle": -65,
      "axis": "h",
      "z": 2,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s2-2",
      "x": 24.05771365940052,
      "y": 241.14359353944897,
      "length": 180,
      "width": 32,
      "angle": -30,
      "axis": "h",
      "z": 12,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s2-3",
      "x": 21.73696905570543,
      "y": 186.21686798324285,
      "length": 180,
      "width": 32,
      "angle": 5,
      "axis": "h",
      "z": 1,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s2-4",
      "x": 302.5365681492493,
      "y": 325.1941913545527,
      "length": 180,
      "width": 32,
      "angle": 115,
      "axis": "h",
      "z": 4,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s2-5",
      "x": 335.9422863405995,
      "y": 368.856406460551,
      "length": 180,
      "width": 32,
      "angle": 150,
      "axis": "h",
      "z": 8,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s2-6",
      "x": 338.2630309442946,
      "y": 423.7831320167571,
      "length": 180,
      "width": 32,
      "angle": 185,
      "axis": "h",
      "z": 13,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s2-7",
      "x": 211.35640646055103,
      "y": 128.38784067832273,
      "length": 170,
      "width": 32,
      "angle": 60,
      "axis": "h",
      "z": 5,
      "color": 2,
      "from": "end"
     },
     {
      "id": "s2-8",
      "x": 263.3473533030189,
      "y": 126.71794254616415,
      "length": 170,
      "width": 32,
      "angle": 95,
      "axis": "h",
      "z": 6,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s2-9",
      "x": 306.8936579132595,
      "y": 155.1708240898715,
      "length": 170,
      "width": 32,
      "angle": 130,
      "axis": "h",
      "z": 3,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s2-10",
      "x": 138.64359353944894,
      "y": 501.61215932167727,
      "length": 170,
      "width": 32,
      "angle": -120,
      "axis": "h",
      "z": 9,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s2-11",
      "x": 86.65264669698114,
      "y": 503.2820574538359,
      "length": 170,
      "width": 32,
      "angle": -85,
      "axis": "h",
      "z": 10,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s2-12",
      "x": 43.106342086740504,
      "y": 474.8291759101285,
      "length": 170,
      "width": 32,
      "angle": -50,
      "axis": "h",
      "z": 14,
      "color": 2,
      "from": "end"
     }
    ]
   }
  ]
 },
 {
  "id": 3,
  "stages": [
   {
    "id": 3,
    "ribbons": [
     {
      "id": "s3-1",
      "x": 73.22687604083131,
      "y": 279.14570696119915,
      "length": 270,
      "width": 32,
      "angle": -45,
      "axis": "h",
      "z": 9,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s3-2",
      "x": 45,
      "y": 179,
      "length": 270,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 12,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s3-3",
      "x": 95.85429303880085,
      "y": 88.22687604083133,
      "length": 270,
      "width": 32,
      "angle": 45,
      "axis": "h",
      "z": 1,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s3-4",
      "x": 196,
      "y": 60,
      "length": 270,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 4,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s3-5",
      "x": 95.85429303880085,
      "y": 318.22687604083137,
      "length": 270,
      "width": 32,
      "angle": 45,
      "axis": "h",
      "z": 8,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s3-6",
      "x": 45,
      "y": 409,
      "length": 270,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 10,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s3-7",
      "x": 73.22687604083131,
      "y": 509.14570696119915,
      "length": 270,
      "width": 32,
      "angle": -45,
      "axis": "h",
      "z": 3,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s3-8",
      "x": 196,
      "y": 290,
      "length": 270,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 13,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s3-9",
      "x": 85.99999999999999,
      "y": 90,
      "length": 440,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 5,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s3-10",
      "x": 40,
      "y": 239,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 15,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s3-11",
      "x": 306,
      "y": 90,
      "length": 440,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 14,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s3-12",
      "x": 40,
      "y": 349,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 2,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s3-13",
      "x": 40,
      "y": 144,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 7,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s3-14",
      "x": 40,
      "y": 294,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 6,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s3-15",
      "x": 40,
      "y": 444,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 11,
      "color": 2,
      "from": "start"
     }
    ]
   }
  ]
 },
 {
  "id": 4,
  "stages": [
   {
    "id": 4,
    "ribbons": [
     {
      "id": "s4-1",
      "x": 45,
      "y": 184,
      "length": 270,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 16,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s4-2",
      "x": 64.41034093790344,
      "y": 128.44561007241919,
      "length": 270,
      "width": 32,
      "angle": 25,
      "axis": "h",
      "z": 12,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s4-3",
      "x": 105.48038378222083,
      "y": 86.29939842395333,
      "length": 270,
      "width": 32,
      "angle": 50,
      "axis": "h",
      "z": 3,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s4-4",
      "x": 160.51424213178478,
      "y": 65.45890872933545,
      "length": 270,
      "width": 32,
      "angle": 75,
      "axis": "h",
      "z": 18,
      "color": 5,
      "from": "end"
     },
     {
      "id": "s4-5",
      "x": 219.1994280332309,
      "y": 69.8293241860228,
      "length": 270,
      "width": 32,
      "angle": 100,
      "axis": "h",
      "z": 1,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s4-6",
      "x": 270.539251616015,
      "y": 98.59169700260281,
      "length": 270,
      "width": 32,
      "angle": 125,
      "axis": "h",
      "z": 9,
      "color": 5,
      "from": "end"
     },
     {
      "id": "s4-7",
      "x": 304.9134295108992,
      "y": 146.35640646055103,
      "length": 270,
      "width": 32,
      "angle": 150,
      "axis": "h",
      "z": 10,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s4-8",
      "x": 53.74111817261611,
      "y": 369.60461569053456,
      "length": 270,
      "width": 32,
      "angle": 15,
      "axis": "h",
      "z": 20,
      "color": 4,
      "from": "end"
     },
     {
      "id": "s4-9",
      "x": 86.8686019339226,
      "y": 320.96696160241356,
      "length": 270,
      "width": 32,
      "angle": 40,
      "axis": "h",
      "z": 7,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s4-10",
      "x": 137.44745925759196,
      "y": 290.88655656220106,
      "length": 270,
      "width": 32,
      "angle": 65,
      "axis": "h",
      "z": 2,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s4-11",
      "x": 196,
      "y": 285,
      "length": 270,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 15,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s4-12",
      "x": 251.55438992758081,
      "y": 304.4103409379034,
      "length": 270,
      "width": 32,
      "angle": 115,
      "axis": "h",
      "z": 6,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s4-13",
      "x": 293.70060157604667,
      "y": 345.4803837822208,
      "length": 270,
      "width": 32,
      "angle": 140,
      "axis": "h",
      "z": 4,
      "color": 5,
      "from": "start"
     },
     {
      "id": "s4-14",
      "x": 314.54109127066454,
      "y": 400.5142421317848,
      "length": 270,
      "width": 32,
      "angle": 165,
      "axis": "h",
      "z": 5,
      "color": 2,
      "from": "end"
     },
     {
      "id": "s4-15",
      "x": 40,
      "y": 259,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 11,
      "color": 0,
      "from": "start"
     }
    ]
   }
  ]
 },
 {
  "id": 5,
  "stages": [
   {
    "id": 5,
    "ribbons": [
     {
      "id": "s5-1",
      "x": 20,
      "y": 169,
      "length": 150,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 1,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s5-2",
      "x": 71.35640646055101,
      "y": 112.0480947161671,
      "length": 150,
      "width": 32,
      "angle": 60,
      "axis": "h",
      "z": 5,
      "color": 4,
      "from": "end"
     },
     {
      "id": "s5-3",
      "x": 146.35640646055103,
      "y": 128.0480947161671,
      "length": 150,
      "width": 32,
      "angle": 120,
      "axis": "h",
      "z": 9,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s5-4",
      "x": 190,
      "y": 169,
      "length": 150,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 6,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s5-5",
      "x": 241.35640646055103,
      "y": 112.0480947161671,
      "length": 150,
      "width": 32,
      "angle": 60,
      "axis": "h",
      "z": 4,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s5-6",
      "x": 316.356406460551,
      "y": 128.0480947161671,
      "length": 150,
      "width": 32,
      "angle": 120,
      "axis": "h",
      "z": 8,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s5-7",
      "x": 20,
      "y": 429,
      "length": 150,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 2,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s5-8",
      "x": 71.35640646055101,
      "y": 372.0480947161671,
      "length": 150,
      "width": 32,
      "angle": 60,
      "axis": "h",
      "z": 3,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s5-9",
      "x": 146.35640646055103,
      "y": 388.0480947161671,
      "length": 150,
      "width": 32,
      "angle": 120,
      "axis": "h",
      "z": 16,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s5-10",
      "x": 190,
      "y": 429,
      "length": 150,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 7,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s5-11",
      "x": 241.35640646055103,
      "y": 372.0480947161671,
      "length": 150,
      "width": 32,
      "angle": 60,
      "axis": "h",
      "z": 15,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s5-12",
      "x": 316.356406460551,
      "y": 388.0480947161671,
      "length": 150,
      "width": 32,
      "angle": 120,
      "axis": "h",
      "z": 11,
      "color": 2,
      "from": "end"
     },
     {
      "id": "s5-13",
      "x": 40,
      "y": 234,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 10,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s5-14",
      "x": 160.99999999999997,
      "y": 75,
      "length": 470,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 14,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s5-15",
      "x": 40,
      "y": 354,
      "length": 280,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 13,
      "color": 4,
      "from": "start"
     }
    ]
   },
   {
    "id": 6,
    "ribbons": [
     {
      "id": "s6-1",
      "x": 43.13957020153722,
      "y": 240.45070078294754,
      "length": 170,
      "width": 32,
      "angle": -55,
      "axis": "h",
      "z": 2,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s6-2",
      "x": 19.65380493998708,
      "y": 194.0366302501073,
      "length": 170,
      "width": 32,
      "angle": -20,
      "axis": "h",
      "z": 20,
      "color": 4,
      "from": "end"
     },
     {
      "id": "s6-3",
      "x": 27.037409487069525,
      "y": 142.54556794566065,
      "length": 170,
      "width": 32,
      "angle": 15,
      "axis": "h",
      "z": 1,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s6-4",
      "x": 62.6197642665478,
      "y": 104.60162057990223,
      "length": 170,
      "width": 32,
      "angle": 50,
      "axis": "h",
      "z": 9,
      "color": 5,
      "from": "end"
     },
     {
      "id": "s6-5",
      "x": 113.53087703591699,
      "y": 93.92895877823909,
      "length": 170,
      "width": 32,
      "angle": 85,
      "axis": "h",
      "z": 5,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s6-6",
      "x": 218.83966317117327,
      "y": 383.13296138148513,
      "length": 160,
      "width": 32,
      "angle": -75,
      "axis": "h",
      "z": 4,
      "color": 2,
      "from": "end"
     },
     {
      "id": "s6-7",
      "x": 183.43184279549712,
      "y": 349.16629768501946,
      "length": 160,
      "width": 32,
      "angle": -40,
      "axis": "h",
      "z": 7,
      "color": 5,
      "from": "start"
     },
     {
      "id": "s6-8",
      "x": 173.90993226869784,
      "y": 301.0333442503447,
      "length": 160,
      "width": 32,
      "angle": -5,
      "axis": "h",
      "z": 13,
      "color": 2,
      "from": "end"
     },
     {
      "id": "s6-9",
      "x": 193.7179676972449,
      "y": 256.143593539449,
      "length": 160,
      "width": 32,
      "angle": 30,
      "axis": "h",
      "z": 6,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s6-10",
      "x": 235.69146365333043,
      "y": 230.7334848492168,
      "length": 160,
      "width": 32,
      "angle": 65,
      "axis": "h",
      "z": 3,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s6-11",
      "x": 81.65264669698114,
      "y": 533.2820574538359,
      "length": 170,
      "width": 32,
      "angle": -85,
      "axis": "h",
      "z": 18,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s6-12",
      "x": 38.106342086740504,
      "y": 504.8291759101285,
      "length": 170,
      "width": 32,
      "angle": -50,
      "axis": "h",
      "z": 17,
      "color": 5,
      "from": "end"
     },
     {
      "id": "s6-13",
      "x": 18.75520004378886,
      "y": 456.5448056130891,
      "length": 170,
      "width": 32,
      "angle": -15,
      "axis": "h",
      "z": 15,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s6-14",
      "x": 30.598449526408476,
      "y": 405.8932058847436,
      "length": 170,
      "width": 32,
      "angle": 20,
      "axis": "h",
      "z": 12,
      "color": 4,
      "from": "end"
     },
     {
      "id": "s6-15",
      "x": 69.35243561878495,
      "y": 371.19485325381896,
      "length": 170,
      "width": 32,
      "angle": 55,
      "axis": "h",
      "z": 10,
      "color": 1,
      "from": "start"
     }
    ]
   }
  ]
 },
 {
  "id": 6,
  "stages": [
   {
    "id": 7,
    "ribbons": [
     {
      "id": "s7-1",
      "x": 20,
      "y": 174,
      "length": 160,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 2,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s7-2",
      "x": 43.6450594384974,
      "y": 131.00745238329245,
      "length": 160,
      "width": 32,
      "angle": 35,
      "axis": "h",
      "z": 19,
      "color": 5,
      "from": "end"
     },
     {
      "id": "s7-3",
      "x": 87.67347046652102,
      "y": 109.35226804391664,
      "length": 160,
      "width": 32,
      "angle": 70,
      "axis": "h",
      "z": 1,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s7-4",
      "x": 136.16033682882676,
      "y": 116.86703861851487,
      "length": 160,
      "width": 32,
      "angle": 105,
      "axis": "h",
      "z": 8,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s7-5",
      "x": 254.74928961242344,
      "y": 108.5848291752342,
      "length": 160,
      "width": 32,
      "angle": 75,
      "axis": "h",
      "z": 4,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s7-6",
      "x": 302.39669339862803,
      "y": 120.29691263033801,
      "length": 160,
      "width": 32,
      "angle": 110,
      "axis": "h",
      "z": 17,
      "color": 2,
      "from": "end"
     },
     {
      "id": "s7-7",
      "x": 334.7093865247361,
      "y": 157.22031780054016,
      "length": 160,
      "width": 32,
      "angle": 145,
      "axis": "h",
      "z": 6,
      "color": 5,
      "from": "end"
     },
     {
      "id": "s7-8",
      "x": 340,
      "y": 206,
      "length": 160,
      "width": 32,
      "angle": 180,
      "axis": "h",
      "z": 16,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s7-9",
      "x": 105.25071038757658,
      "y": 511.41517082476577,
      "length": 160,
      "width": 32,
      "angle": -105,
      "axis": "h",
      "z": 7,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s7-10",
      "x": 57.60330660137196,
      "y": 499.70308736966194,
      "length": 160,
      "width": 32,
      "angle": -70,
      "axis": "h",
      "z": 9,
      "color": 4,
      "from": "end"
     },
     {
      "id": "s7-11",
      "x": 25.290613475263925,
      "y": 462.77968219945984,
      "length": 160,
      "width": 32,
      "angle": -35,
      "axis": "h",
      "z": 3,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s7-12",
      "x": 20,
      "y": 414,
      "length": 160,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 14,
      "color": 5,
      "from": "end"
     },
     {
      "id": "s7-13",
      "x": 180,
      "y": 414,
      "length": 160,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 22,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s7-14",
      "x": 203.6450594384974,
      "y": 371.00745238329245,
      "length": 160,
      "width": 32,
      "angle": 35,
      "axis": "h",
      "z": 13,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s7-15",
      "x": 247.67347046652102,
      "y": 349.35226804391664,
      "length": 160,
      "width": 32,
      "angle": 70,
      "axis": "h",
      "z": 10,
      "color": 1,
      "from": "start"
     }
    ]
   },
   {
    "id": 8,
    "ribbons": [
     {
      "id": "s8-1",
      "x": 90,
      "y": 189,
      "length": 180,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 5,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s8-2",
      "x": 106,
      "y": 205,
      "length": 210,
      "width": 32,
      "angle": 90,
      "axis": "h",
      "z": 1,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s8-3",
      "x": 90,
      "y": 399,
      "length": 180,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 4,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s8-4",
      "x": 76.76240994676405,
      "y": 295.61017305526644,
      "length": 260,
      "width": 32,
      "angle": -45,
      "axis": "h",
      "z": 7,
      "color": 4,
      "from": "start"
     },
     {
      "id": "s8-5",
      "x": 99.38982694473358,
      "y": 111.76240994676407,
      "length": 260,
      "width": 32,
      "angle": 45,
      "axis": "h",
      "z": 9,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s8-6",
      "x": 76.76240994676405,
      "y": 485.61017305526644,
      "length": 260,
      "width": 32,
      "angle": -45,
      "axis": "h",
      "z": 10,
      "color": 1,
      "from": "end"
     },
     {
      "id": "s8-7",
      "x": 99.38982694473358,
      "y": 301.7624099467641,
      "length": 260,
      "width": 32,
      "angle": 45,
      "axis": "h",
      "z": 2,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s8-8",
      "x": 24.38637369670888,
      "y": 339.9118000177046,
      "length": 150,
      "width": 32,
      "angle": -35,
      "axis": "h",
      "z": 19,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s8-9",
      "x": 20,
      "y": 294,
      "length": 150,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 17,
      "color": 0,
      "from": "end"
     },
     {
      "id": "s8-10",
      "x": 42.74081965994235,
      "y": 253.8753345650477,
      "length": 150,
      "width": 32,
      "angle": 35,
      "axis": "h",
      "z": 18,
      "color": 2,
      "from": "end"
     },
     {
      "id": "s8-11",
      "x": 224.3134073180003,
      "y": 375.00462426573245,
      "length": 150,
      "width": 32,
      "angle": -70,
      "axis": "h",
      "z": 6,
      "color": 1,
      "from": "start"
     },
     {
      "id": "s8-12",
      "x": 194.38637369670886,
      "y": 339.9118000177046,
      "length": 150,
      "width": 32,
      "angle": -35,
      "axis": "h",
      "z": 12,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s8-13",
      "x": 190,
      "y": 294,
      "length": 150,
      "width": 32,
      "angle": 0,
      "axis": "h",
      "z": 11,
      "color": 2,
      "from": "start"
     },
     {
      "id": "s8-14",
      "x": 212.74081965994236,
      "y": 253.8753345650477,
      "length": 150,
      "width": 32,
      "angle": 35,
      "axis": "h",
      "z": 13,
      "color": 0,
      "from": "start"
     },
     {
      "id": "s8-15",
      "x": 254.38357118314937,
      "y": 234.05073114784616,
      "length": 150,
      "width": 32,
      "angle": 70,
      "axis": "h",
      "z": 3,
      "color": 0,
      "from": "start"
     }
    ]
   }
  ]
 }
];
