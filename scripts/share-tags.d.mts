export const IMAGES:string;
export function tags(o:{title:string;text:string;image:string;locale?:string}):string;
export function gameTags(name:string):string;
export function shareTags():{name:string;transformIndexHtml(html:string,ctx:{filename:string}):string};
