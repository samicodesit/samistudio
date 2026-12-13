import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';

// The deployment build intentionally has no package installation step.
// Track the actual browser inputs so it can reject stale embedded bundles.
export function fingerprint(){
 const dir=new URL('./',import.meta.url),h=createHash('sha256');
 for(const name of readdirSync(dir).filter(n=>/\.(mjs|woff2|webp|svg|css)$|^page\.html$|^package-lock\.json$/.test(n)).sort()){
   const bytes=readFileSync(new URL(name,dir));
   h.update(name+'\0').update(/\.(woff2|webp)$/.test(name)?bytes:bytes.toString().replace(/\r\n/g,'\n'));
 }
 return h.digest('hex');
}
