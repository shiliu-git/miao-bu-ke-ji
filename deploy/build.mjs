// 只用 Node.js 内置模块。输出可直接在本地打开的单文件 HTML。
import {readFileSync as read,writeFileSync as write,readdirSync as ls} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const out=path.resolve(process.argv[2]||'喵不可及-V2.html');
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const urls=Object.fromEntries(ls('assets').filter(n=>n.endsWith('.webp')).map(n=>[n.slice(0,-5),'data:image/webp;base64,'+read('assets/'+n).toString('base64')]));
let html=read('index.html','utf8')
.replace('<link rel="stylesheet" href="src/theme.css">',()=>'<style>'+read('src/theme.css','utf8')+'</style>')
.replace('<script src="src/atlas.js">',()=>'<script>window.PACK='+JSON.stringify(urls)+'</script><script src="src/atlas.js">')
.replace(/<script src="(src\/[\w.-]+)"><\/script>/g,(_,name)=>'<script>\n'+read(name,'utf8')+'\n</script>');
if(process.argv.includes('--alpha'))html=html.replace('const ALPHA=false;', 'const ALPHA=true;');
write(out,html);
console.log('完成',out,Buffer.byteLength(html));
