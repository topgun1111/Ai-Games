export const tiers = ['legacy', 'low', 'medium', 'high', 'ultra'] as const;
export type Tier = typeof tiers[number];
export interface Profile { maxWidth: number; maxHeight: number; fps: 30 | 60; shadows: boolean; particles: number; detail: number }
export const profiles: Record<Tier, Profile> = {
  legacy: {maxWidth:640,maxHeight:360,fps:30,shadows:false,particles:0,detail:0},
  low: {maxWidth:960,maxHeight:540,fps:30,shadows:false,particles:12,detail:1},
  medium: {maxWidth:1280,maxHeight:720,fps:60,shadows:false,particles:24,detail:2},
  high: {maxWidth:1920,maxHeight:1080,fps:60,shadows:true,particles:48,detail:3},
  ultra: {maxWidth:2560,maxHeight:1440,fps:60,shadows:true,particles:96,detail:4},
};
export function resolution(width: number, height: number, dpr: number, profile: Profile) {
  width = Math.max(1,width); height=Math.max(1,height);
  const scale=Math.min(Math.max(1,dpr),profile.maxWidth/width,profile.maxHeight/height);
  return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}
