export function createScore(){
 let combo=0,score=0,maxCombo=0;
 return {success(){combo++;score+=100*combo;maxCombo=Math.max(maxCombo,combo);},break(){combo=0;},state(){return {combo,score,maxCombo};}};
}
