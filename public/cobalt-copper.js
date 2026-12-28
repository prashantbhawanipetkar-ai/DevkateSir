/* Theme choice and a decorative, cinematic atomic-orbit study. No external dependencies. */
(function () {
  "use strict";
  var root = document.documentElement;
  var button = document.getElementById("theme-toggle");
  var preference = window.matchMedia("(prefers-color-scheme: dark)");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var chosen = null;
  try { chosen = localStorage.getItem("devkatte-theme"); } catch (e) {}
  function theme(value) {
    root.dataset.theme = value;
    var dark = value === "dark";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#111923" : "#F4F3EE";
    if (button) {
      button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      button.setAttribute("aria-pressed", String(dark));
      button.querySelector(".theme-symbol").textContent = dark ? "☀" : "☾";
      button.querySelector(".theme-label").textContent = dark ? "Light" : "Dark";
    }
  }
  theme(chosen === "dark" || chosen === "light" ? chosen : (preference.matches ? "dark" : "light"));
  if (button) button.addEventListener("click", function () {
    chosen = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("devkatte-theme", chosen); } catch (e) {}
    theme(chosen);
  });
  if (preference.addEventListener) preference.addEventListener("change", function (event) {
    if (chosen !== "dark" && chosen !== "light") theme(event.matches ? "dark" : "light");
  });

  // Keep the active navigation tab in step with the visible student section.
  var links = Array.prototype.slice.call(document.querySelectorAll(".nav .links a[href^='#']"));
  var anchors = links.map(function(link){return document.getElementById(link.hash.slice(1));});
  var waiting = false;
  function current() {
    waiting=false;
    var cutoff = Math.max(100,window.innerHeight*.27), active = -1;
    anchors.forEach(function(section,i){
      if(section && section.getBoundingClientRect().top <= cutoff) active = i;
    });
    var latest=document.getElementById("latest");
    if(latest && !latest.hidden && latest.getBoundingClientRect().top <= cutoff && active<1) active=1;
    if(window.innerHeight+window.scrollY >= document.documentElement.scrollHeight-3) active=anchors.length-1;
    links.forEach(function(link,i){
      if(i===active) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    });
  }
  function onMove(){if(!waiting){waiting=true;requestAnimationFrame(current);}}
  window.addEventListener("scroll",onMove,{passive:true});
  window.addEventListener("resize",onMove);
  window.addEventListener("hashchange",onMove);
  window.addEventListener("load",onMove);
  current();

  var canvas = document.getElementById("atom-canvas");
  var pause = document.getElementById("motion-toggle");
  var stage = document.getElementById("atom-stage");
  if (!canvas || !stage || !pause) return;
  var ctx = canvas.getContext("2d");
  if (!ctx) { pause.hidden = true; return; }
  var playing = !reduce.matches, visible = true, raf = 0, last = 0, time = 0;
  var width = 0, height = 0, scale = 1, aimX = 0, aimY = 0, dx = 0, dy = 0;
  function size() {
    width = Math.max(1, canvas.clientWidth); height = Math.max(1, canvas.clientHeight);
    scale = Math.min(window.devicePixelRatio || 1, width < 600 ? 1.5 : 2);
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    draw();
  }
  function draw() {
    if (!width || !height) return;
    ctx.setTransform(scale,0,0,scale,0,0); ctx.clearRect(0,0,width,height);
    var cx = width * .5 + dx, cy = height * .44 + dy;
    var r = Math.min(width * .42, height * .36);
    ctx.save(); ctx.translate(cx,cy);
    // Fine concentric rings and tick marks evoke a laboratory instrument.
    ctx.strokeStyle = "#91A8E8"; ctx.lineWidth = .7;
    for (var k=0;k<3;k++) {
      ctx.globalAlpha = .14-k*.035;
      ctx.beginPath(); ctx.arc(0,0,r*(.98+k*.15),0,Math.PI*2); ctx.stroke();
    }
    for (var tick=0;tick<48;tick++) {
      var a=tick*Math.PI/24, outer=r*1.30, inner=outer-(tick%6===0?7:3);
      ctx.globalAlpha=tick%6===0?.35:.13;
      ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();
    }
    var particles=[];
    for(var j=0;j<4;j++){
      var tilt=j*Math.PI/4+time*.10;
      ctx.save();ctx.rotate(tilt);ctx.globalAlpha=.46;ctx.strokeStyle="#91A8E8";ctx.lineWidth=1;
      ctx.beginPath();ctx.ellipse(0,0,r,r*.35,0,0,Math.PI*2);ctx.stroke();
      var phase=time*(.72+j*.08)+j*1.7;
      var x=Math.cos(phase)*r,y=Math.sin(phase)*r*.35;
      for(var tr=1;tr<=12;tr++){
        var t=phase-tr*.047;ctx.fillStyle=j%2?"#E8C6A5":"#91A8E8";ctx.globalAlpha=(13-tr)*.022;
        ctx.beginPath();ctx.arc(Math.cos(t)*r,Math.sin(t)*r*.35,2.2,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
      particles.push({x:x*Math.cos(tilt)-y*Math.sin(tilt),y:x*Math.sin(tilt)+y*Math.cos(tilt),front:Math.sin(phase)>0,color:j%2?"#E8C6A5":"#91A8E8"});
    }
    function particle(p){
      ctx.globalAlpha=.15;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,10,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=1;ctx.beginPath();ctx.arc(p.x,p.y,4.4,0,Math.PI*2);ctx.fill();
    }
    particles.filter(function(p){return !p.front}).forEach(particle);
    ctx.globalAlpha=1;
    var n=Math.max(9,r*.16), g=ctx.createRadialGradient(-n*.4,-n*.45,0,0,0,n);
    g.addColorStop(0,"#F4F3EE");g.addColorStop(.35,"#E8C6A5");g.addColorStop(1,"#C58B59");
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,n,0,Math.PI*2);ctx.fill();
    particles.filter(function(p){return p.front}).forEach(particle);
    ctx.restore();
  }
  function updateButton() {
    pause.textContent=playing?"Ⅱ  Pause motion":"▶  Play motion";
    pause.setAttribute("aria-label", playing?"Pause chemistry animation":"Play chemistry animation");
  }
  function stop(){if(raf) cancelAnimationFrame(raf);raf=0;last=0;}
  function schedule(){if(playing&&visible&&!document.hidden&&!raf)raf=requestAnimationFrame(frame);}
  function frame(ms){
    raf=0;if(!playing||!visible||document.hidden)return;
    var dt=last?Math.min(40,ms-last):0;last=ms;time+=dt*.0006;
    dx+=(aimX-dx)*.055;dy+=(aimY-dy)*.055;draw();schedule();
  }
  pause.addEventListener("click",function(){playing=!playing;updateButton();if(playing)schedule();else stop();});
  if(reduce.addEventListener)reduce.addEventListener("change",function(e){if(e.matches){playing=false;stop();updateButton();}});
  if(window.matchMedia("(hover: hover) and (pointer: fine)").matches){
    stage.addEventListener("pointermove",function(e){var b=stage.getBoundingClientRect();aimX=((e.clientX-b.left)/b.width-.5)*22;aimY=((e.clientY-b.top)/b.height-.5)*15;});
    stage.addEventListener("pointerleave",function(){aimX=aimY=0;});
  }
  if("ResizeObserver" in window)new ResizeObserver(size).observe(stage);else window.addEventListener("resize",size);
  if("IntersectionObserver" in window)new IntersectionObserver(function(entries){visible=entries[0].isIntersecting;if(visible)schedule();else stop();},{threshold:0.01}).observe(stage);
  document.addEventListener("visibilitychange",function(){if(document.hidden)stop();else schedule();});
  size();updateButton();schedule();
})();
