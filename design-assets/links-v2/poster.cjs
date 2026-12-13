// Render a static link card from the same skyline with network access blocked.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const dir=path.resolve(__dirname,'../../links');
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'});
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8').replace('<html lang','<html data-poster lang')
    .replace('</head>',`<style>
      .rows,footer{display:none}
      main{height:630px}
      .page{width:100%;text-align:center;padding:83px 0 0}
      h1{font-size:96px;letter-spacing:-.068em;margin:0}
      header p{font-size:32px;letter-spacing:-.04em;margin-top:12px;color:#c2c4cb}
      .ambient:after{background:radial-gradient(ellipse at 50% 25%,#070708 2%,transparent 68%)}
      #field{mask-image:radial-gradient(circle,#000 0 .91px,#000b 1.24px,transparent 1.87px)}
    </style></head>`).replace('I build apps and share the process on X.','samistudio.nl/links');
  await p.route('**/*',r=>r.request().resourceType()==='document'?r.fulfill({body:html,contentType:'text/html'}):r.abort());
  await p.goto('https://studio.invalid/');await p.waitForSelector('.art.ready');await p.evaluate(()=>document.fonts.ready);
  for(const quality of [93,91,88,84,80]){
   const img=await p.screenshot({type:'jpeg',quality});
   if(img.length<150000){fs.writeFileSync(path.join(dir,'og-image.jpg'),img);console.log('1200x630',quality,img.length);return}
  }
  throw Error('Image too large');
 }finally{await browser.close()}
})();