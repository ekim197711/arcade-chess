import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {existsSync} from 'node:fs';
import {chromium} from 'file:///C:/Users/mikem/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs';
const server=await createServer({server:{host:'127.0.0.1',port:0,watch:null}});let browser;
const brave='C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe';
try{await server.listen();browser=await chromium.launch(existsSync(brave)?{executablePath:brave}:{channel:'msedge'});const page=await browser.newPage({reducedMotion:'reduce'});const errors=[],retired=[];page.on('pageerror',error=>errors.push(error.message));page.on('request',request=>{if(/ChessPinball|pinballPhysics|pinballAudio|sounds\/pinball|pinball_leaderboard/.test(request.url()))retired.push(request.url());});await page.addInitScript(()=>{localStorage.setItem('neon-knights-music-v1','off');localStorage.setItem('neon-knights-sound-v1','off');localStorage.setItem('arcade-gambit-storage-notice-v1','acknowledged');localStorage.setItem('arcade-gambit-analytics-consent-v1','denied');});
const url=server.resolvedUrls.local[0];
for(const [width,height]of [[1440,900],[1024,600],[390,844],[320,640]]){
 await page.setViewportSize({width,height});await page.goto(url+'#pinball');await page.reload();await page.locator('.home-launchpad').waitFor();assert.equal(await page.locator('#practice-menu,.arena-practice').count(),0);assert.equal(await page.getByRole('button',{name:'Chess Pinball',exact:true}).count(),0);
 for(const title of ['Standard boss ladder','Freestyle boss ladder','Chess Lessons','Learn openings','Gambit Academy']){const button=page.getByRole('button',{name:title,exact:true});assert(await button.isVisible());assert(await button.isEnabled());}
 assert.equal(await page.locator('.mode-portal').count(),5);assert.equal(await page.locator('.online-quick-times button').count(),4);assert(await page.getByRole('button',{name:'Standard chess',exact:true}).isVisible());assert(await page.getByRole('button',{name:/Freestyle 960/,exact:true}).isVisible());
 const documentWidth=await page.evaluate(()=>document.documentElement.scrollWidth);assert(documentWidth<=width,`no horizontal overflow at ${width}×${height} (document width ${documentWidth})`);assert(await page.evaluate(()=>getComputedStyle(document.querySelector('.screen-fit-content')).transform==='none'),'home stays full-sized');if(height<=600||width<=600)assert(await page.evaluate(()=>document.documentElement.scrollHeight>innerHeight),'home can scroll');assert.equal(await page.locator('.mode-portal').first().evaluate(element=>getComputedStyle(element,'::before').animationName),'none');
 await page.screenshot({path:`.tmp/frontpage-cards-${width}.png`,fullPage:true});
 for(const [title,mode]of [['Standard boss ladder','standard'],['Freestyle boss ladder','freestyle']]){await page.getByRole('button',{name:title,exact:true}).click();await page.locator('.boss-select-page').waitFor();assert.equal(await page.locator('#play-mode').inputValue(),mode);await page.goto(url+'#home');await page.locator('.home-launchpad').waitFor();}
 for(const [title,route]of [['Chess Lessons','lessons'],['Learn openings','openings'],['Gambit Academy','gambits']]){await page.getByRole('button',{name:title,exact:true}).click();await page.locator(`.app-shell[data-screen="${route}"]`).waitFor();await page.goto(url+'#home');await page.locator('.home-launchpad').waitFor();}
 const navigation=page.getByRole('navigation',{name:'Main navigation'});
 assert.deepEqual(await navigation.locator('button, a').allTextContents(),['Play human','Boss ladder','Learn chess','Gambits','Your games']);
 for(const [title,route]of [['Learn chess','lessons'],['Gambits','gambits']]){
  const link=navigation.getByRole('link',{name:title,exact:true});const box=await link.boundingBox();
  assert(box&&box.x>=0&&box.x+box.width<=width&&box.y>=0&&box.y+box.height<=height,`${title} fits ${width}×${height}`);
  await link.click();await page.locator(`.app-shell[data-screen="${route}"]`).waitFor();
  assert.equal(await link.getAttribute('aria-current'),'page');
  await page.getByRole('link',{name:'Arcade Gambit home'}).click();await page.locator('.home-launchpad').waitFor();
 }
 await page.getByRole('button',{name:/Freestyle 960/,exact:true}).click();assert.equal(await page.getByRole('button',{name:/Start .* minute Freestyle game against a human/}).count(),4);
 await page.getByRole('button',{name:'Start 5 minute Freestyle game against a human',exact:true}).click();assert.equal(new URL(page.url()).hash,'#online/new/5/freestyle');console.log('PASS direct play cards, both human variants, retired route and scrolling layout',width,height);
}
assert.deepEqual(retired,[]);assert.deepEqual(errors,[]);console.log('PASS no retired game requests and accessible reduced-motion cards');}finally{await browser?.close();await server.close();}
