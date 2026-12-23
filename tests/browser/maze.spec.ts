import {test,expect} from '@playwright/test';

test.use({viewport:{width:390,height:844},hasTouch:true});
test('Crystal Escape • bank, touch, voice pack, sentence and exit',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  const unit={grade:2,unit:1,name:'School Life'};
  const seed=(await (await page.request.get('/bank/seed/grade-2.json')).json()).units[0];
  await page.route('**/bank/api.php*',route=>route.fulfill({json:{schema:1,units:[
    route.request().url().includes('list=')?{...unit,words:30,sentences:22}:{...seed,...unit}
  ]}}));
  await page.goto('/games/maze/index.html?grade=2&unit=1');
  await page.selectOption('#speed','850');
  const audio=page.waitForResponse(r=>r.url().includes('/voices/g2u1-')&&r.ok());
  await page.tap('#play');
  await audio;
  const canvas=page.locator('canvas');
  for(const [i,[x,z]] of [[-4,-4],[4,-4],[4,4],[-4,4],[0,0]].entries()){
    const box=(await canvas.boundingBox())!;
    const size=Math.min(box.width/13.2,box.height/9.7);
    const k=26/(26-.613*z);
    await canvas.tap({position:{x:box.width/2+x*k*size,y:box.height/2+(.79*z*k-.42)*size}});
    if(!x)break;
    await expect(page.locator('#quiz')).toBeVisible();
    await expect(page.locator('#kind')).toContainText(i%2?'CÜMLE':'KELİME');
    const en=await page.locator('#prompt').innerText();
    const tr=(i%2?seed.sentences:seed.words).find((a:{en:string})=>a.en===en).tr;
    await page.tap('#listen');
    await page.getByRole('button',{name:tr,exact:true}).tap();
    await page.tap('#answers .gold');
  }
  await expect(page.locator('#story')).toContainText('Kaçtın');
  expect(errors).toEqual([]);
});
