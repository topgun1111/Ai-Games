export interface Question { id: string; prompt:string; choices:string[]; answer:number; kind:'word'|'sentence'|'grammar' }
export interface Curriculum { id:string; title:string; provenance:string; approval:'teacher-approved'|'demo'; questions:Question[] }
function record(x:unknown):x is Record<string,unknown>{return typeof x==='object'&&x!==null&&!Array.isArray(x)}
function label(x:unknown):x is string{return typeof x==='string'&&x.trim().length>0&&x.length<=240}
export function parseCurriculum(raw:unknown,allowDemo=false):Curriculum {
  if(!record(raw)||!label(raw.id)||!label(raw.title)||!label(raw.provenance)||!(raw.approval==='teacher-approved'||(allowDemo&&raw.approval==='demo'))||!Array.isArray(raw.questions)||!raw.questions.length||raw.questions.length>500)throw Error('Invalid or unapproved curriculum pack');
  const ids=new Set<string>();
  const questions=raw.questions.map((q:unknown):Question=>{
    if(!record(q)||!label(q.id)||ids.has(q.id)||!label(q.prompt)||!['word','sentence','grammar'].includes(String(q.kind))||!Array.isArray(q.choices)||q.choices.length<2||q.choices.length>6||!q.choices.every(label)||new Set(q.choices.map(x=>x.trim().toLocaleLowerCase('en'))).size!==q.choices.length||!Number.isInteger(q.answer)||Number(q.answer)<0||Number(q.answer)>=q.choices.length)throw Error('Invalid question');
    ids.add(q.id);return {id:q.id,prompt:q.prompt,choices:[...q.choices],answer:Number(q.answer),kind:q.kind as Question['kind']};
  });
  return {id:raw.id,title:raw.title,provenance:raw.provenance,approval:raw.approval,questions};
}
export class Session {
  private index=0; private points=0; private tries=0; private answered=false;
  readonly content:Curriculum;
  constructor(content:Curriculum){this.content=parseCurriculum(content,content.approval==='demo');}
  get current(){return this.content.questions[this.index]??null;}
  get state(){return {round:Math.min(this.index+1,this.content.questions.length),total:this.content.questions.length,points:this.points,tries:this.tries,answered:this.answered,finished:!this.current};}
  choose(index:number):'correct'|'wrong'|'ignored'{
    const q=this.current;if(!q||this.answered||!Number.isInteger(index)||index<0||index>=q.choices.length)return 'ignored';
    this.tries++;if(index!==q.answer)return 'wrong';this.points+=100;this.answered=true;return 'correct';
  }
  advance(){if(this.answered){this.index++;this.answered=false;}}
  reset(){this.index=this.points=this.tries=0;this.answered=false;}
}
