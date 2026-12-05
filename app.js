(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var PRICE={1:6,4:22,6:32,12:60};   // placeholder prices, swap for Ken's real ones
var OPEN_DATE=null;                 // e.g. "2027-01-15T10:00:00-07:00" once Ken picks a date
var KEY="kz_cart_v2";
var NAMES={};$$('.tile').forEach(function(t){NAMES[t.dataset.slug]=t.dataset.name});
function money(n){return "$"+(Math.round(n*100)/100).toFixed(2).replace(/\.00$/,"")}
function load(){try{var d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.lines))return d}catch(e){}return {lines:[],pickup:{}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(cart))}catch(e){}}
var cart=load(),mode=1,tray={},uid=Date.now();
function trayTotal(){var n=0;for(var k in tray)n+=tray[k];return n}
function single(slug){for(var i=0;i<cart.lines.length;i++){var l=cart.lines[i];if(l.type==="single"&&l.slug===slug)return l}}
function toast(t){var e=$("#toast");if(!e)return;e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove("on")},2200)}
function lineTotal(l){return (l.type==="single"?PRICE[1]:PRICE[l.size])*l.qty}
function subtotal(){return cart.lines.reduce(function(a,l){return a+lineTotal(l)},0)}
function count(){return cart.lines.reduce(function(a,l){return a+l.qty},0)}
/* tiles + tray */
function renderTiles(){
  $$('.tile').forEach(function(t){
    var s=t.dataset.slug,q=mode===1?(single(s)?single(s).qty:0):(tray[s]||0);
    $('output',t).textContent=q;
    $('.minus',t).disabled=q<1;
    $('.plus',t).disabled=mode!==1&&trayTotal()>=mode;
  });
  var tr=$("#tray");if(!tr)return;
  if(mode===1){tr.hidden=true;return}
  tr.hidden=false;var n=trayTotal(),d="";
  for(var i=0;i<mode;i++)d+='<i class="'+(i<n?"on":"")+'"></i>';
  $("#trayText").textContent="Box of "+mode+": "+n+" of "+mode+" picked";
  $("#trayDots").innerHTML=d;
  var b=$("#addBox");b.disabled=n!==mode;b.textContent=n===mode?"Add box to cart":"Pick "+(mode-n)+" more";
}
function renderBadge(){$$('.cartcount').forEach(function(e){e.textContent=count()})}
function renderCart(){
  var box=$("#lines");box.innerHTML="";
  if(!cart.lines.length){box.innerHTML='<p class="empty">Your cart is empty. Pick a cookie or build a box and it will show up here.</p>'}
  cart.lines.forEach(function(l){
    var d=document.createElement("div");d.className="line";
    var title=l.type==="single"?NAMES[l.slug]:"Box of "+l.size;
    var items="";
    if(l.type==="box"){items="<ul>";for(var k in l.items)items+="<li>"+l.items[k]+" x "+NAMES[k]+"</li>";items+="</ul>"}
    d.innerHTML='<div class="row"><span></span><span>'+money(lineTotal(l))+'</span></div>'+items+
    '<div class="row2"><div class="step" role="group"><button type="button" data-a="m" aria-label="One less">&minus;</button><output aria-live="polite">'+l.qty+'</output><button type="button" data-a="p" aria-label="One more">+</button></div><button type="button" class="linkbtn" data-a="r">Remove</button></div>';
    $(".row span",d).textContent=title+(l.type==="box"?"":" (single)");
    $(".step",d).setAttribute("aria-label","Quantity for "+title);
    d.addEventListener("click",function(e){var a=e.target.closest("button");if(!a)return;var x=a.dataset.a;
      if(x==="p")l.qty++;else if(x==="m")l.qty--;else if(x==="r")l.qty=0;
      cart.lines=cart.lines.filter(function(z){return z.qty>0});update()});
    box.appendChild(d);
  });
  $("#subtotal").textContent=money(subtotal());
  $("#checkout").disabled=!cart.lines.length;
}
function update(){save();renderTiles();renderCart();renderBadge()}
var sizeInputs=$$('input[name="size"]');
sizeInputs.forEach(function(r){r.addEventListener("change",function(){
  mode=parseInt(r.value,10);if(trayTotal()>mode)tray={};renderTiles()})});
$$('.tile').forEach(function(t){t.addEventListener("click",function(e){
  var b=e.target.closest("button");if(!b)return;var s=t.dataset.slug,up=b.classList.contains("plus");
  if(mode===1){var l=single(s);
    if(up){if(l)l.qty++;else cart.lines.push({id:++uid,type:"single",slug:s,qty:1});toast("Added "+NAMES[s])}
    else if(l){l.qty--;cart.lines=cart.lines.filter(function(z){return z.qty>0})}
    update();
  }else{
    if(up&&trayTotal()<mode)tray[s]=(tray[s]||0)+1;
    else if(!up&&tray[s]){tray[s]--;if(!tray[s])delete tray[s]}
    renderTiles();
  }})});
