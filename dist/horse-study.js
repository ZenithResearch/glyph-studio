'use strict';
const horse=document.querySelector('#horse'),pause=document.querySelector('#pause'),stand=document.querySelector('#hold'),mode=document.querySelector('#mode');
const soundtrack=document.querySelector('#soundtrack'),audioFile=document.querySelector('#audio-file'),audioToggle=document.querySelector('#audio-toggle'),audioStatus=document.querySelector('#audio-status');
let audioURL=null,soundEnabled=false,audioAttempt=0,audioSelection=0;
const audioRemove=document.querySelector('#audio-remove');
soundtrack.volume=.65;
function wantsAudio(){return soundEnabled&&audioURL&&!horse.hasAttribute('paused')&&horse.hasAttribute('running')&&!document.hidden;}
function syncAudio(){
 audioToggle.textContent=soundEnabled?'Sound on':'Sound off';audioToggle.setAttribute('aria-pressed',String(soundEnabled));
 const attempt=++audioAttempt;
 if(!wantsAudio()){soundtrack.pause();return;}
 soundtrack.playbackRate=Number(horse.getAttribute('speed')||1);
 if(!soundtrack.paused)return;
 soundtrack.play().then(()=>{if(attempt!==audioAttempt&&!wantsAudio())soundtrack.pause();}).catch(()=>{if(attempt!==audioAttempt)return;soundEnabled=false;audioToggle.textContent='Play sound';audioToggle.setAttribute('aria-pressed','false');audioStatus.textContent='Press Play sound to start the soundtrack.';});
}
// Store the selected file itself; blob URLs expire when a page closes.
const audioStorage=new Promise((resolve,reject)=>{
 if(!globalThis.indexedDB){reject(Error('Storage unavailable'));return;}
 const request=indexedDB.open('glyph-horse-soundtrack',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('tracks');
 request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result);};
 request.onerror=()=>reject(request.error);request.onblocked=()=>reject(Error('Storage blocked'));
});
audioStorage.catch(()=>{});
async function readTrack(){const db=await audioStorage;return new Promise((resolve,reject)=>{const request=db.transaction('tracks','readonly').objectStore('tracks').get('selected');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function writeTrack(record){const db=await audioStorage;return new Promise((resolve,reject)=>{const transaction=db.transaction('tracks','readwrite'),store=transaction.objectStore('tracks');if(record)store.put(record,'selected');else store.delete('selected');transaction.oncomplete=()=>resolve();transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error||Error('Save aborted'));});}
function attachTrack(file,name,enabled){
 soundtrack.pause();if(audioURL)URL.revokeObjectURL(audioURL);
 audioURL=URL.createObjectURL(file);soundtrack.src=audioURL;soundEnabled=enabled;audioToggle.disabled=false;audioRemove.disabled=false;audioStatus.textContent=name;soundtrack.load();syncAudio();
}
audioFile.onchange=async()=>{
 const file=audioFile.files[0];if(!file)return;
 if(!/\.mp3$/i.test(file.name)&&file.type!=='audio/mpeg'){audioStatus.textContent='Choose an MP3 audio file.';audioFile.value='';return;}
 const selection=++audioSelection;attachTrack(file,file.name,true);
 try{await writeTrack({file,name:file.name});if(selection===audioSelection)audioStatus.textContent=file.name+' · saved for next visit';}
 catch{if(selection===audioSelection)audioStatus.textContent=file.name+' · available for this visit only';}
};
audioRemove.onclick=async()=>{
 const selection=++audioSelection;++audioAttempt;soundtrack.pause();soundEnabled=false;if(audioURL)URL.revokeObjectURL(audioURL);audioURL=null;soundtrack.removeAttribute('src');soundtrack.load();audioFile.value='';audioToggle.disabled=true;audioRemove.disabled=true;syncAudio();audioStatus.textContent='Choose an MP3 to add sound.';
 try{await writeTrack(null);}catch{if(selection===audioSelection)audioStatus.textContent='Audio removed for this visit; saved audio could not be cleared.';}
};
readTrack().then(record=>{
 if(audioSelection!==0||!record||!(record.file instanceof Blob))return;
 attachTrack(record.file,record.name||'Saved soundtrack',false);audioStatus.textContent=(record.name||'Saved soundtrack')+' · restored';
}).catch(()=>{});
audioToggle.onclick=()=>{soundEnabled=!soundEnabled;syncAudio();};
document.querySelector('#audio-volume').oninput=e=>{soundtrack.volume=Number(e.target.value);};
soundtrack.addEventListener('error',()=>{soundEnabled=false;syncAudio();audioStatus.textContent='This MP3 could not be played. Choose another file.';});
document.addEventListener('visibilitychange',syncAudio);
window.addEventListener('pagehide',()=>{soundtrack.pause();});
window.addEventListener('pageshow',()=>syncAudio());
function sync(){pause.textContent=horse.hasAttribute('paused')?'Play':'Pause';pause.setAttribute('aria-pressed',String(!horse.hasAttribute('paused')));stand.setAttribute('aria-pressed',String(!horse.hasAttribute('running')));stand.textContent=horse.hasAttribute('running')?'Stand':'Gallop';syncAudio();}
for(const b of document.querySelectorAll('[data-view]'))b.addEventListener('click',()=>{horse.portrait=false;horse.setAttribute('behavior','hold');horse.setView(Number(b.dataset.view));for(const x of document.querySelectorAll('[data-view]'))x.setAttribute('aria-pressed',String(x===b));mode.textContent=b.textContent.toUpperCase()+' / '+(horse.hasAttribute('running')?'GALLOP CYCLE':'STANDING');});
pause.onclick=()=>{horse.toggleAttribute('paused');sync();};horse.addEventListener('playchange',sync);
document.querySelector('#approach').onclick=()=>{horse.portrait=false;horse.setAttribute('running','');horse.removeAttribute('paused');horse.resetView();horse.setAttribute('behavior','approach');horse.restart();if(audioURL)soundtrack.currentTime=0;mode.textContent='HEAD-ON / FORWARD GALLOP';for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view==='0'));sync();};
stand.onclick=()=>{horse.setAttribute('behavior','hold');horse.toggleAttribute('running');horse.draw();mode.textContent=horse.hasAttribute('running')?'GALLOP / DRAG TO ORBIT':'STANDING / DRAG TO ORBIT';sync();};
document.querySelector('#speed').oninput=e=>{horse.setAttribute('speed',e.target.value);syncAudio();};
document.querySelector('#save').onclick=()=>{const a=document.createElement('a');a.download='equus-glyph.png';a.href=horse.saveFrame();a.click();};
for(const p of document.querySelectorAll('[data-yaw]'))p.setView(Number(p.dataset.yaw));
document.querySelector('#status').textContent=Number(horse.dataset.glyphs).toLocaleString()+' glyphs · 4 articulated legs · .8 s stride';sync();

document.querySelector('#portrait').onclick=()=>{horse.setAttribute('behavior','hold');horse.setAttribute('running','');horse.removeAttribute('paused');horse.setView(-Math.PI/2);horse.portrait=true;horse.draw();mode.textContent='FIRE PORTRAIT / STREAMING MANE';for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed','false');sync();};

if(location.hash==='#portrait')document.querySelector('#portrait').click();
if(location.hash==='#approach')document.querySelector('#approach').click();
