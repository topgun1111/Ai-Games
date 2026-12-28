export const IMAGES:string;
export function tags(o:{title:string;text:string;image:string;locale?:string}):string;
export function gameTags(name:string):string;
export function shareTags():{name:string;transformIndexHtml(html:string,ctx:{filename:string}):string};
export const site:{name:string;url:string;email:string};
export function searchTags(name:string,html:string):string;
export const search: {games: Record<string, string>; class: Record<string, string>; topics: {slug: string; name: string; title: string; about: string; games: Record<string, string>}[]};
