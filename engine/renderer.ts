import type { Profile, RendererKind } from './quality';
export interface World { x:number; y:number; time:number; celebration:number; choices:number; selected:number }
export interface Renderer {
  readonly kind:RendererKind;
  resize(width:number,height:number,profile:Profile):void;
  draw(world:Readonly<World>):void;
  dispose():void;
}
