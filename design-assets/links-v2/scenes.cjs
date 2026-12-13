const {chromium}=require('playwright-core');
const {strict:assert}=require('node:assert');
const html=require('node:fs').readFileSync(process.argv[2]||require('node:path').resolve(__dirname,'../../links/index.html'));
const url='https://studio.invalid/links/';
async function load(p){
 await p.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:html}):r.abort());
 await p.goto(url);
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const [width,height] of [[320,568],[375,667],[390,844],[861,768],[1366,800]]){
      const m=width<861,errors=[];
      const p=await browser.newPage({viewport:{width,height},hasTouch:m,isMobile:m,reducedMotion:'no-preference'});
      p.on('pageerror',e=>errors.push(String(e)));
      await load(p);await p.waitForSelector('.art.ready');
      const wait=ms=>p.waitForTimeout(ms);
      const canvas=()=>p.evaluate(()=>document.querySelector('#field').toDataURL());
      const btn=key=>p.locator('#'+key+' .trigger');
      const hit=async l=>m?l.tap():l.click();
      if(!m){
        await btn('build').hover();await wait(250);assert.equal(await p.locator('.preview').getAttribute('id'),'build');
        await p.mouse.move(2,2);await wait(200);assert.equal(await p.locator('.preview').count(),0);
        await p.keyboard.press('Tab');await wait(200);assert.equal(await p.locator('.preview').getAttribute('id'),'search');
      }
      await hit(btn('coffee'));await wait(1050);
      const slider=p.getByRole('slider');
      const b=await slider.boundingBox();
      for(const i of [3,0,2,1,3]){
        const position={x:(i+.5)*b.width/4,y:22};
        if(m)await slider.tap({position});else await slider.click({position});
        await wait(37);
      }
      await wait(650);
      const [top,bottom,scroll]=await p.evaluate(()=>[document.querySelector('.art').getBoundingClientRect().top,document.querySelector('#checkout').getBoundingClientRect().bottom,scrollY]);
      console.log(width,top,bottom,scroll);
      assert(Math.abs(top)<5&&bottom<=height);
      if(process.env.QA_DIR)await p.screenshot({path:process.env.QA_DIR+'/scene-'+width+'.png'});
      assert.equal(await slider.inputValue(),'3');
      await hit(btn('coffee'));await wait(900);
      await p.emulateMedia({reducedMotion:'reduce'});await wait(200);
      const frozen=await canvas();
      await hit(btn('build'));await wait(740);
      assert((await canvas())===frozen,'Motion under reduce');
      assert.deepEqual(errors,[]);await p.close();
    }
  }finally{await browser.close()}
})()
