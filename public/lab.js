/* Chemistry Lab: original interactive illustrations and practice. */
(function(){
"use strict";
var $=function(id){return document.getElementById(id);};
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function btn(txt,fn,cls){var b=el("button",cls,txt);b.type="button";b.addEventListener("click",fn);return b;}
var preference=matchMedia("(prefers-color-scheme: dark)"),chosen=null;try{chosen=localStorage.getItem("devkatte-theme");}catch(e){}
function theme(t){document.documentElement.dataset.theme=t;var d=t==="dark";$("lab-theme").textContent=d?"☀ Light":"☾ Dark";$("lab-theme").setAttribute("aria-label",d?"Switch to light mode":"Switch to dark mode");document.querySelector("meta[name=theme-color]").content=d?"#111923":"#F4F3EE";}
theme(chosen==="light"||chosen==="dark"?chosen:preference.matches?"dark":"light");
$("lab-theme").onclick=function(){chosen=document.documentElement.dataset.theme==="dark"?"light":"dark";try{localStorage.setItem("devkatte-theme",chosen);}catch(e){}theme(chosen);};
if(preference.addEventListener)preference.addEventListener("change",function(e){if(chosen!=="light"&&chosen!=="dark")theme(e.matches?"dark":"light");});
var tabs=Array.from(document.querySelectorAll("[data-tab]")),pages=["elements","molecules","simulations","practice","revision"];
function activate(name,fromUser){if(pages.indexOf(name)<0)name="elements";pages.forEach(function(v){$(v).hidden=v!==name;});tabs.forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.tab===name));});if(fromUser){history.replaceState(null,"","#"+name);}if(name==="molecules")requestAnimationFrame(sizeMolecule);}
tabs.forEach(function(b){b.onclick=function(){activate(b.dataset.tab,true);};});window.addEventListener("hashchange",function(){activate(location.hash.slice(1),false);});

