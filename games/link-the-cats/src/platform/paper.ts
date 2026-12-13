// The paper subpackage runs before createProduct, alongside the board artwork.
import {drawDash,rushLight} from '../render/dash.ts';
import {paperFeel} from '../render/paper-feel.ts';
declare const GameGlobal:{linkCatsDash:{drawDash:typeof drawDash;rushLight:typeof rushLight;feel:typeof paperFeel}};
GameGlobal.linkCatsDash={drawDash,rushLight,feel:paperFeel};
