/* Accessible, lightweight scroll motion for SAKURA-MD */
(()=>{'use strict';
 const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const nodes=[...document.querySelectorAll('main section,main article,.card,.panel,.stat-card,.step-card,.connect-card,.detail,.chart-panel,.section-heading,.hero-copy,.hero-visual')];
 if(reduce||!('IntersectionObserver'in window)){nodes.forEach(n=>n.classList.add('motion-in'));return;}
 nodes.forEach((n,i)=>{n.classList.add('motion-reveal');n.style.setProperty('--motion-i',String(i%5));if(n.matches('.card,.panel,.stat-card,.step-card,.connect-card,.detail,.chart-panel'))n.classList.add('motion-topline')});
 const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('motion-in');io.unobserve(e.target)}}),{threshold:.1,rootMargin:'0px 0px -35px 0px'});
 nodes.forEach(n=>io.observe(n));
 const nav=document.querySelector('.topbar');if(nav){let last=0;window.addEventListener('scroll',()=>{const y=window.scrollY;if(Math.abs(y-last)>4){nav.classList.toggle('scrolled',y>18);last=y}},{passive:true})}
})();