/* Periodic table: names and symbols in atomic-number order, IUPAC numbering. */
var raw="H Hydrogen|He Helium|Li Lithium|Be Beryllium|B Boron|C Carbon|N Nitrogen|O Oxygen|F Fluorine|Ne Neon|Na Sodium|Mg Magnesium|Al Aluminium|Si Silicon|P Phosphorus|S Sulfur|Cl Chlorine|Ar Argon|K Potassium|Ca Calcium|Sc Scandium|Ti Titanium|V Vanadium|Cr Chromium|Mn Manganese|Fe Iron|Co Cobalt|Ni Nickel|Cu Copper|Zn Zinc|Ga Gallium|Ge Germanium|As Arsenic|Se Selenium|Br Bromine|Kr Krypton|Rb Rubidium|Sr Strontium|Y Yttrium|Zr Zirconium|Nb Niobium|Mo Molybdenum|Tc Technetium|Ru Ruthenium|Rh Rhodium|Pd Palladium|Ag Silver|Cd Cadmium|In Indium|Sn Tin|Sb Antimony|Te Tellurium|I Iodine|Xe Xenon|Cs Caesium|Ba Barium|La Lanthanum|Ce Cerium|Pr Praseodymium|Nd Neodymium|Pm Promethium|Sm Samarium|Eu Europium|Gd Gadolinium|Tb Terbium|Dy Dysprosium|Ho Holmium|Er Erbium|Tm Thulium|Yb Ytterbium|Lu Lutetium|Hf Hafnium|Ta Tantalum|W Tungsten|Re Rhenium|Os Osmium|Ir Iridium|Pt Platinum|Au Gold|Hg Mercury|Tl Thallium|Pb Lead|Bi Bismuth|Po Polonium|At Astatine|Rn Radon|Fr Francium|Ra Radium|Ac Actinium|Th Thorium|Pa Protactinium|U Uranium|Np Neptunium|Pu Plutonium|Am Americium|Cm Curium|Bk Berkelium|Cf Californium|Es Einsteinium|Fm Fermium|Md Mendelevium|No Nobelium|Lr Lawrencium|Rf Rutherfordium|Db Dubnium|Sg Seaborgium|Bh Bohrium|Hs Hassium|Mt Meitnerium|Ds Darmstadtium|Rg Roentgenium|Cn Copernicium|Nh Nihonium|Fl Flerovium|Mc Moscovium|Lv Livermorium|Ts Tennessine|Og Oganesson";
var elements=raw.split("|").map(function(line,i){var p=line.split(" ");return {n:i+1,s:p[0],name:p.slice(1).join(" ")};});
var positions=[
 [1,1,1],[2,1,18]
];
function row(start,end,p,group){for(var n=start;n<=end;n++)positions.push([n,p,group+n-start]);}
row(3,4,2,1);row(5,10,2,13);row(11,12,3,1);row(13,18,3,13);row(19,36,4,1);row(37,54,5,1);
row(55,56,6,1);row(72,86,6,4);row(87,88,7,1);row(104,118,7,4);
for(var n=57;n<=71;n++)positions.push([n,8,3+n-57]);
for(var n=89;n<=103;n++)positions.push([n,9,3+n-89]);
var families={alkali:"Alkali metals",alkaline:"Alkaline earth metals",dblock:"d-block",pmetal:"Other metals",metalloid:"Metalloids",nonmetal:"Other nonmetals",halogen:"Group 17",noble:"Group 18",lanth:"Lanthanoids",act:"Actinoids",heavy:"Superheavy p-block"};
var info={
1:"Hydrogen is the lightest element. H₂ is found in molecular hydrogen; hydrogen is also a component of water and organic compounds.",
2:"Helium is a noble gas with very low chemical reactivity. Liquid helium is used for cryogenic cooling.",
3:"Lithium compounds are important in rechargeable batteries.",
4:"Beryllium is a light, stiff metal used in specialized materials; its dust is hazardous.",
5:"Boron occurs in borates and is important in borosilicate glass.",
6:"Carbon forms four covalent bonds in many compounds. Diamond and graphite are allotropes of carbon.",
7:"Nitrogen makes up most of Earth's atmosphere as N₂ and is a component of amino acids.",
8:"Oxygen supports respiration and combustion; oxygen atoms are found in water and many oxides.",
9:"Fluorine is highly reactive. Fluoride compounds have uses distinct from elemental fluorine.",
10:"Neon is a noble gas used in illuminated signs.",
11:"Sodium readily forms Na⁺ ions, including in sodium chloride (common salt).",
12:"Magnesium is a light metal; magnesium ions are present in chlorophyll.",
13:"Aluminium is widely used in light structural materials and packaging; its oxide layer can protect the surface.",
14:"Silicon is important in semiconductors and occurs naturally in silicate minerals.",
15:"Phosphorus is found in phosphate groups, including those in DNA and ATP.",
16:"Sulfur occurs in elemental forms, sulfides and sulfates. It is a component of some amino acids.",
17:"Chlorine forms chloride ions in salts; chlorine-containing compounds have uses in water treatment.",
18:"Argon is a noble gas used to provide an inert atmosphere in welding.",
19:"Potassium commonly forms K⁺ ions and is essential in biological systems.",
20:"Calcium occurs in calcium carbonate and calcium phosphate; calcium compounds are important in bones and minerals.",
26:"Iron is used in steel and is found in haemoglobin in the body.",
27:"Cobalt compounds occur in pigments and battery materials; cobalt is part of vitamin B₁₂.",
28:"Nickel is used in alloys and some battery technologies.",
29:"Copper is a good electrical conductor and is used in electrical wiring.",
30:"Zinc is used in galvanising steel and in various alloys.",
35:"Bromine belongs to group 17 and is a liquid at ordinary room temperature.",
47:"Silver is a highly conductive metal used in electronics and jewellery.",
53:"Iodine is needed in small amounts for thyroid hormone production; iodine compounds also have analytical uses.",
74:"Tungsten has a high melting point and is used in specialized tools and materials.",
79:"Gold is resistant to corrosion and used in electronics and jewellery.",
80:"Mercury is liquid at ordinary room temperature and toxic; it should not be handled in a classroom.",
82:"Lead is dense and toxic; exposure to lead should be avoided.",
92:"Uranium is a radioactive actinoid found in some naturally occurring minerals."
};
var metals=[13,31,49,50,81,82,83,84],metalloids=[5,14,32,33,51,52],nonmetals=[1,6,7,8,15,16,34];
positions.forEach(function(p){var e=elements[p[0]-1];e.row=p[1];e.col=p[2];e.period=e.row>7?e.row-2:e.row;e.group=e.row>7?null:e.col;
 e.family=e.row===8?"lanth":e.row===9?"act":e.n===1?"nonmetal":e.group===18?"noble":e.group===17?"halogen":e.group===1?"alkali":e.group===2?"alkaline":e.group>=3&&e.group<=12?"dblock":e.n>=113?"heavy":metalloids.indexOf(e.n)>=0?"metalloid":nonmetals.indexOf(e.n)>=0?"nonmetal":"pmetal";
});
var groupNote={alkali:"Group 1 metals typically form +1 ions.",alkaline:"Group 2 metals typically form +2 ions.",dblock:"Located in the d-block. Many members exhibit multiple oxidation states.",pmetal:"A metal in the p-block region of the table.",metalloid:"Often described as having properties intermediate between metals and nonmetals.",nonmetal:"Nonmetals have diverse properties and often form covalent compounds.",halogen:"The group 17 family includes the halogens; individual properties vary.",noble:"Group 18 includes the noble gases. Properties of the heaviest member are not well established.",lanth:"Part of the lanthanoid series shown below period 6.",act:"Part of the actinoid series shown below period 7; the members are radioactive.",heavy:"A very heavy p-block element; many chemical properties remain uncertain."};
var selected=6,table=$("period-table"),cells=[];
Object.keys(families).forEach(function(k){var o=el("option",null,families[k]);o.value=k;$("element-filter").appendChild(o);var legend=el("span","legend-item family-"+k);legend.append(el("i"),el("span",null,families[k]));$("element-legend").appendChild(legend);});
for(var g=1;g<=18;g++){var heading=el("span","group-marker",g);heading.style.gridRow="1";heading.style.gridColumn=String(g);table.appendChild(heading);}
[[6,"57–71"],[7,"89–103"]].forEach(function(x){var marker=el("div","series-marker",x[1]);marker.style.gridRow=x[0]+1;marker.style.gridColumn=3;table.appendChild(marker);});
elements.forEach(function(e){var b=btn("",function(){selectElement(e.n,true);},"element-cell family-"+e.family);b.style.gridRow=e.row+1;b.style.gridColumn=e.col;b.setAttribute("aria-label",e.name+", atomic number "+e.n);b.setAttribute("aria-pressed","false");b.append(el("small",null,e.n),el("strong",null,e.s),el("span","element-name",e.name));table.appendChild(b);cells.push(b);});
function dlAdd(dl,label,value){var d=el("div");d.append(el("dt",null,label),el("dd",null,String(value)));dl.appendChild(d);}
function selectElement(n,scroll){selected=n;var e=elements[n-1],box=$("element-detail");if(!e)return;cells.forEach(function(b,i){b.setAttribute("aria-pressed",String(i===n-1));});box.replaceChildren();
 var tile=el("div","detail-symbol family-"+e.family);tile.append(el("span",null,e.n),el("strong",null,e.s),el("span",null,e.name));box.append(tile,el("h3",null,e.name),el("div","detail-family",families[e.family]));
 var data=el("dl");dlAdd(data,"Atomic number",e.n);dlAdd(data,"Symbol",e.s);dlAdd(data,"Period",e.period);dlAdd(data,"Group",e.group||"f-block series");box.append(data);
 box.append(el("p","detail-description",info[e.n]||groupNote[e.family]));var ref=el("a","hint","Explore the IUPAC reference ↗");ref.href="https://iupac.org/what-we-do/periodic-table-of-elements/";ref.target="_blank";ref.rel="noopener";box.appendChild(ref);
 if(scroll&&innerWidth<=1150)box.scrollIntoView({block:"nearest",behavior:"instant"});
}
function filter(){var q=$("element-search").value.trim().toLowerCase(),f=$("element-filter").value,found=[];elements.forEach(function(e,i){var match=(!q||e.name.toLowerCase().includes(q)||e.s.toLowerCase()===q||String(e.n)===q)&&(f==="all"||f===e.family);cells[i].classList.toggle("filtered-out",!match);cells[i].disabled=!match;if(match)found.push(e.n);});
 $("element-count").textContent=found.length?found.length+" of 118 elements":"No matching elements — try another name, symbol or family.";
 if(found.length&&found.indexOf(selected)<0)selectElement(found[0],false);
}
function tableMode(list){table.classList.toggle("list-view",list);$("table-grid").setAttribute("aria-pressed",String(!list));$("table-list").setAttribute("aria-pressed",String(list));}
$("table-grid").onclick=function(){tableMode(false);};$("table-list").onclick=function(){tableMode(true);};$("element-search").oninput=filter;$("element-filter").onchange=filter;
selectElement(6,false);filter();if(innerWidth<600)tableMode(true);

