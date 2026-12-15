import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { studioFiles } from '../scripts/build-studio.mjs';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

const html=await read('links/index.html');
const rows=['search','growth','build','collabs','stream','coffee'];

test('studio packages the complete v2 directory and keeps the X Search stylesheet',async()=>{
  for(const name of ['links/index.html','links/og-image.jpg','links/links.css','x-search/index.html']){
    assert.ok(studioFiles.includes(name),name);
    assert.ok((await read(name)).length);
  }
  assert.ok(html.includes('rel="canonical" href="https://samistudio.nl/links/"'));
  assert.ok(html.includes('<meta name="robots" content="noindex">'));
  assert.deepEqual([...html.matchAll(/<article id="([^"]+)"/g)].map(m=>m[1]),rows);
  assert.equal((html.match(/class="fold"/g)||[]).length,6);
  assert.ok(html.includes('href="https://samistudio.nl/x-search/"'));
  assert.ok(html.includes('Find people on X')&&html.includes('16 to 10K on X in two months'));
  assert.ok(html.includes('href="https://x.com/messages/compose?recipient_id=1054696011866759169"'));
  assert.doesNotMatch(html,/href="#"|javascript:/i);
});

test('generated dependencies and artwork match the current source revision',async()=>{
  const {fingerprint}=await import('../design-assets/links-v2/fingerprint.mjs');
  assert.equal(html.match(/name="studio-source" content="([a-f0-9]+)"/)?.[1],fingerprint());
  let css=(await read('design-assets/links-v2/page.css')).trim();
  assert.ok(html.includes('<script>')&&html.includes('/api/growth-signup'));
  assert.doesNotMatch(html,/<script[^>]+src=|@asset\(|@icon\(|@shareImage|rel="stylesheet"/);
  for(const name of ['inter-latin','inter-display']){
    const font=await readFile(new URL('../design-assets/links-v2/'+name+'.woff2',import.meta.url));
    css=css.replace('@asset('+name+'.woff2)','data:font/woff2;base64,'+font.toString('base64'));
  }
  assert.ok(html.includes('<style>'+css+'</style>'));
});

test('focused links keep the list footprint, respect reduced motion and skip the repeated pitch',()=>{
  assert.doesNotMatch(html,/scrollBy\(|scrollTo\(|scrollIntoView\(|Find a thread|I grew from 16/);
  assert.ok(html.includes('Email me the guide when it’s ready.'));
  assert.ok(html.includes('.focused article{grid-area:1/1'));
  assert.ok(html.includes('prefers-reduced-motion:reduce')&&html.includes('transition:none!important'));
});

test('the glyphs and four tip models use distinct light maps',async()=>{
  const {pixelIcons,tipIcons}=await import('../design-assets/links-v2/icons.mjs');
  const {model}=await import('../design-assets/links-v2/sculptures.mjs');
  assert.deepEqual(Object.keys(pixelIcons).sort(),[...rows].sort());
  // X and Kick are rasterized from the real brand paths in the browser suite.
  for(const name of ['growth','build','collabs','coffee']){
    const cells=pixelIcons[name];
    assert.ok(cells.length>35);
    assert.equal(new Set(cells.map(c=>c.slice(0,2).join(','))).size,cells.length);
    assert.ok(cells.every(([x,y,d])=>x>=0&&y>=0&&x<25&&y<25&&d>=0&&d<390));
    assert.ok(new Set(cells.map(c=>c[2]>>5)).size>=5);
  }
  assert.equal(new Set(tipIcons.map(x=>JSON.stringify(x))).size,4);
  for(let i=0;i<4;i++)assert.ok(model('coffee'+i).length>1000);
});

test('lights leave both halves of a phone sculpture together even with two distant banks',async()=>{
  const {sculpt}=await import('../design-assets/links-v2/morph.mjs');
  const width=240,height=84,water=61;
  const city=new Float32Array(width*height),seeds=new Float32Array(city.length);
  let state=17;
  for(let i=0;i<city.length;i++){
    const x=i%width,y=Math.floor(i/width);
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    seeds[i]=state/4294967296;
    if(y>=12&&y<water-3&&(x<50||x>=190))city[i]=1;
  }
  for(const key of ['build','growth','coffee0','collabs']){
    const scene=sculpt(city,width,height,water,2,.56,seeds);
    scene.to(key,0);
    const outline=scene.frame(2).slice();
    scene.to('',2);
    // Measure the fraction of the original light still on each side of the
    // outline. A median split used to leave most of one side and erase the other.
    for(let frame=1;frame<=24;frame++){
      const current=scene.frame(2+frame/60);
      const original=[0,0],remaining=[0,0];
      for(let y=1;y<water;y++)for(let x=85;x<155;x++){
        const i=y*width+x,side=Number(x>=width/2);
        if(outline[i]<.3)continue;
        original[side]+=outline[i];
        remaining[side]+=Math.min(current[i],outline[i]);
      }
      const imbalance=Math.abs(remaining[0]/original[0]-remaining[1]/original[1]);
      assert.ok(imbalance<.22,key+' split at frame '+frame);
    }
    assert.equal(scene.frame(3),city);
  }
});

test('all four tip silhouettes preserve each lit point exactly once across morphs',async()=>{
  const {tipIcons}=await import('../design-assets/links-v2/icons.mjs');
  const {pairings}=await import('../design-assets/links-v2/pairing.mjs');
  const slots=pairings(tipIcons);
  const size=Math.max(...tipIcons.map(icon=>icon.length));
  for(const [i,shape] of tipIcons.entries()){
    const mapping=slots[i]??shape.map((_,n)=>n);
    assert.equal(mapping.length,size);
    assert.deepEqual(mapping.filter(n=>n>=0).sort((a,b)=>a-b),shape.map((_,n)=>n));
    assert(mapping.every(n=>n>=-shape.length));
    assert(shape.every(([x,y,d,t])=>x>=0&&x<25&&y>=0&&y<25&&d>=0&&d<390&&t>0));
  }
});

test('signup, booking, email, stream and Stripe destinations are present exactly once',()=>{
  for(const fragment of ['<form ', 'id="email"','type="email"','aria-describedby="status"','type="submit"','name="newsletter"', 'https://calendly.com/hello-samistudio/30min','mailto:hello@samistudio.nl?subject=Project%20brief','mailto:hello@samistudio.nl?subject=Paid%20partnership', 'https://kick.com/thexsami','type="range"','min="0" max="3"','https://buy.stripe.com/28E3cn8vn6s588S6lX6J202?prefilled_amount=500']){
    assert.equal(html.split('</style>')[1].split('<script>')[0].split(fragment).length,2,fragment);
  }
  assert.ok(html.includes('a Claude subscription')&&html.includes('€100'));
  assert.doesNotMatch(html,/Christmas market tech stream|Download free playbook/);
  assert.ok(!studioFiles.includes('links/build-in-public-playbook.txt'));
});

test('share crawlers get the same versioned links-page image on Open Graph and X', async () => {
  const page = await read('links/index.html');
  const getMeta = field => [...page.matchAll(/<meta\b[^>]*>/gi)]
    .map(match => match[0])
    .find(tag => tag.includes('property="' + field + '"') || tag.includes('name="' + field + '"'))
    ?.match(/\bcontent="([^"]*)"/)?.[1];
  assert.equal(getMeta('og:url'), 'https://samistudio.nl/links/');
  assert.equal(getMeta('og:type'), 'website');
  assert.equal(getMeta('twitter:card'), 'summary_large_image');
  assert.equal(getMeta('og:image:width'), '1200');
  assert.equal(getMeta('og:image:height'), '630');
  assert.equal(getMeta('og:image:type'), 'image/jpeg');
  assert.ok(getMeta('og:image:alt'));
  assert.equal(getMeta('twitter:image:alt'), getMeta('og:image:alt'));
  assert.ok(studioFiles.includes('links/og-image.jpg'));
  const bytes = await readFile(new URL('../links/og-image.jpg', import.meta.url));
  assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff]);
  assert.ok(bytes.length < 150_000, 'share image should be small');
  const { createHash } = await import('node:crypto');
  const version = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
  const image = 'https://samistudio.nl/links/og-image.jpg?v=' + version;
  assert.equal(getMeta('og:image'), image);
  assert.equal(getMeta('og:image:secure_url'), image);
  assert.equal(getMeta('twitter:image'), image);
});
