import {test,expect} from "vitest";
import {allLit,beginLanterns,changeLamp,designs,lanterns,outings,restoreLanterns,ribbons,solution,tickets,touches} from "../../src/rituals/nineLanterns";

test("the nine sides of a tap never wrap across rows",()=>{
  expect(touches).toEqual([11,23,38,89,186,308,200,464,416]);
  const start=restoreLanterns(null);
  for(const i of [9,-2,.42,Infinity])expect(changeLamp(start,i)).toBe(start);
  expect(solution(start.board)).toMatchObject({next:4,left:1,lit:4});
  expect(solution(lanterns(1)).left).toBe(2);
});

test("511 distinct windows, shortest paths from every board, and replay",()=>{
  const boards=new Set<number>();
  const depths=new Map([[allLit,0]]);
  for(const [board,d]of depths)for(const mask of touches){
    if(!depths.has(board^mask))depths.set(board^mask,d+1);
  }
  expect(depths.size).toBe(512);
  let game=restoreLanterns(null);
  for(let round=0;round<designs.length;round++){
    expect(game.round).toBe(round);
    boards.add(game.board);
    for(let i=0;i<9;i++){
      const changed=changeLamp(game,i);
      expect(restoreLanterns(changed)).toEqual(changed);
      expect(solution(changed.board).left).toBe(depths.get(changed.board));
      expect(beginLanterns(changed,true).round).toBe(changed.board===allLit?(round+1)%designs.length:round);
    }
    const optimum=depths.get(game.board);
    for(let step=0;step<9&&game.board!==allLit;step++){
      game=changeLamp(game,solution(game.board).next);
    }
    expect(game.board).toBe(allLit);
    expect(game.turns).toBe(optimum);
    expect(game.solved).toBe(round+1);
    expect(changeLamp(game,0)).toBe(game);
    game=beginLanterns(restoreLanterns(game),true);
  }
  expect(boards.size).toBe(511);
  expect(restoreLanterns(game)).toEqual({...restoreLanterns(null),solved:511});
});

test("invalid or unreachable saves reset only the window",()=>{
  const start=restoreLanterns(null);
  for(const broken of [{round:-1},{round:511},{turns:10000000},{solved:1.9},{solved:4},{board:NaN},{board:562},{board:511,turns:1},{turns:1},{board:start.board^2}]){
    expect(restoreLanterns({...start,...broken})).toEqual(start);
  }
  const touched=changeLamp(start,0);
  expect(restoreLanterns(touched)).toEqual(touched);
  expect(beginLanterns(touched,true)).toEqual(start);
});

test("eight lines of real seals and a separate lantern print",()=>{
  const blank=tickets({},0);
  expect(blank.earned.some(Boolean)).toBe(false);
  expect(tickets({},1).earned.filter(Boolean)).toHaveLength(1);
  const album=Object.fromEntries(outings.map(([id])=>[id,1]));
  expect(Object.keys(album)).toHaveLength(9);
  expect(tickets(album,1).lines).toBe(8);
  expect(tickets(album,0).earned[8]).toBe(false);
  ribbons.slice(0,8).forEach(([cells],i)=>{
    const done=Object.fromEntries(cells.map(idx=>[outings[idx][0],1234]));
    expect(tickets(done,0).lines).toBe(1);
    expect(tickets(done,0).earned[i]).toBe(true);
    delete done[outings[cells[1]!][0]];
    expect(tickets(done,0).lines).toBe(0);
  });
});
