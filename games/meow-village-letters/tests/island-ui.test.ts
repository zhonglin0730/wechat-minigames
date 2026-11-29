import test from 'node:test';
import assert from 'node:assert/strict';
import { MeowVillageEngine } from '../src/core/engine.ts';
import { ISLANDS } from '../src/core/islands.ts';
import { PilotAppRenderer } from '../src/render/pilot-app.ts';
import type { WeatherKind } from '../src/core/types.ts';

function scene(w: number, h: number, weather: WeatherKind, hour: number, ferryAdsSupported = true, topInset = 0) {
  let now = Date.UTC(2026,10,28,hour-8);
  const engine = new MeowVillageEngine({nowMs: () => now});
  engine.state.settings.bypassFirstDayAdGuard = true;
  engine.setWeatherSnapshot({...engine.getWeatherSnapshot(), source:'override',kind:weather,tempC:18});
  const ink: string[] = [];
  const raw = {measureText:(s:string)=>({width:s.length*11}), fillText:(s:string)=>ink.push(s),
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})};
  const ctx = new Proxy(raw,{ get:(target,key)=>key in target ? Reflect.get(target,key) : ()=>{} }) as unknown as CanvasRenderingContext2D;
  const surface = () => ({ image:{} as HTMLCanvasElement,ctx });
  const app = new PilotAppRenderer(engine,surface,{startScreen:'world_map',ferryAdsSupported,topInset});
  app.setAssets({breezeportDiorama: {width:720,height:1080} as HTMLImageElement});
  const draw = () => app.render(ctx,w,h,0,now);
  const click = (id: string) => {
    draw();
    const b = app.getButtons().find((b)=>b.id===id);
    assert.ok(b,app.screen+' 缺 '+id);
    b.run();
    draw();
  };
  const dock = () => { click('map_town_breezeport');click('map_go_town');checkLayout();click('scenic_spot_bp_pier'); };
  const checkLayout = () => {
    const buttons=app.getButtons();
    buttons.forEach(({rect:r,id},i)=>{
      assert.ok(r.x>=0 && r.y>=0 && r.w>=44 && r.h>=44 && r.x+r.w<=w && r.y+r.h<=h,id+' 越界或太小');
      for(const {rect:s,id:other} of buttons.slice(i+1)){
        assert.ok(r.x+r.w<=s.x || s.x+s.w<=r.x || r.y+r.h<=s.y || s.y+s.h<=r.y,id+' 覆盖 '+other);
      }
    });
  };
  return {app,engine,draw,click,dock,checkLayout,surface,ink,advance:()=>{now+=91000;}};
}

test('从晚风港登岛、三处采集、重进、返港和手账重读，两种尺寸均可操作',()=>{
  for (const [w,h] of [[320,568],[390,844]]) {
    for (const [weather,island] of [['clear','island_coral'],['rain','island_lotus'],['snow','island_onsen']] as const) {
      const s=scene(w,h,weather,8);
      s.app.screen='weather_modal';s.draw();
      assert.ok(s.ink.some(line=>line.includes(ISLANDS[island].name)));
      assert.ok(s.ink.some(line=>line.includes('下一班船') && line.includes('今日 12:00')));
      s.app.screen='world_map';s.dock();s.checkLayout();
      s.click('pier_buy_ticket');s.click('pier_board');s.checkLayout();
      assert.equal(s.app.screen,'island_shore');
      assert.equal(new PilotAppRenderer(s.engine,s.surface).screen,'island_shore');
      s.click('island_specialty');s.click('island_fish');s.click('island_story');s.checkLayout();
      assert.ok(s.ink.some(line=>line===ISLANDS[island].storyTitle));
      s.click('island_story_close');s.click('island_return');
      assert.equal(s.app.screen,'town_scenic');
      s.click('scenic_spot_bp_pier');s.click('pier_journal');s.click('pier_log_close');s.click('pier_close');
      s.app.screen='backpack_modal';s.click('bag_museum_tab');s.click('museum_island_log');s.click('pier_log_close');
      assert.ok(s.app.getButtons().some(b=>b.id==='museum_island_log'));
    }
  }
});

test('潮中顺风券、退潮快艇与未配置微信广告位的免费路线',()=>{
  const high=scene(390,844,'clear',12);
  high.dock();high.click('pier_ad_ticket');
  assert.equal(high.engine.getIslandForecast().tickets,1);
  high.click('pier_board');assert.equal(high.app.screen,'island_shore');
  const low=scene(320,568,'rain',11);
  low.dock();low.checkLayout();low.click('pier_ad_speedboat');assert.equal(low.app.screen,'island_shore');
  low.click('island_return');low.advance();low.click('scenic_spot_bp_pier');
  assert.ok(!low.app.getButtons().some(b=>b.id==='pier_ad_speedboat'));
  const wx=scene(320,568,'snow',12,false);wx.dock();
  assert.ok(!wx.app.getButtons().some(b=>b.id==='pier_ad_ticket'));
  wx.click('pier_buy_ticket');wx.click('pier_board');
  assert.equal(wx.app.screen,'island_shore');
});

test('晚风港真实画幅按安全区避开街坊、小猫、地标与六镇菜单', () => {
  for (const [w,h] of [[320,568],[390,844]]) for (const inset of [0,44,76,94]) {
    const s = scene(w,h,'clear',8,true,inset);
    s.engine.state.world.stamina = 4;
    s.click('map_town_breezeport');
    s.click('map_go_town');
    s.checkLayout();
    const buttons = s.app.getButtons();
    assert.ok(buttons.some(b=>b.id==='scenic_pet_cat'));
    assert.equal(buttons.filter(b=>b.id.startsWith('field_secret_breezeport_')).length,3);
    for (const id of ['scenic_spot_bp_lighthouse','scenic_spot_bp_stall','scenic_spot_bp_pier']) {
      const { rect:r }=buttons.find(b=>b.id===id)!;
      assert.equal(s.app.findButtonAt(r.x+r.w/2,r.y+r.h/2)?.id,id);
    }
    s.click('scenic_spot_bp_pier');
    s.checkLayout();
  }
});
