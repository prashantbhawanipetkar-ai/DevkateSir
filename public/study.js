/* Device-local study progress. No accounts, analytics, or changes to the lecture database. */
(function(){
"use strict";
var key="devkatte-study-v1", items={}, library=[], openLesson=null, available=true;
try { var parsed=JSON.parse(localStorage.getItem(key)||"{}"); if(parsed && typeof parsed==="object"&&!Array.isArray(parsed)) items=parsed; } catch(e){available=false;}
function id(t,v){return JSON.stringify([String(t.id),String(v.id)]);}
function record(t,v){var r=items[id(t,v)];return r&&typeof r==="object"?r:{};}
function save(){try{localStorage.setItem(key,JSON.stringify(items));}catch(e){available=false;}}
function put(t,v,patch){var k=id(t,v);items[k]=Object.assign({},record(t,v),patch);save();}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
function title(t,v){var raw=String(v.title||"").trim();if(!raw||/^(whatsapp\s*(video|vid)|VID[-_ ]?\d|video[-_ ]?\d|[0-9_ -]+\.(mp4|mov))/i.test(raw)){var n=t.videos.indexOf(v)+1;return t.title+" — "+(v.type==="Experiment"?"Experiment":"Lesson")+" "+String(Math.max(n,1)).padStart(2,"0");}return raw;}
function percent(r){return r.done?100:r.duration>0?Math.max(0,Math.min(99,Math.round((r.time||0)/r.duration*100))):0;}
function all(){var a=[];library.forEach(function(t){(t.videos||[]).forEach(function(v){if(v.src)a.push({t:t,v:v,r:record(t,v)});});});return a;}
function timeLabel(sec){var s=Math.max(0,Math.floor(sec||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
function button(txt,callback,cls){var b=el("button",cls||"study-btn",txt);b.type="button";b.addEventListener("click",callback);return b;}
function lessonRow(x){var b=button("",function(){openLesson(x.t,x.v);},"study-lesson");var c=el("span","study-lesson-main");c.appendChild(el("strong",null,title(x.t,x.v)));c.appendChild(el("small",null,x.t.cls+" · "+(x.r.done?"Completed":x.r.time>0?"Resume at "+timeLabel(x.r.time) :x.r.saved?"Saved lesson":"Start lesson")));b.appendChild(c);b.appendChild(el("span","study-lesson-arrow","→"));return b;}
function renderDesk(){
 var box=document.getElementById("study-dynamic");if(!box)return;
 var data=all(),done=data.filter(function(x){return x.r.done;}).length,saved=data.filter(function(x){return x.r.saved;});
 var recent=data.filter(function(x){return x.r.at&&!x.r.done&&x.r.time>0;}).sort(function(a,b){return b.r.at-a.r.at;})[0];
 box.replaceChildren();
 box.removeAttribute("aria-busy");
 var stats=el("div","study-stats");
 [[done+" / "+data.length,"Lessons completed"],[saved.length,"Saved lessons"]].forEach(function(pair){var b=el("div","study-stat");b.appendChild(el("strong",null,String(pair[0])));b.appendChild(el("span",null,pair[1]));stats.appendChild(b);});
 box.appendChild(stats);
 var track=el("progress","study-progress");track.max=Math.max(1,data.length);track.value=done;track.setAttribute("aria-label","Overall lesson completion");box.appendChild(track);
 var resume=el("div","study-resume");
 if(recent){resume.appendChild(el("span","study-label","Continue watching"));resume.appendChild(lessonRow(recent));}
 else {resume.appendChild(el("span","study-label",data.length&&done===data.length?"Revisit a lesson":"Your next lesson"));if(data.length){var next=data.find(function(x){return !x.r.done;})||data[0];resume.appendChild(lessonRow(next));}else resume.appendChild(el("p","study-sub","Your progress will appear when lecture videos are available."));}
 box.appendChild(resume);
 var list=el("div","study-saved");list.appendChild(el("span","study-label","Bookmarks"));
 if(saved.length)saved.forEach(function(x){list.appendChild(lessonRow(x));});else list.appendChild(el("p","study-sub","Save a lecture using the bookmark button beside its player."));
 box.appendChild(list);
 var msg=document.getElementById("study-storage-note");if(msg)msg.textContent=available?"Progress and bookmarks stay on this device.":"Browser storage is unavailable. Your progress lasts only for this visit.";
}
function updateLabels(){
 Array.prototype.forEach.call(document.querySelectorAll("[data-study-topic]"),function(node){
  var t=library.find(function(x){return String(x.id)===node.dataset.studyTopic;});if(!t)return;
  var playable=t.videos.filter(function(v){return v.src;});var done=playable.filter(function(v){return record(t,v).done;}).length;
  node.textContent=playable.length?done+" of "+playable.length+" completed":t.videos.length+" video"+(t.videos.length===1?"":"s");
 });
 Array.prototype.forEach.call(document.querySelectorAll("[data-study-status]"),function(node){
  var entry=all().find(function(x){return id(x.t,x.v)===node.dataset.studyStatus;});if(!entry)return;
  node.textContent=entry.r.done?"Completed":percent(entry.r)>0?percent(entry.r)+"% watched":"";
  node.hidden=!node.textContent;
 });
}
function refresh(){renderDesk();updateLabels();}
function mount(topics,opener){library=Array.isArray(topics)?topics:[];openLesson=opener;refresh();}
function update(t,v,media,force){
 if(!t||!v||!v.src||!media||!isFinite(media.currentTime)||!isFinite(media.duration)||media.duration<=0)return;
 var r=record(t,v),time=media.currentTime;
 if(!force&&(Math.abs(time-(r.time||0))<5))return;
 if(time<1&&!r.at&&!r.time)return;
 put(t,v,{time:Math.max(0,time),duration:media.duration,at:Date.now()});
 refresh();
}
function bind(t,v,media){if(!v.src)return;
 var loaded=false;
 media.onloadedmetadata=function(){
  if(media.getAttribute("data-id")!==String(v.id))return;loaded=true;
  var r=record(t,v);if(!r.done&&r.time>1&&isFinite(media.duration)&&r.time<media.duration-1){try{media.currentTime=r.time;}catch(e){}}
 };
 media.ontimeupdate=function(){if(loaded)update(t,v,media,false);};
 media.onpause=function(){if(loaded)update(t,v,media,true);};
}
function complete(t,v,media){if(t&&v&&v.src){var r=record(t,v);put(t,v,{done:true,time:media&&isFinite(media.duration)?media.duration:r.time||0,duration:media&&isFinite(media.duration)?media.duration:r.duration||0,at:Date.now()});refresh();}}
function controls(t,v,media){if(!v.src)return null;
 var out=el("div","study-controls");var b=button("",function(){var r=record(t,v);put(t,v,{saved:!r.saved});sync();refresh();});
 var c=button("",function(){var r=record(t,v);if(r.done){put(t,v,{done:false,time:0});}else complete(t,v,media);sync();refresh();});
 function sync(){var r=record(t,v);b.textContent=r.saved?"★ Saved":"☆ Bookmark";b.setAttribute("aria-pressed",String(!!r.saved));c.textContent=r.done?"✓ Completed":"Mark complete";c.setAttribute("aria-pressed",String(!!r.done));}
 sync();out.append(b,c);return out;
}
window.DevkatteStudy={title:title,id:id,record:record,mount:mount,refresh:refresh,update:update,bind:bind,complete:complete,controls:controls};
})();

