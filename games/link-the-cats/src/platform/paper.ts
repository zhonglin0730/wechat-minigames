// Wx loads this entry once, alongside the art. Web imports the same code directly.
import {createProduct} from '../render/product.ts';
import {createBackup,createAdQuota} from './wechat-cloud.ts';
import {SAVE_KEY} from './store.ts';
const paper={createProduct,createBackup,createAdQuota,SAVE_KEY};
export type Paper=typeof paper;
declare const GameGlobal:{linkCatsDash:Paper};
GameGlobal.linkCatsDash=paper;
