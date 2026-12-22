import type {BufferGeometry,Object3D} from "three";

/**
 * Fixed sign faces, rails and mortises belong to three different materials.
 * Keep those draw calls shared, but make all three follow their own house.
 * Keep unused triangles at the end so the complete assembly can still be
 * inspected by the clearance checks and the bounding volume never changes.
 */
export class SignVisibility{
  private readonly owner=new Map<string,Object3D>();
  private readonly tagged=new WeakMap<BufferGeometry,Object3D>();
  private readonly refresh:(()=>void)[]=[];

  register(host:Object3D,...names:string[]){
    for(const name of names){
      if(this.owner.has(name)&&this.owner.get(name)!==host)throw Error("Ambiguous lintel for "+name);
      this.owner.set(name,host);
    }
  }

  bind(name:string,...parts:BufferGeometry[]){
    const host=this.owner.get(name);
    if(!host)throw Error("No supporting beam for "+name);
    for(const p of parts)this.tagged.set(p,host);
  }

  batch(result:BufferGeometry,parts:BufferGeometry[]){
    const index=result.index;
    if(!index)throw Error("Expected an indexed sign batch");
    const spans:{start:number,end:number,host?:Object3D,shown:boolean}[]=[];
    let cursor=0;
    for(const part of parts){
      const host=this.tagged.get(part);
      const n=part.index?.count??part.attributes.position.count;
      const last=spans.at(-1);
      if(last&&last.host===host)last.end+=n;
      else spans.push({start:cursor,end:cursor+n,host,shown:true});
      cursor+=n;
    }
    if(cursor!==index.count)throw Error("Mismatched sign spans");
    const source=index.array.slice();
    const slices=spans.map(s=>source.subarray(s.start,s.end));
    const refresh=()=>{
      let changed=false;
      for(const row of spans){
        if(!row.host)continue;
        let parent:Object3D|null=row.host;
        while(parent?.visible)parent=parent.parent;
        const visible=!parent;
        if(row.shown!==visible){
          row.shown=visible;
          changed=true;
        }
      }
      if(!changed)return;
      let first=0,last=index.count;
      for(let i=0;i<spans.length;i++){
        const slice=slices[i];
        if(spans[i].shown){
          index.array.set(slice,first);
          first+=slice.length;
        }else{
          last-=slice.length;
          index.array.set(slice,last);
        }
      }
      result.setDrawRange(0,first);
      index.needsUpdate=true;
    };
    this.refresh.push(refresh);
    return result;
  }

  update(){for(const refresh of this.refresh)refresh()}
}
