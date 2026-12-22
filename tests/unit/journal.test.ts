import 'fake-indexeddb/auto';
import {describe,expect,it} from 'vitest';
import {TempleSanctuaryStore,createPrivateWish,WISH_FLOAT_MS,sanitizeWorldState} from '../../src/state/sanctuaryStore';

describe('Local journal and sound archive',()=>{
  it('keeps old wishes, merges a stale tab and isolates the owner',async()=>{
    const a=new TempleSanctuaryStore('A'), b=new TempleSanctuaryStore('B');
    const {world}=await a.load();
    const t=Date.now()-WISH_FLOAT_MS-3200;
    const wish=createPrivateWish('早春','jade','jade_river_bridge',t);
    a.scheduleSave({...world,echoScore:[1,3,12,15]},[wish]);
    await a.flush();
    const b1=await b.load();
    expect(b1.wishes).toEqual([]);
    b.scheduleSave(b1.world,[createPrivateWish('小满','gold','main_hall_sutra',t+2)]);
    await b.flush();
    const peer=new TempleSanctuaryStore('A'), read=await peer.load();
    expect(read.world.echoScore).toEqual([1,3,12,15]);
    expect(read.wishes.map(w=>w.text)).toEqual(['早春']);
    a.scheduleSave(world,[{...wish, fulfilledAtMs:Date.now(),fulfilledNote:'如约'}]);
    await a.flush();
    peer.scheduleSave(read.world,[wish]); await peer.flush();
    const next=new TempleSanctuaryStore('A');
    expect((await next.load()).wishes[0].fulfilledNote).toBe('如约');
    await next.clearAll();
    const second=new TempleSanctuaryStore('B');
    expect((await second.load()).wishes.map(w=>w.text)).toEqual(['小满']);
    for(const s of [a,b,peer,next,second])s.close();
  });
  it('rejects malformed scores',()=>{
    for(const echoScore of [[1,2,3,4,5],[-1],[27],[1.1],['data']]) {
      expect(sanitizeWorldState({echoScore},Date.now()).echoScore).toEqual([]);
    }
  });
});
