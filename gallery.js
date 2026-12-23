const $=s=>document.querySelector(s), dlg=$('dialog'), key='lara-favorites-v1'
let saved=new Set(),filter=false,current=0,timer,sequence
try{saved=new Set(JSON.parse(localStorage.getItem(key)||'[]'))}catch{}
const full=i=>''+photos[i][0]

const picks=[15,45,65,90,110]
const cover=$('#cover'), choices=$('#choices'), motion=$('#motion')
let featured=0,cycling=!matchMedia('(prefers-reduced-motion: reduce)').matches,interval,originX
for(const [j,i] of picks.entries()){
 const img=new Image();img.alt='';img.src='preview-'+photos[i][0]
 const thumb=document.createElement('button')
 thumb.setAttribute('aria-label','Preview '+(j+1))
 thumb.append(img.cloneNode());thumb.onclick=()=>{cycling=false;selectPreview(j)}
 choices.append(thumb);cover.append(img)
}
function selectPreview(j){
 featured=(j+picks.length)%picks.length
 Array.from(cover.children).forEach((img,k)=>{
  img.classList.toggle('on',k===featured)
  choices.children[k].setAttribute('aria-pressed',k===featured)
 })
 cover.setAttribute('aria-label','Open featured photograph '+(featured+1))
 motion.textContent=cycling?'Ⅱ  Pause':'▷  Play'
 motion.hidden=picks.length<2
 clearInterval(interval)
 if(cycling&&picks.length>1&&!dlg.open&&!document.hidden)interval=setInterval(()=>selectPreview(featured+1),5000)
}
motion.onclick=()=>{cycling=!cycling;selectPreview(featured)}
cover.onclick=()=>{clearInterval(interval);render(false);openPhoto(picks[featured])}
cover.ontouchstart=e=>originX=e.touches[0].clientX
cover.ontouchend=e=>{let dx=originX-e.changedTouches[0].clientX;if(Math.abs(dx)>45){e.preventDefault();cycling=false;selectPreview(featured+Math.sign(dx))}}
document.addEventListener('visibilitychange',()=>selectPreview(featured))
dlg.addEventListener('close',()=>selectPreview(featured))
selectPreview(0)
function mark(el,i){
 const yes=saved.has(i)
 el.textContent=(yes?'♥':'♡')+(el.id==='save'?' Favorite':'')
 el.setAttribute('aria-pressed',yes)
}
function toggle(i){
 saved.has(i)?saved.delete(i):saved.add(i)
 try{localStorage.setItem(key,JSON.stringify([...saved]))}catch{}
 render(filter);mark($('#save'),i)
}
const cards=photos.map(([name,w,h],i)=>{
 const card=document.createElement('article')
 card.innerHTML='<button><img loading="lazy" alt="Open portrait '+(i+1)+'" width="'+w+'" height="'+h+'" src="preview-'+name+'"></button><button class="heart" aria-label="Favorite portrait '+(i+1)+'"></button>'
 card.firstChild.onclick=()=>openPhoto(i)
 card.lastChild.onclick=()=>toggle(i)
 $('main').append(card);return card
})
function render(f){
 filter=f
 $('#all').setAttribute('aria-pressed',!f)
 $('#fav').setAttribute('aria-pressed',f)
 $('#fav').textContent='♡ Favorites '+saved.size
 $('#note').hidden=!f||saved.size>0
 cards.forEach((card,i)=>{card.hidden=f&&!saved.has(i);mark(card.lastChild,i)})
}
$('#all').onclick=()=>render(false)
$('#fav').onclick=()=>render(true)
render(false)
function openPhoto(i){
 sequence=photos.map((_,j)=>j).filter(j=>!filter||saved.has(j))
 dlg.showModal();show(i)
}
function show(i){
 current=i
 $('#large').className='';$('#large').src=$('#single').href=full(i)
 $('#file').textContent=photos[i][0].split('.')[0]
 $('#counter').textContent=(sequence.indexOf(i)+1)+' / '+sequence.length
 mark($('#save'),i)
}
function step(n){show(sequence[(sequence.indexOf(current)+n+sequence.length)%sequence.length])}
$('#save').onclick=()=>toggle(current)
$('#prev').onclick=()=>step(-1)
$('#next').onclick=()=>step(1)
$('#exit').onclick=()=>dlg.close()
$('#zoom').onclick=$('#large').onclick=()=>$('#large').classList.toggle('big')
function stop(){clearInterval(timer);timer=null;$('#play').textContent='Slideshow'}
$('#play').onclick=()=>{if(timer)return stop();timer=setInterval(()=>step(1),4500);$('#play').textContent='Pause'}
dlg.onclose=stop
dlg.onkeydown=e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)}
let start
$('section').ontouchstart=e=>start=e.touches[0].clientX
$('section').ontouchend=e=>{let d=start-e.changedTouches[0].clientX;if(!$('#large').className&&Math.abs(d)>60)step(Math.sign(d))}
const bulk=$('#bulk')
if(location.protocol!=='file:')bulk.onclick=async e=>{
 e.preventDefault();if(bulk.busy)return
 bulk.busy=true
 try{
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),parts=[]
 for(let i=0;i<photos.length;i++){
 bulk.textContent='Preparing '+(i+1)+' / '+photos.length
 const res=await fetch(full(i));if(!res.ok)throw Error()
 parts.push(bytes(headers[i]),await res.blob())
 }
 parts.push(bytes(headers.at(-1)))
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(parts,{type:'application/zip'}));link.download='Lara.zip';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 bulk.textContent='↓ Download all'
 }catch{bulk.textContent='Retry download'}finally{bulk.busy=false}
}
