const fs=require('fs'), path=require('path')
const app=path.resolve('../caption-studio-publish-main')
const {chromium}=require(app+'/node_modules/playwright')
const wait=n=>new Promise(r=>setTimeout(r,n))
async function shoot(){
process.env.LEKHA_DISABLE_BACKEND_AUTOSTART='1'
const {createServer}=await import('../caption-studio-publish-main/node_modules/vite/dist/node/index.js')
const home=process.cwd();process.chdir(app);const s=await createServer({root:app,server:{host:'localhost',port:3280,open:false},logLevel:'error'})
await s.listen()
const b=await chromium.launch({channel:'chrome',args:['--hide-scrollbars','--force-color-profile=srgb']})
try{
const p=await b.newPage({viewport:{width:1813,height:1020},deviceScaleFactor:2})
p.setDefaultTimeout(45000)
p.on('pageerror',e=>console.log(e.message.slice(0,200)))
const data=[['Dream BIGGER.',0,3.25,[0,.47]],['Make something unforgettable.',3.3,6.6,[3.3,3.67,4.17]],['Make every word land.',6.7,10.9,[6.7,7.3,7.9,8.5]]].map(([text,start_time,end_time,ts],i)=>({id:'seed-en-'+i,text,start_time,end_time,position_x:50,position_y:null,wordStyles:{},words:text.split(' ').map((word,j)=>({word,text:word,start:ts[j],end:ts[j+1]||end_time}))}))
await p.route('**/*',async r=>{
 const url=r.request().url()
 if(!url.startsWith('http://localhost:3280'))return r.abort()
 if(url.includes('dev-sample.mov'))return r.fulfill({path:home+'/Assets/DreamAudio.mp4',contentType:'video/mp4'})
 if(!url.includes('/src/pages/Dashboard.jsx'))return r.continue()
 const response=await r.fetch(),txt=await response.text()
 let a=txt.lastIndexOf('setCaptions([',txt.indexOf('seed-hindi-0')),d=txt.indexOf('setIsLoaded(true)',a)
 if(a<0||d<a)throw Error('sample missing')
 return r.fulfill({response,body:txt.slice(0,a).replace('setDuration(12)','setDuration(11)')+'setCaptions('+JSON.stringify(data)+');\n'+txt.slice(d)})
})
await p.goto('http://localhost:3280/Dashboard?devseed=1',{waitUntil:'domcontentloaded'})
await wait(2500);console.log((await p.locator('body').innerText()).slice(0,230));await p.waitForSelector('video',{timeout:15000})
await p.addStyleTag({content:['Inter','Anton'].map(n=>'@font-face{font-family:'+n+';font-weight:'+(n=='Inter'?'100 900':'400')+';src:url(data:font/ttf;base64,'+fs.readFileSync(home+'/Assets/'+n+'.ttf').toString('base64')+')}').join('')})
const shot=async(name,delay=260)=>{await wait(delay);await p.screenshot({path:home+'/Assets/'+name+'.jpg',type:'jpeg',quality:97})}
const pos=async l=>{const {x,y,width:w,height:h}=await l.boundingBox();return [x+w/2,y+h/2]}
const m=p.mouse
await wait(850)
await m.click(625,280)
await p.evaluate(async()=>{const v=document.querySelector('video');v.muted=true;await v.play()})
await wait(1240);await p.evaluate(()=>document.querySelector('video').pause())
await shot('start')
console.log(await p.locator('video').boundingBox(),await p.locator('[data-word-key]').evaluateAll(l=>l.map(el=>[el.innerText,el.getBoundingClientRect().toJSON()])))
p.setDefaultTimeout(3300)
for(const name of ['Reject','Skip guide'])await p.getByText(name,{exact:true}).first().click().catch(()=>{})
await wait(500)
const timeBtn=p.getByText('Timeline',{exact:true}).first()
await timeBtn.click().catch(()=>{})
await shot('timeline',550)
await timeBtn.click().catch(()=>{})
await wait(450)
const sliders=p.locator('[role=slider]');const slide=sliders.nth(2); console.log(await sliders.evaluateAll(l=>l.map(e=>[e.getBoundingClientRect().x,e.getAttribute('aria-valuenow')])));const ypos=sliders.nth(6);if(await ypos.getAttribute('aria-valuenow')==='80'){await ypos.focus();for(let i=0;i<17;i++)await p.keyboard.press('ArrowLeft')}
console.log('slider',await slide.boundingBox(),await slide.getAttribute('aria-valuenow'))
if((await slide.boundingBox()).x>1400){
 await slide.focus();for(let i=0;i<7;i++)await p.keyboard.press('ArrowRight')
}
await m.click(610,250)
await shot('base')
const word=p.locator('[data-word-key]').last()
const [x,y]=await pos(word)
console.log('drag',x,y)
await m.move(x,y);await m.down()
for(let i=1;i<=20;i++){
 await m.move(x+(880-x)*i/20,y+67*i/20)
 await shot('drag'+i,22)
}
await m.up();await shot('moved',420)
console.log('moved',await pos(word))
await m.click(...await pos(word));await shot('panel',450)
const panel=p.locator('[data-word-popup-panel]')
const size=panel.locator('[role=slider]').first()
console.log('panel',await panel.boundingBox(),await size.boundingBox())
const [sx,sy]=await pos(size)
await m.move(sx,sy);await m.down()
for(let i=1;i<=16;i++){
 await m.move(sx+7*i,sy)
 await shot('size'+i,24)
}
await m.up()
const font=panel.getByText('Inter',{exact:true}).first()
console.log('font',await pos(font))
await font.click();await shot('fonts')
const input=p.getByPlaceholder('Search 1000+ fonts...')

const choice=p.getByText('Georgia',{exact:true}).last()
console.log('option',await pos(choice))
await choice.click();await wait(140);await p.keyboard.press('Escape');await shot('applied')
const style=panel.getByText('Style',{exact:true})
console.log('style',await pos(style))
await style.click();await shot('palette')
const sw=panel.locator('[aria-label="Word gradient 1"]')
console.log('gradient',await pos(sw))
await sw.click();await shot('color')
await p.keyboard.press('Escape');await m.click(608,360);await shot('done')
const exp=p.getByRole('button',{name:/^export$/i}).first()
console.log('export',await pos(exp))
await exp.click();await shot('export',550)

}finally{await b.close();await s.close()}
}
shoot().then(()=>process.exit(0)).catch(e=>{console.error(e);process.exit(1)})






