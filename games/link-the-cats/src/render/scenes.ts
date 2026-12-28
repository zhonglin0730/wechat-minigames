// 微信随纸艺分包加载，Web 直接使用同一组绘制函数。
import {contact,roomAir} from './room-air.ts';
import {coverCompanion} from './courtyard.ts';
import {paintPrize,paintLevelProp,propRect} from './room-decor.ts';
import { basketPosition, basketTravelMs, curtainMs, paintWindowCompanion, paintWindowSunlight, plantSniffPose, sniffMs, windChimeMs, windChimePose } from './home-window.ts';
import { flowerpotBounds, paintRoomDecor, paintSleepBasketBack, paintSleepBasketFront, paintWindChime, paintWindowCurtain, paintWindowFlowerpot, sleepBasketBounds, windowLayout } from './room-decor.ts';
import { paintDeskCompanion, paintDeskLight, pencilContactMs, pencilTapMs, pencilTapPose } from './home-window.ts';
import { deskLampBounds, pencilPotBounds } from './room-decor.ts';
import {charm,festival,postcard,roofStep} from './travel.ts';
import { alternateLight, atmosphere, cushion, memoryPrint } from './revisit.ts';
import {actionCat} from './cat-acting.ts';
import {rushRail,pawStrike} from './rush.ts';
import {sunbeam,sunMeter} from './sunlight.ts';
import {craftNames,craftHint,craftTip,craftToast,craftMeter,dewDrop} from './craft.ts';
import {craftDuration,craftTrail,craftProp,craftDuet} from './craft-show.ts';
import {burstRing,confetti,hop,paw,pawLift,revealLift,ribbon,streak} from './match-feel.ts';
import {orangePage,collar,bondGain,bondTag,highFive} from './orange-book.ts';
import {levelPaper,portrait,settingsMark} from './collection-book.ts';
import {glint,teaNote,teaNoteBounds,laterMessage,motion,trellisPose,petPose,petDetail,afterProps,catLines,halo,yarnX} from './room-life.ts';
import {makeGameTable, threadColor, trayMargin, lacquer,foil, toolButton} from './game-table.ts';
import {bellSeal, tileFocus, goalSeal, paperEdge, revealDuration, sealCorner} from './reveal.ts';
import {scarf,wishTag,wishRoom,kitten,rescueWin,lineCaption,lineMark,burstTrail} from './wishes.ts';
export const scenes={
  scarf,wishTag,wishRoom,kitten,rescueWin,lineCaption,lineMark,burstTrail,
    levelPaper,portrait,settingsMark,
    glint,teaNote,teaNoteBounds,laterMessage,motion,trellisPose,petPose,petDetail,afterProps,catLines,halo,yarnX,
    makeGameTable, threadColor, trayMargin, lacquer,foil, toolButton,
    bellSeal, tileFocus, goalSeal, paperEdge, revealDuration, sealCorner,
  orangePage,collar,bondGain,bondTag,highFive,
  coverCompanion,
  rushRail,pawStrike,actionCat,burstRing,confetti,hop,paw,pawLift,revealLift,ribbon,streak,
  contact,roomAir,sunbeam,sunMeter,
  craftNames,craftHint,craftTip,craftToast,craftMeter,dewDrop,
  craftDuration,craftTrail,craftProp,craftDuet,
  paintPrize,paintLevelProp,propRect,
  basketPosition,basketTravelMs,curtainMs,paintWindowCompanion,paintWindowSunlight,plantSniffPose,sniffMs,windChimeMs,windChimePose,
  flowerpotBounds,paintRoomDecor,paintSleepBasketBack,paintSleepBasketFront,paintWindChime,paintWindowCurtain,paintWindowFlowerpot,sleepBasketBounds,windowLayout,
  paintDeskCompanion,paintDeskLight,pencilContactMs,pencilTapMs,pencilTapPose,
  deskLampBounds,pencilPotBounds,
  charm,festival,postcard,roofStep,
  alternateLight,atmosphere,cushion,memoryPrint,
};
