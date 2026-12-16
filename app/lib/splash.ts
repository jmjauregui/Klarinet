import { GENRES } from "./genres";
import { klarinetGlyphSvg, DEFAULT_ACCENT } from "./brand";

/**
 * Script inline del splash. Se ejecuta antes de que cargue React y arma una
 * pantalla de bienvenida única para cada usuario con datos de localStorage:
 *  - un muro inclinado con las carátulas de sus canciones más escuchadas,
 *  - su color de acento (resplandor, logo, barra de carga),
 *  - una frase según el género que más escucha y un saludo según la hora.
 * El contenedor #k-splash lo renderiza layout.tsx (vacío, con suppressHydrationWarning);
 * este script solo lo rellena, así React no ve nodos inesperados al hidratar.
 * La app lo cierra llamando a window.__ksHide() cuando está lista.
 *
 * Escrito en ES5 a propósito: es un string, no pasa por el compilador.
 */
export function splashScript(): string {
  const genres: Record<string, [string, string]> = {};
  for (const g of GENRES) genres[g.id] = [g.emoji, g.phrase];

  return `(function(){try{
var d=document,ls=window.localStorage,start=Date.now();
function get(k,f){try{var v=ls.getItem(k);return v?JSON.parse(v):f}catch(e){return f}}
var accent=ls.getItem('klarinet-accent')||${JSON.stringify(DEFAULT_ACCENT)};
if(!/^#[0-9a-fA-F]{6}$/.test(accent))accent=${JSON.stringify(DEFAULT_ACCENT)};
var counts=get('klarinet-playcounts',{}),hist=get('klarinet-history',[]),favs=get('klarinet-favorites',[]);
var ranked=Object.keys(counts).sort(function(a,b){return (counts[b].c-counts[a].c)||(counts[b].l-counts[a].l)});
var covers=[],seen={};
function add(id){if(typeof id==='string'&&/^[A-Za-z0-9_-]{6,20}$/.test(id)&&!seen[id]&&covers.length<15){seen[id]=1;covers.push(id)}}
ranked.forEach(add);(Array.isArray(hist)?hist:[]).forEach(function(t){add(t&&t.id)});(Array.isArray(favs)?favs:[]).forEach(function(t){add(t&&t.id)});
var GEN=${JSON.stringify(genres)};
var gp=get('klarinet-genre-plays',{}),prefs=get('klarinet-preferences',[]),custom=get('klarinet-custom-tags',[]);
var gid=Object.keys(gp).sort(function(a,b){return gp[b]-gp[a]})[0]||(Array.isArray(prefs)?prefs[0]:null);
var emoji='',phrase='';
if(gid&&GEN[gid]){emoji=GEN[gid][0];phrase=GEN[gid][1]}
else if(gid&&Array.isArray(custom)){for(var i=0;i<custom.length;i++){if(custom[i]&&custom[i].id===gid){emoji='🏷️';phrase='Tu mezcla de '+custom[i].label}}}
var h=new Date().getHours(),greet=h<6?'Buenas noches':h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';
var top=ranked[0]&&counts[ranked[0]].c>1?counts[ranked[0]]:null;

var el=d.getElementById('k-splash');if(!el)return;
el.style.setProperty('--ks-accent',accent);
var html='';
if(covers.length){
  html+='<div class="ks-wall">';
  for(var n=0;n<64;n++){var id=covers[(n*5+Math.floor(n/8)*3)%covers.length];
    html+='<div class="ks-tile" style="animation-delay:'+(60+(n%8)*45+Math.floor(n/8)*30)+'ms"><img alt="" src="https://i.ytimg.com/vi/'+id+'/mqdefault.jpg"></div>';}
  html+='</div>';
}else{html+='<div class="ks-orbs"><i></i><i></i><i></i></div>'}
html+='<div class="ks-glow"></div><div class="ks-center"><div class="ks-logo">'+${JSON.stringify(klarinetGlyphSvg())}+'</div>'
  +'<div class="ks-title">Klarinet</div><div class="ks-greet"></div>'
  +(phrase?'<div class="ks-chip"><span></span><b></b></div>':'')
  +'<div class="ks-bar"><i></i></div></div>'
  +(top?'<div class="ks-foot"><small>Tu más escuchada</small><span></span></div>':'');
el.innerHTML=html;
el.querySelector('.ks-greet').textContent=covers.length?greet+', aquí está tu música':greet;
if(phrase){el.querySelector('.ks-chip span').textContent=emoji;el.querySelector('.ks-chip b').textContent=phrase}
if(top){el.querySelector('.ks-foot span').textContent=top.t+' · '+top.c+' veces'}
var imgs=el.querySelectorAll('.ks-tile img');
for(var j=0;j<imgs.length;j++){imgs[j].onload=function(){this.parentNode.className+=' ks-in'}}
el.className='ks-ready';
var hidden=false;
window.__ksHide=function(){if(hidden)return;hidden=true;
  setTimeout(function(){el.className='ks-ready ks-out';setTimeout(function(){el.innerHTML='';el.style.display='none'},700)},Math.max(0,1500-(Date.now()-start)))};
setTimeout(window.__ksHide,9000);
}catch(e){}})();`;
}
