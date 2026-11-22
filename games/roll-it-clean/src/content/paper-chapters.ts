export const paperChapterSize=20;
export const paperChapterCount=5;

export function paperChapterAt(level:number){
 return Math.min(paperChapterCount,Math.max(1,Math.ceil(level/paperChapterSize)));
}

export function chapterBreathingMs(level:number){
 if(level<=paperChapterSize||level>paperChapterSize*paperChapterCount)return 0;
 const step=(level-1)%paperChapterSize+1;
 if(step<=3)return (8-step*2)*1000;
 // The keepsake levels and the final two boards use the full chapter pace.
 return step%5===1||step%5===2?2000:0;
}
