// The paper subpackage runs before createProduct, alongside the board artwork.
import {drawDash,rushLight} from '../render/dash.ts';
import {paperFeel} from '../render/paper-feel.ts';
import {scenes} from '../render/scenes.ts';
const paper={drawDash,rushLight,feel:paperFeel,scenes};
declare const GameGlobal:{linkCatsDash:typeof paper};
GameGlobal.linkCatsDash=paper;
export type Paper=typeof paper;
