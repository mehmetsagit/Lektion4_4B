// Run with Node.js to package a portable offline copy.
const fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
const cache={};
function embed(s){
 return s.replace(/assets\/[a-z]+\.(webp|woff2)/g,(path,ext)=>{
   const type=ext==='woff2'?'font/woff2':'image/webp';
   return cache[path]??='data:'+type+';base64,'+fs.readFileSync(path).toString('base64');
 });
}
const licenses=['fredoka','nunito'].map(font=>read('assets/'+font+'-LICENSE.txt')).join('\n');
const html=read('index.html')
 .replace('<script src="music.js"></script>',()=>'<script>'+read('music.js')+'</script>')
 .replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+embed(read('game.css'))+'</style>\n<!--\n'+licenses+'\n-->')
 .replace('<script src="game.js"></script>',()=>'<script>'+embed(read('game.js'))+'</script>');
fs.writeFileSync('Auf dem Markt.html',html);

