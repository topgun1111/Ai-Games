import {listUnits,loadBank,type BankOptions,type BankUnit,type UnitInfo} from './bank';

/**
 * Grade and unit selection shared by all games: two native lists, so touch, keyboard and smartboards all work.
 * Units without enough approved content are visible but cannot be chosen. A link can preselect: ?grade=2&unit=1.
 */
export interface UnitPicker {
  /** False when the bank cannot be read or no unit is ready; the game then keeps its own words. */
  readonly ready:boolean;
  /** "Grade 2 · School Life" */
  readonly title:string;
  /** The chosen grade and unit; unit is undefined for "All units". */
  readonly choice:{grade:number;unit?:number};
  /** Loads the chosen unit, or every ready unit of the grade for "All units". */
  load():Promise<BankUnit[]>;
}
export interface UnitPickerOptions extends Pick<BankOptions,'base'|'fetch'|'drafts'> {
  /** What the game needs from a unit. Default: 4 words. */
  need?:{words?:number;sentences?:number};
  onchange?:()=>void;
  /** Query string with the preselected unit. Default: the page address. */
  search?:string;
}
export const isReady=(u:UnitInfo,need:{words?:number;sentences?:number}={words:4})=>u.words>=(need.words??0)&&u.sentences>=(need.sentences??0);
/** Start with the unit in the link if it is ready, else the first ready unit. */
export function firstChoice(units:readonly UnitInfo[],search='',need?:{words?:number;sentences?:number}):UnitInfo|undefined{
  const q=new URLSearchParams(search),ready=units.filter(u=>isReady(u,need));
  const inGrade=ready.filter(u=>u.grade===Number(q.get('grade')));
  return inGrade.find(u=>u.unit===Number(q.get('unit')))??inGrade[0]??ready[0];
}
export async function createUnitPicker(host:HTMLElement,o:UnitPickerOptions={}):Promise<UnitPicker>{
  let units:UnitInfo[]=[];
  try{units=await listUnits(o);}catch{/* No PHP or no connection: the game keeps its own words. */}
  const start=firstChoice(units,o.search??location.search,o.need);
  host.hidden=!start;
  if(!start)return {ready:false,title:'',choice:{grade:0},load:async()=>[]};
  const field=(text:string)=>{const label=document.createElement('label'),select=document.createElement('select');label.append(text+' ',select);host.append(label);return select;};
  host.replaceChildren();
  const grade=field('Grade'),unit=field('Unit');
  const ready=(g:number)=>units.filter(u=>u.grade===g&&isReady(u,o.need));
  for(const g of new Set(units.map(u=>u.grade))){const x=new Option(String(g),String(g));x.disabled=!ready(g).length;grade.add(x);}
  const fill=(chosen?:number)=>{
    const g=Number(grade.value);unit.replaceChildren();
    for(const u of units.filter(u=>u.grade===g)){
      const ok=isReady(u,o.need),x=new Option(`${u.unit}. ${u.name}${ok?'':' (not ready)'}`,String(u.unit));x.disabled=!ok;unit.add(x);
    }
    if(ready(g).length>1)unit.add(new Option('All units','all'));
    unit.value=String(chosen??ready(g)[0].unit);
  };
  grade.value=String(start.grade);fill(start.unit);
  grade.onchange=()=>{fill();o.onchange?.();};
  unit.onchange=()=>o.onchange?.();
  return {
    ready:true,
    get title(){const u=units.find(u=>u.grade===Number(grade.value)&&String(u.unit)===unit.value);return `Grade ${grade.value} · ${u?.name??'All units'}`;},
    get choice(){return {grade:Number(grade.value),unit:unit.value==='all'?undefined:Number(unit.value)};},
    load:()=>loadBank({grade:Number(grade.value),unit:unit.value==='all'?undefined:Number(unit.value),base:o.base,fetch:o.fetch,drafts:o.drafts}),
  };
}
