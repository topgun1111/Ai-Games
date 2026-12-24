import {test,expect,type Page} from '@playwright/test'
// Cowboy Numbers: açılış, doğru ve yanlış atış, takım, sonuç ve hedeflerin hiçbir şeyin altında kalmaması. PHP gerekmez.
type Api={stage:{targets:{state:string;show:number}[]};open:boolean;at:number;ask:{answer:number;kind:string};score:{points:number[];stars:string[]};shot(k:number):void;fit(k:string,l:number,s:number,how:string):{out:string[]}}
declare const cowboy:Api
const start=async(page:Page,q='')=>{await page.goto('/games/cowboy/?world=1&test=5&quality=low'+q);await expect(page.locator('#menu')).toBeVisible({timeout:60000})}
const ready=(page:Page)=>page.waitForFunction(()=>cowboy.open&&cowboy.stage.targets.every(t=>t.state!=='up'||t.show>.9),undefined,{timeout:40000})
test('Cowboy • right and wrong shots, stars and score',async({page})=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)))
 await start(page);await expect(page.getByText('1–100')).toBeVisible();await page.locator('#start').click();await ready(page)
 await page.evaluate(()=>cowboy.shot((cowboy.ask.answer+1)%3));await ready(page)
 expect(await page.evaluate(()=>[cowboy.at,cowboy.score.points[0]])).toEqual([0,0])
 await page.evaluate(()=>cowboy.shot(cowboy.ask.answer));await page.waitForFunction(()=>cowboy.at===1&&cowboy.open,undefined,{timeout:40000})
 expect(await page.evaluate(()=>[cowboy.score.points[0],cowboy.score.stars])).toEqual([50,['silver']]);await expect(page.locator('#stars .silver')).toHaveCount(1)
 await page.locator('#leave').click();await expect(page.locator('#menu')).toBeVisible();expect(errors).toEqual([])
})
test('Cowboy • nothing covers a target on any screen',async({page})=>{
 test.setTimeout(240000);await page.setViewportSize({width:390,height:844});await start(page);await page.locator('#start').click();await ready(page)
 for(const [width,height] of [[390,844],[366,760],[360,640],[768,1024],[1366,768],[844,390]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(500)
  const bad=await page.evaluate(()=>{const out:string[]=[],tall=innerHeight>innerWidth;for(const how of tall?['php','hph']:['php','hph','hhh','ppp','pph','hpp'])for(const k of 'hear read write after before between plus minus big small count missing even odd'.split(' '))for(const l of [1,3])out.push(...cowboy.fit(k,l,l*7,how).out.map(x=>how+' '+x));return out})
  expect(bad,`${width}x${height}`).toEqual([])
 }
})