/* Rotatable molecular structures. Real 3D coordinates, illustrative radii and bonds. */
var rad=Math.PI/180,sin=Math.sin,cos=Math.cos;
function A(s,x,y,z){return {s:s,x:x,y:y,z:z};}
function ring(n,r,z,s,offset){var a=[];for(var i=0;i<n;i++){var theta=2*Math.PI*i/n+(offset||0);a.push(A(s,r*cos(theta),r*sin(theta),z));}return a;}
var models=[
 {name:"Water",formula:"H₂O",shape:"Bent",angle:"≈ 104.5°",polarity:"Polar",note:"Two O–H bonds and two lone electron pairs around oxygen give water a bent molecular shape.",atoms:[A("O",0,0,0),A("H",sin(52.25*rad),-cos(52.25*rad),0),A("H",-sin(52.25*rad),-cos(52.25*rad),0)],bonds:[[0,1,1],[0,2,1]]},
 {name:"Carbon dioxide",formula:"CO₂",shape:"Linear",angle:"180°",polarity:"Nonpolar",note:"The two polar C=O bonds point in opposite directions, so their molecular dipoles cancel.",atoms:[A("C",0,0,0),A("O",-1.2,0,0),A("O",1.2,0,0)],bonds:[[0,1,2],[0,2,2]]},
 {name:"Methane",formula:"CH₄",shape:"Tetrahedral",angle:"≈ 109.5°",polarity:"Nonpolar",note:"Four bonding regions around carbon point towards the corners of a tetrahedron.",atoms:[A("C",0,0,0),A("H",.65,.65,.65),A("H",-.65,-.65,.65),A("H",-.65,.65,-.65),A("H",.65,-.65,-.65)],bonds:[[0,1,1],[0,2,1],[0,3,1],[0,4,1]]},
 {name:"Ammonia",formula:"NH₃",shape:"Trigonal pyramidal",angle:"≈ 107°",polarity:"Polar",note:"Three N–H bonds and a lone pair around nitrogen produce a trigonal pyramidal shape.",atoms:[A("N",0,0,0)].concat(ring(3,.93,-.38,"H",Math.PI/2)),bonds:[[0,1,1],[0,2,1],[0,3,1]]},
 {name:"Boron trifluoride",formula:"BF₃",shape:"Trigonal planar",angle:"120°",polarity:"Nonpolar",note:"Three bonding regions around boron lie in one plane, separated by approximately 120°.",atoms:[A("B",0,0,0)].concat(ring(3,1.05,0,"F",Math.PI/2)),bonds:[[0,1,1],[0,2,1],[0,3,1]]},
 {name:"Ethene",formula:"C₂H₄",shape:"Trigonal planar at carbon",angle:"≈ 120°",polarity:"Nonpolar",note:"Each carbon has three electron domains. The C=C double bond restricts rotation, keeping the molecule approximately planar.",atoms:[A("C",-.65,0,0),A("C",.65,0,0),A("H",-1.15,.86,0),A("H",-1.15,-.86,0),A("H",1.15,.86,0),A("H",1.15,-.86,0)],bonds:[[0,1,2],[0,2,1],[0,3,1],[1,4,1],[1,5,1]]},
 {name:"Benzene",formula:"C₆H₆",shape:"Planar hexagonal ring",angle:"≈ 120°",polarity:"Nonpolar",note:"Aromatic benzene has delocalised π electrons. Alternating bonds in this illustration are one resonance representation, not fixed localized double bonds.",atoms:ring(6,1,0,"C").concat(ring(6,1.73,0,"H")),bonds:(function(){var b=[];for(var i=0;i<6;i++){b.push([i,(i+1)%6,i%2===0?2:1],[i,6+i,1]);}return b;})()}
];
var colors={H:"#F4F3EE",C:"#687987",O:"#E2675B",N:"#91A8E8",B:"#E5A765",F:"#7CC4AA"};
var radii={H:.14,C:.21,O:.22,N:.22,B:.21,F:.20};
var canvas=$("molecule-canvas"),ctx=canvas.getContext("2d"),model=models[0],rx=.25,ry=-.35,w=0,h=0,s=1,drag=null;
models.forEach(function(m,i){var o=el("option",null,m.name+" ("+m.formula+")");o.value=i;$("molecule-select").appendChild(o);});
function setMolecule(i){model=models[i]||models[0];rx=.25;ry=-.35;var box=$("molecule-info");box.replaceChildren(el("h3",null,model.name),el("div","molecule-formula",model.formula));var dl=el("dl");dlAdd(dl,"Geometry",model.shape);dlAdd(dl,"Bond angle",model.angle);dlAdd(dl,"Molecular polarity",model.polarity);box.append(dl,el("p",null,model.note));var key=el("div","atom-key");Array.from(new Set(model.atoms.map(function(a){return a.s;}))).forEach(function(s){var span=el("span");var dot=el("i");dot.style.background=colors[s];span.append(dot,el("span",null,s));key.appendChild(span);});box.appendChild(key);canvas.setAttribute("aria-label","Ball-and-stick model of "+model.name+", "+model.shape);drawMolecule();}
function sizeMolecule(){if(!ctx||!canvas.clientWidth||!canvas.clientHeight)return;w=canvas.clientWidth;h=canvas.clientHeight;s=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*s);canvas.height=Math.round(h*s);drawMolecule();}
function project(a,scale){var x=a.x*cos(ry)+a.z*sin(ry),z=-a.x*sin(ry)+a.z*cos(ry),y=a.y*cos(rx)-z*sin(rx),zz=a.y*sin(rx)+z*cos(rx);return{x:w/2+x*scale,y:h/2-y*scale,z:zz,s:a.s,r:radii[a.s]*scale};}
function drawMolecule(){if(!ctx||!w||!h)return;ctx.setTransform(s,0,0,s,0,0);ctx.clearRect(0,0,w,h);
 var scale=Math.min(w,h)*.20/(model.name==="Benzene"?1.2:model.name==="Ethene"?1.03:1);
 ctx.strokeStyle="#253753";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(20,h/2);ctx.lineTo(w-20,h/2);ctx.moveTo(w/2,20);ctx.lineTo(w/2,h-20);ctx.stroke();
 var pts=model.atoms.map(function(a){return project(a,scale);});
 var parts=model.bonds.map(function(b){return{bond:b,z:(pts[b[0]].z+pts[b[1]].z)/2};}).concat(pts.map(function(p){return{atom:p,z:p.z};})).sort(function(a,b){return a.z-b.z;});
 parts.forEach(function(item){if(item.bond){var b=item.bond,p=pts[b[0]],q=pts[b[1]],dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1,px=-dy/len,py=dx/len,sep=Math.max(3,scale*.035);ctx.lineCap="round";ctx.strokeStyle="#B6C2D2";ctx.lineWidth=Math.max(3,scale*.055);for(var k=0;k<b[2];k++){var off=(k-(b[2]-1)/2)*sep*2;ctx.beginPath();ctx.moveTo(p.x+px*off,p.y+py*off);ctx.lineTo(q.x+px*off,q.y+py*off);ctx.stroke();}}else{var a=item.atom,r=a.r,g=ctx.createRadialGradient(a.x-r*.4,a.y-r*.45,Math.max(1,r*.04),a.x,a.y,r);g.addColorStop(0,"#FFFFFF");g.addColorStop(.28,colors[a.s]);g.addColorStop(1,a.s==="H"?"#A4ADBD":colors[a.s]);ctx.fillStyle=g;ctx.beginPath();ctx.arc(a.x,a.y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#111923";ctx.lineWidth=1;ctx.stroke();ctx.fillStyle=a.s==="C"?"#FFFFFF":"#111923";ctx.font="600 "+Math.max(10,r*.75)+"px Inter, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(a.s,a.x,a.y);}});
}
$("molecule-select").onchange=function(){setMolecule(Number(this.value));};
function rotate(dx,dy){ry+=dx;rx+=dy;drawMolecule();}
$("mol-left").onclick=function(){rotate(-.25,0);};$("mol-right").onclick=function(){rotate(.25,0);};$("mol-up").onclick=function(){rotate(0,-.25);};$("mol-down").onclick=function(){rotate(0,.25);};$("mol-reset").onclick=function(){rx=.25;ry=-.35;drawMolecule();};
canvas.addEventListener("pointerdown",function(e){drag={x:e.clientX,y:e.clientY,id:e.pointerId};try{canvas.setPointerCapture(e.pointerId);}catch(err){}});
canvas.addEventListener("pointermove",function(e){if(!drag||drag.id!==e.pointerId)return;rotate((e.clientX-drag.x)*.012,(e.clientY-drag.y)*.012);drag.x=e.clientX;drag.y=e.clientY;});
["pointerup","pointercancel","lostpointercapture"].forEach(function(ev){canvas.addEventListener(ev,function(){drag=null;});});
if("ResizeObserver" in window)new ResizeObserver(sizeMolecule).observe(canvas);else window.addEventListener("resize",sizeMolecule);setMolecule(0);

/* Virtual simulations. */
var phColors=["#B42632","#D63837","#E45D30","#EB8734","#E0B533","#C9CD47","#8FB750","#5FA44F","#3E988A","#3C91AD","#466AB4","#6256A6","#7944A0","#743A90","#5D287B"];
function ph(){var p=Number($("ph-range").value),i=Math.round(p),type=p<7?"Acidic":p>7?"Basic":"Neutral";$("ph-number").textContent=p.toFixed(1);$("ph-type").textContent=type;$("ph-liquid").style.background=phColors[i];$("ph-fact").textContent="At 25°C this solution is "+type.toLowerCase()+". Approximate [H₃O⁺] for an ideal dilute solution: "+Math.pow(10,-p).toExponential(2)+" mol/L.";}
$("ph-range").oninput=ph;ph();
var inputs=["bal-a","bal-b","bal-c"].map($);
function balancedData(){var v=inputs.map(function(x){return Number(x.value);});if(v.some(function(n){return !Number.isInteger(n)||n<1||n>12;}))return null;return {a:v[0],b:v[1],c:v[2],H:[2*v[0],2*v[2]],O:[2*v[1],v[2]]};}
function counts(){var box=$("balance-counts"),d=balancedData();box.replaceChildren();if(!d){box.append(el("p","hint","Enter a whole number from 1 to 12 for each coefficient."));return;}
 [["Element","Reactants","Products"],["Hydrogen",d.H[0],d.H[1]],["Oxygen",d.O[0],d.O[1]]].forEach(function(row){var r=el("div","balance-row");row.forEach(function(v){r.appendChild(el("span",null,String(v)));});box.appendChild(r);});}
function balanceFeedback(t,style){$("balance-feedback").textContent=t;$("balance-feedback").className="feedback"+(style?" "+style:"");}
inputs.forEach(function(i){i.oninput=function(){counts();balanceFeedback("Check after adjusting the coefficients.");};});
$("balance-check").onclick=function(){var d=balancedData();if(!d){balanceFeedback("Use whole-number coefficients between 1 and 12.","bad");return;}if(d.H[0]===d.H[1]&&d.O[0]===d.O[1])balanceFeedback(d.a===2&&d.b===1&&d.c===2?"Correct — 2 H₂ + O₂ → 2 H₂O. Both elements are conserved.":"Balanced! Now reduce to the smallest whole-number ratio (2 : 1 : 2).","good");else balanceFeedback("Not balanced yet. Compare hydrogen and oxygen atom totals on both sides.","bad");};
$("balance-reset").onclick=function(){inputs.forEach(function(i){i.value=1;});counts();balanceFeedback("Make each element's atom count equal on both sides.");};counts();

/* Original practice questions with feedback. */
var questions=[
 ["atomic","What determines an element's atomic number?",["Number of neutrons","Number of protons","Total protons and neutrons","Number of electron shells"],1,"Atomic number Z is the number of protons in the nucleus."],
 ["atomic","An atom of chlorine-35 has atomic number 17. How many neutrons does it contain?",["17","18","35","52"],1,"Neutrons = mass number − atomic number = 35 − 17 = 18."],
 ["atomic","Which pair represents isotopes of the same element?",["Same protons, different neutrons","Different protons, same neutrons","Same mass, different protons","Different atomic numbers"],0,"Isotopes have the same atomic number but different neutron counts."],
 ["bonding","What is the molecular shape of CH₄?",["Linear","Bent","Tetrahedral","Trigonal pyramidal"],2,"Four bonding regions around carbon give methane a tetrahedral shape."],
 ["bonding","Why is CO₂ nonpolar even though C=O bonds are polar?",["It has no electrons","The molecule is linear and dipoles cancel","Carbon is an alkali metal","The bonds are ionic"],1,"The equal and opposite bond dipoles cancel in the linear molecule."],
 ["bonding","Which species has a trigonal pyramidal molecular shape?",["CH₄","CO₂","NH₃","BF₃"],2,"NH₃ has three bonding pairs and a lone pair around nitrogen."],
 ["bonding","How many bonding pairs are shared in one double covalent bond?",["One","Two","Three","Four"],1,"A double bond contains two shared electron pairs."],
 ["solutions","A solution at 25°C has pH 9. It is:",["Acidic","Neutral","Basic","Always pure water"],2,"At 25°C, aqueous pH above 7 is basic."],
 ["solutions","What is the molarity of 0.50 mol of solute in 2.0 L of solution?",["0.25 M","1.0 M","2.5 M","4.0 M"],0,"Molarity = moles of solute ÷ litres of solution = 0.50/2.0 = 0.25 M."],
 ["solutions","If pH changes from 3 to 4, by what factor does hydrogen-ion activity decrease?",["2","4","10","100"],2,"The pH scale is logarithmic; one pH unit corresponds to a factor of ten."],
 ["organic","Which functional group is present in ethanol?",["–COOH","–OH","–CHO","–NH₂"],1,"Ethanol (CH₃CH₂OH) is an alcohol and contains a hydroxyl group."],
 ["organic","Which of the following is an alkene?",["CH₄","C₂H₆","C₂H₄","C₂H₂"],2,"Ethene, C₂H₄, contains a carbon–carbon double bond."],
 ["organic","An alkyl halide in which one H of methane is replaced by Cl has formula:",["CH₄Cl","CH₃Cl","CH₂Cl₂","CCl₄"],1,"Replacing one hydrogen atom of CH₄ with Cl gives CH₃Cl, chloromethane."],
 ["organic","Structural isomers have:",["The same molecular formula but different connectivity","Different molecular formulas","The same exact connectivity","Different atomic numbers for carbon"],0,"Structural isomers contain the same counts of elements but differ in how atoms are connected."],
 ["electro","Oxidation involves:",["Gain of electrons","Loss of electrons","Gain of protons only","Loss of neutrons"],1,"Oxidation is loss of electrons; reduction is gain."],
 ["electro","At which electrode does oxidation occur?",["Cathode","Anode","Salt bridge","Electrolyte only"],1,"Oxidation occurs at the anode in both galvanic and electrolytic cells."],
 ["electro","What is one important purpose of a salt bridge in a galvanic cell?",["To heat the electrodes","To prevent any ion movement","To maintain electrical neutrality by ion movement","To supply electrons directly"],2,"Ion migration through the salt bridge helps prevent charge buildup in the half-cells."],
 ["electro","In a galvanic cell, electrons travel through the external circuit:",["From anode to cathode","From cathode to anode","Through the salt bridge only","From solution into the salt bridge"],0,"Electrons released by oxidation at the anode travel to the cathode through the external conductor."]
];
var queue=[],qIndex=0,score=0,answered=false;
function quizStart(){var topic=$("quiz-topic").value;if(topic==="daily"){var day=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"numeric",day:"numeric"}).format(new Date());var seed=0;for(var i=0;i<day.length;i++)seed=(seed*31+day.charCodeAt(i))>>>0;queue=[questions[seed%questions.length]];}else queue=questions.filter(function(q){return topic==="all"||q[0]===topic;});qIndex=0;score=0;showQuestion();}
function showQuestion(){answered=false;$("quiz-next").hidden=true;$("quiz-feedback").replaceChildren();var box=$("quiz-answers");box.replaceChildren();if(qIndex>=queue.length){$("quiz-progress").textContent="Practice complete";$("quiz-question").textContent=score+" / "+queue.length+" correct";$("quiz-feedback").textContent=score===queue.length?"Excellent recall. Keep practising with another topic.":"Review the explanations, then try again.";return;}
 var q=queue[qIndex];$("quiz-progress").textContent="Question "+(qIndex+1)+" of "+queue.length+" · "+score+" correct";$("quiz-question").textContent=q[1];q[2].forEach(function(opt,i){var b=btn(String.fromCharCode(65+i)+". "+opt,function(){if(answered)return;answered=true;if(i===q[3])score++;Array.from(box.children).forEach(function(v,j){v.disabled=true;if(j===q[3])v.classList.add("correct");else if(j===i)v.classList.add("incorrect");});$("quiz-feedback").textContent=(i===q[3]?"Correct! ":"Not quite. ")+q[4];$("quiz-progress").textContent="Question "+(qIndex+1)+" of "+queue.length+" · "+score+" correct";$("quiz-next").textContent=qIndex===queue.length-1?"See result →":"Next question →";$("quiz-next").hidden=false;});box.appendChild(b);});}
$("quiz-topic").onchange=quizStart;$("quiz-restart").onclick=quizStart;$("quiz-next").onclick=function(){if(answered){qIndex++;showQuestion();}};quizStart();

/* Revision aids: compact, original reminders. */
var revision=[
 ["Atomic structure",["Atomic number Z = proton count; mass number A = protons + neutrons.","Isotopes have the same Z and different A.","Electrons occupy quantized energy levels; each orbital accommodates up to two electrons."]],
 ["Chemical bonding",["Ionic bonding involves electrostatic attraction between oppositely charged ions.","Covalent bonding involves shared electron pairs.","Use electron-domain repulsion to predict molecular geometry; lone pairs affect bond angles."]],
 ["Solutions and acidity",["Molarity = moles of solute divided by litres of solution.","pH = −log₁₀(aH⁺); for dilute ideal solutions, activity may approximate concentration.","At 25°C, pH 7 is neutral, below 7 acidic, above 7 basic."]],
 ["Organic chemistry",["A functional group determines many characteristic reactions of an organic compound.","Alkenes contain a C=C bond; alkynes contain a C≡C bond.","Structural isomers share a formula but differ in connectivity."]],
 ["Electrochemistry",["Oxidation is electron loss; reduction is electron gain.","Oxidation occurs at the anode; reduction occurs at the cathode.","In a galvanic cell, spontaneous redox reactions generate electrical energy."]],
 ["Balancing reactions",["Keep chemical formulas and their subscripts unchanged.","Choose whole-number coefficients so the atom totals match for every element.","Use the smallest whole-number ratio whenever possible."]]
];
revision.forEach(function(item){var d=el("details"),sum=el("summary",null,item[0]),ul=el("ul");item[1].forEach(function(v){ul.appendChild(el("li",null,v));});d.append(sum,ul);$("revision-grid").appendChild(d);});
activate(location.hash.slice(1),false);
})();
