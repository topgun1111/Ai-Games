declare module '*/bank/voice.js' {
  export type VoiceName='main'|'second';
  export const voiceKey:(text:string)=>string;
  export class SoundEngine {
    constructor(o?:{base?:string;fetch?:typeof fetch;context?:()=>AudioContext;onspeak?:(on:boolean)=>void;output?:(ctx:AudioContext)=>AudioNode});
    muted:boolean; level:{voice:number;effects:number};
    readonly problem:''|'muted'|'files'|'missing'|'locked'|'decode'; readonly detail:string;
    unlock():void; mute(on:boolean):void; stop():void;
    prepare(units?:readonly (string|{grade:number;unit:number;pack?:string})[]):Promise<void>;
    has(text:string,voice?:VoiceName):Promise<boolean>;
    say(text:string,o?:{voice?:VoiceName;device?:boolean}):Promise<'recorded'|'device'|'none'>;
    dialogue(lines:readonly (readonly [string,VoiceName?])[]):Promise<void>;
    praise():Promise<string>; encourage():Promise<string>; cheer():Promise<void>;
    effect(name:'correct'|'wrong'|'click'|'star'|'win'):void;
  }
}