var addBox=$("#addBox");
if(addBox)addBox.addEventListener("click",function(){
  if(trayTotal()!==mode)return;
  var key=JSON.stringify(tray),found;
  cart.lines.forEach(function(l){if(l.type==="box"&&l.size===mode&&JSON.stringify(l.items)===key)found=l});
  if(found)found.qty++;else cart.lines.push({id:++uid,type:"box",size:mode,items:tray,qty:1});
  tray={};update();toast("Box of "+mode+" added to cart");
});
/* drawer */
var drawer=$("#drawer"),scrim=$("#scrim"),lastFocus=null;
function openCart(){lastFocus=document.activeElement;drawer.classList.add("on");scrim.classList.add("on");drawer.removeAttribute("inert");drawer.setAttribute("aria-hidden","false");document.body.style.overflow="hidden";$("#closeCart").focus()}
function closeCart(){drawer.classList.remove("on");scrim.classList.remove("on");drawer.setAttribute("inert","");drawer.setAttribute("aria-hidden","true");document.body.style.overflow="";if(lastFocus)lastFocus.focus()}
$$('[data-cart]').forEach(function(b){b.addEventListener("click",openCart)});
$("#closeCart").addEventListener("click",closeCart);scrim.addEventListener("click",closeCart);
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"){if(drawer.classList.contains("on"))closeCart();closeNav()}
  if(e.key==="Tab"&&drawer.classList.contains("on")){
    var f=$$('button,input,select,a[href]',drawer).filter(function(x){return !x.disabled&&x.offsetParent!==null});
    if(!f.length)return;var a=f[0],z=f[f.length-1];
    if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
});
/* pickup */
var pd=$("#pickDate"),pt=$("#pickTime"),pn=$("#pickName");
(function(){
  var d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());pd.min=d.toISOString().slice(0,10);
  for(var h=11;h<20;h++)["00","30"].forEach(function(m){var hh=h>12?h-12:h,o=document.createElement("option");o.textContent=hh+":"+m+(h>=12?" PM":" AM");o.value=o.textContent;pt.appendChild(o)});
  var p=cart.pickup||{};if(p.date)pd.value=p.date;if(p.time)pt.value=p.time;if(p.name)pn.value=p.name;
  [pd,pt,pn].forEach(function(e){e.addEventListener("change",function(){cart.pickup={date:pd.value,time:pt.value,name:pn.value};save()})});
  pn.addEventListener("input",function(){cart.pickup={date:pd.value,time:pt.value,name:pn.value};save()});
})();
$("#checkout").addEventListener("click",function(){
  var m=$("#checkMsg");m.hidden=false;
  m.textContent="Online payments are coming soon. Nothing was charged or sent. Your cart is saved on this device.";
});
/* forms */
$$('form[data-ok]').forEach(function(f){f.addEventListener("submit",function(e){
  e.preventDefault();
  var n=f.querySelector('[name="name"]'),first=n&&n.value?n.value.trim().split(/\s+/)[0]:"";
  var wrap=f.closest("[data-wrap]")||f.parentNode;var ok=$(".ok",wrap);
  var h=$("h3",ok);h.textContent=(first?"Thanks, "+first+"! ":"Thanks! ")+(f.dataset.title||"You are on the list.");
  $("p",ok).textContent=f.dataset.ok;wrap.classList.add("done");ok.setAttribute("tabindex","-1");ok.focus();
})});
/* nav */
var burger=$("#burger"),links=$("#navlinks");
function closeNav(){if(links&&links.classList.contains("open")){links.classList.remove("open");burger.setAttribute("aria-expanded","false")}}
if(burger){burger.addEventListener("click",function(){var o=links.classList.toggle("open");burger.setAttribute("aria-expanded",o)});
  $$("a",links).forEach(function(a){a.addEventListener("click",closeNav)})}
/* countdown */
(function(){
  var box=$("#count");if(!box)return;
  function tick(){
    if(!OPEN_DATE)return;
    var ms=new Date(OPEN_DATE)-new Date();if(ms<0)ms=0;
    var v=[Math.floor(ms/864e5),Math.floor(ms%864e5/36e5),Math.floor(ms%36e5/6e4)];
    $$("b",box).forEach(function(b,i){b.textContent=v[i]});
  }
  tick();if(OPEN_DATE)setInterval(tick,30000);
})();
/* map */
var mb=$("#loadMap");
if(mb)mb.addEventListener("click",function(){
  var m=$("#map");m.classList.add("live");
  m.innerHTML='<iframe title="Map of Provo, Utah" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=Provo%2C+Utah&output=embed"></iframe>';
});
/* gift amount label */
$$('input[name="amt"]').forEach(function(r){r.addEventListener("change",function(){var o=$("#amtOut");if(o)o.textContent="$"+r.value})});
update();
})();
