export const DRAG_CANCEL_PX=8;
export interface ConfirmedInput {gestureId:number;target:string;x:number;y:number;}
export interface GestureResult {gestureId:number;target?:string;distance:number;reason:'confirmed'|'drag'|'unconfirmed'|'target-changed'|'cancelled';}
/** 坐标与距离均为CSS像素（微信为窗口逻辑像素），不经过画布DPR或关卡缩放。 */
export function createGestures(targetAt:(x:number,y:number)=>string|undefined,submit:(input:ConfirmedInput)=>void){
 let sequence=0,submissions=0,last:GestureResult|undefined;
 const active=new Map<number,{gestureId:number;target?:string;x:number;y:number;distance:number}>();
 function move(pointerId:number,x:number,y:number){
  const gesture=active.get(pointerId);if(!gesture)return;
  gesture.distance+=Math.hypot(x-gesture.x,y-gesture.y);gesture.x=x;gesture.y=y;
 }
 function cancel(pointerId:number){const gesture=active.get(pointerId);if(!gesture)return;active.delete(pointerId);last={gestureId:gesture.gestureId,target:gesture.target,distance:gesture.distance,reason:'cancelled'};}
 return {
  down(pointerId:number,x:number,y:number){
   const previous=active.get(pointerId);if(previous)return previous.gestureId;
   const gesture={gestureId:++sequence,target:targetAt(x,y),x,y,distance:0};active.set(pointerId,gesture);return gesture.gestureId;
  },
  move,
  up(pointerId:number,x:number,y:number){
   move(pointerId,x,y);const gesture=active.get(pointerId);if(!gesture)return;
   // 先消费再执行。重复/重入的抬起回调不能再次提交，也不能落到刚弹出的面板。
   active.delete(pointerId);
   const target=targetAt(x,y),reason=gesture.distance>DRAG_CANCEL_PX?'drag':!gesture.target||!target?'unconfirmed':gesture.target!==target?'target-changed':'confirmed';
   const result:GestureResult={gestureId:gesture.gestureId,target:gesture.target,distance:gesture.distance,reason};last=result;
   if(reason==='confirmed'){submissions++;submit({gestureId:gesture.gestureId,target:target!,x,y});}
   return {...result};
  },
  cancel,
  cancelAll(){for(const pointerId of active.keys())cancel(pointerId);},
  state:()=>({submissions,last:last?{...last}:undefined,active:[...active.values()].map(g=>({...g}))}),
 };
}
