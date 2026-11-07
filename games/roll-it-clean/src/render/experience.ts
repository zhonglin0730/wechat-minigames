import {createProduct,type ProductHost,type WholeMode} from './product';
import type {CanvasContext} from './types';
import type {Level} from '../core/game';

/** Web 与微信共用同一主线；旧 strategy 链接也进入主线首页。 */
export function createExperience(ctx:CanvasContext,host:ProductHost,levels:Level[],mode?:WholeMode){
 return createProduct(ctx,host,levels,mode);
}
