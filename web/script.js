const $=s=>document.querySelector(s);
const nav=$('.nav nav'),toggle=$('.toggle');
const setNav=open=>{nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open));};
toggle.addEventListener('click',()=>setNav(!nav.classList.contains('open')));
nav.addEventListener('click',()=>setNav(false));
$('#year').textContent=new Date().getFullYear();
const MENU=[['💬 General','Useful everyday commands.'],['🖼️ Media','Media-related tools and features.'],['🛠️ Tools','Helpful tools for daily tasks.'],['🛡️ Admin','Commands for group administrators.'],['👑 Fun','Fun features and games.'],['🎵 Music','Music-related features.'],['📥 Downloader','Download tools supported by the bot.'],['🌐 Web','Web utilities and search features.'],['⚙️ Settings','Configure bot preferences.']];
const buttons=MENU.map(([name,description])=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('.detail h3').textContent=name;$('.detail p').textContent=description;});$('.chips').append(b);return b;});
buttons[0].click();
const canvas=$('#petals'),ctx=canvas.getContext('2d');
const resize=()=>{canvas.width=innerWidth;canvas.height=innerHeight;};addEventListener('resize',resize);resize();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const petals=Array.from({length:innerWidth<700?16:32},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:3+Math.random()*5,v:.35+Math.random(),a:Math.random()*6}));(function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.fillStyle='rgba(255,170,220,.48)';for(const p of petals){p.y+=p.v;p.a+=.015;p.x+=Math.sin(p.a)*.6;if(p.y>canvas.height+10){p.y=-10;p.x=Math.random()*canvas.width;}ctx.beginPath();ctx.ellipse(p.x,p.y,p.r,p.r/1.8,p.a,0,Math.PI*2);ctx.fill();}requestAnimationFrame(draw);})();}
document.addEventListener('click',e=>{if(!e.target.closest('.nav'))setNav(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setNav(false);});