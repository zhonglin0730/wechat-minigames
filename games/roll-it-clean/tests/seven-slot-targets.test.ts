import {expect,it} from 'vitest';
import {trayMainLevels} from '../src/content/tray-main';
import targets from '../src/content/seven-slot-targets.json';
import {minimumSevenSlots} from '../scripts/minimum-seven-slots';

it('百关结算推荐的占格目标在对应七格实盘中可达',()=>{
 expect(trayMainLevels.map(minimumSevenSlots)).toEqual(targets);
});
