(() => {
  const path = location.pathname.toLowerCase();
  const root = 'assets/presentes/';
  const configs = {
    '3-a-6': { match:'lg-3-a-6', age:'3 a 6 anos', name:'10 Missões para Aprender a Fazer Sozinho', dir:'3-a-6', pdf:'10-missoes-para-aprender-a-fazer-sozinho.pdf', pages:10, accent:'#1e95df', checkout:'https://checkout.wiven.com.br/checkout/cmx40yd3801xl01q5w63cfi8u?offer=JC4LMEK' },
    '7-a-9': { match:'lg-7-a-9', age:'7 a 9 anos', name:'10 Missões para Aprender a Ter Responsabilidade', dir:'7-a-9', pdf:'10-missoes-para-aprender-a-ter-responsabilidade.pdf', pages:11, accent:'#7357d9', checkout:'https://checkout.wiven.com.br/checkout/cmx42r5l603df01pw0nyapv1e?offer=BS7VG6G' },
    '10-a-13': { match:'lg-10-a-13', age:'10 a 13 anos', name:'Aprendendo a Cuidar do Meu Dinheiro', dir:'10-a-13', pdf:'aprendendo-a-cuidar-do-meu-dinheiro.pdf', pages:8, accent:'#087f6d', checkout:'https://checkout.wiven.com.br/checkout/cmx42tq5d03ng01q5ylxfduv9?offer=1S24CIH' }
  };
  const forcedAge = document.documentElement.dataset.offerAge;
  const cfg = configs[forcedAge] || Object.values(configs).find(x => path.includes(x.match));
  if (!cfg) return;
  cfg.base = root + cfg.dir + '/';
  cfg.assetVersion = cfg.dir === '3-a-6' ? '20261202-7' : '20261202-6';
  cfg.pdfPath = cfg.base + cfg.pdf;
  const versioned = (src) => `${src}?v=${cfg.assetVersion}`;
  cfg.slides = [versioned(cfg.base + 'capa.webp'), ...Array.from({length:cfg.pages},(_,i)=>versioned(cfg.base+'paginas/pagina-'+String(i+2).padStart(2,'0')+'.webp'))];
  const ctas = [...document.querySelectorAll('.final-cta')];
  const trigger = ctas.at(-1);
  if (!trigger) return;
  const wasDisabled = trigger.disabled || trigger.getAttribute('aria-disabled') === 'true';
  trigger.disabled = false;
  trigger.removeAttribute('aria-disabled');
  const originalText = trigger.textContent;
  if (wasDisabled || !originalText.trim()) trigger.innerHTML = 'Quero acessar com desconto hoje <span aria-hidden="true" class="cta-arrow">⟶</span>';
  const overlay = document.createElement('div');
  overlay.className = 'gift-overlay';
  overlay.innerHTML = `<section class="gift-modal" role="dialog" aria-modal="true" aria-labelledby="gift-title" style="--gift-accent:${cfg.accent}"><button class="gift-close" type="button" aria-label="Fechar">×</button><header class="gift-head"><h2 class="gift-title" id="gift-title">Antes da compra, receba um presente especial!</h2></header><div class="gift-carousel"><button class="gift-arrow prev" type="button" aria-label="Página anterior">‹</button><div class="gift-track" tabindex="0" aria-label="Páginas do material. Deslize para os lados para navegar."></div><button class="gift-arrow next" type="button" aria-label="Próxima página">›</button></div><div class="gift-meta"><div class="gift-dots" aria-hidden="true"></div><span class="gift-count">1 / ${cfg.slides.length}</span><button class="gift-play" type="button" aria-label="Pausar apresentação">Pausar</button></div><button class="gift-download go-to-checkout" type="button"><span aria-hidden="true">↓</span><span>Receber minha amostra gratuita!</span></button><button class="gift-skip go-to-checkout" type="button">Ir direto para o checkout</button><a class="gift-recovery" href="${cfg.pdfPath}" download="${cfg.pdf}">Se o download não iniciar, toque aqui para baixar.</a></section>`;
  document.body.appendChild(overlay);
  const modal=overlay.querySelector('.gift-modal'), track=overlay.querySelector('.gift-track'), dots=overlay.querySelector('.gift-dots'), count=overlay.querySelector('.gift-count'), download=overlay.querySelector('.gift-download'), recovery=overlay.querySelector('.gift-recovery'), play=overlay.querySelector('.gift-play');
  cfg.slides.forEach((src,i)=>{ const slide=document.createElement('div'); slide.className='gift-slide'; const img=document.createElement('img'); img.alt=i===0?`Capa de ${cfg.name}`:`Página ${i} de ${cfg.name}`; img.loading='eager'; img.decoding='async'; img.addEventListener('error',()=>{if(img.dataset.retried)return;img.dataset.retried='true';const retry=new URL(img.currentSrc||img.src,location.href);retry.searchParams.set('retry',Date.now());img.src=retry.href;event('asset_load_retry',{asset:retry.pathname});}); if(i===0){img.src=src;img.fetchPriority='high';}else{img.dataset.src=src;} slide.appendChild(img); track.appendChild(slide); const dot=document.createElement('span'); dot.className='gift-dot'+(i===0?' active':''); dots.appendChild(dot); });
  const slides=[...track.children], dotEls=[...dots.children]; let current=0, lastFocus=null, busy=false, autoTimer=null, paused=false;
  const coarsePointer=matchMedia('(pointer: coarse)').matches;
  const downloadLabel=download.querySelector('span:last-child');
  const event=(name,extra={},options={})=>{
    if(window.MurphyTracking) return window.MurphyTracking.track(name,{product_variant:cfg.dir,...extra},options);
    window.dataLayer=window.dataLayer||[];
    window.dataLayer.push({event:name,product_variant:cfg.dir,...extra});
  };
  const update=(index,interaction=false)=>{ current=Math.max(0,Math.min(index,slides.length-1)); dotEls.forEach((d,i)=>d.classList.toggle('active',i===current)); count.textContent=`${current+1} / ${slides.length}`; if(interaction) event('surprise_carousel_interaction',{page_number:current+1}); };
  const loadSlide=(index)=>{const img=slides[index]?.querySelector('img[data-src]');if(!img)return Promise.resolve();img.src=img.dataset.src;delete img.dataset.src;return img.decode?.().catch(()=>{})||Promise.resolve();};
  const ensureSlide=(index)=>{[index-1,index,index+1].forEach(i=>loadSlide(i));};
  let warmCursor=1;
  const warmCarousel=(limit=4)=>{
    const connection=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
    const constrained=connection?.saveData||/2g/.test(connection?.effectiveType||'');
    const next=()=>{
      while(warmCursor<slides.length&&!slides[warmCursor].querySelector('img[data-src]'))warmCursor++;
      if(warmCursor>=slides.length||warmCursor>=limit)return;
      loadSlide(warmCursor++).finally(()=>{
        if('requestIdleCallback' in window)requestIdleCallback(next,{timeout:constrained?1800:700});
        else setTimeout(next,constrained?700:120);
      });
    };
    if('requestIdleCallback' in window)requestIdleCallback(next,{timeout:1200});
    else setTimeout(next,350);
  };
  const centerSlide=(index,behavior)=>{
    const slide=slides[index];
    if(!slide)return;
    const left=Math.max(0,slide.offsetLeft-(track.clientWidth-slide.clientWidth)/2);
    if(typeof track.scrollTo==='function')track.scrollTo({left,behavior});
    else track.scrollLeft=left;
  };
  const go=(index,interaction=true)=>{ update(index,interaction); ensureSlide(current); centerSlide(current,matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'); };
  const stopAuto=()=>{clearTimeout(autoTimer);autoTimer=null;};
  const scheduleAuto=(delay=4000)=>{stopAuto();if(coarsePointer||paused||matchMedia('(prefers-reduced-motion: reduce)').matches||!overlay.classList.contains('is-open')||document.hidden)return;autoTimer=setTimeout(()=>{go(current===slides.length-1?0:current+1,false);scheduleAuto(4000)},delay)};
  const manual=fn=>{paused=true;play.textContent='Retomar';play.setAttribute('aria-label','Retomar apresentação');stopAuto();fn();};
  const checkoutUrl=()=>window.MurphyTracking?.appendAttribution(cfg.checkout) || (()=>{ const u=new URL(cfg.checkout,location.href); const q=new URLSearchParams(location.search); q.forEach((v,k)=>u.searchParams.set(k,v)); return u.href; })();
  const trackCheckout=(checkout)=>{ const payload={checkout_url:checkout,value:19.90,currency:'BRL',items:[{item_id:`murphy_${cfg.dir.replaceAll('-','_')}`,item_name:'123 Leis de Murphy',price:19.90,quantity:1}]}; event('checkout_click',payload); event('InitiateCheckout',payload,{once:true,key:'initiate_checkout'}); event('begin_checkout',payload,{once:true,key:'begin_checkout'}); };
  const resetCheckoutState=()=>{busy=false;download.disabled=false;downloadLabel.textContent='Receber minha amostra gratuita!';recovery.classList.remove('show');};
  const redirectToCheckout=(checkout)=>{setTimeout(()=>{try{window.location.assign(checkout);}catch(error){event('checkout_redirect_error',{message:String(error?.message||error),checkout_url:checkout});resetCheckoutState();}},650)};
  const downloadAndCheckout=()=>{ if(busy)return; busy=true; download.disabled=true; downloadLabel.textContent='Download iniciado! Abrindo checkout...'; const checkout=checkoutUrl(); event('sample_download_and_checkout'); trackCheckout(checkout); try { const a=document.createElement('a'); a.href=cfg.pdfPath; a.download=cfg.pdf; a.style.display='none'; document.body.appendChild(a); a.click(); a.remove(); event('sample_download',{download_url:cfg.pdfPath}); recovery.classList.add('show'); } catch(error) { event('sample_download_error',{message:String(error?.message||error)}); resetCheckoutState(); return; } redirectToCheckout(checkout); };
  const directCheckout=()=>{if(busy)return;busy=true;const checkout=checkoutUrl();event('direct_checkout');trackCheckout(checkout);redirectToCheckout(checkout);};
  const open=()=>{ resetCheckoutState(); lastFocus=document.activeElement; paused=false; play.textContent='Pausar'; play.setAttribute('aria-label','Pausar apresentação'); update(0,false); ensureSlide(0); document.documentElement.classList.add('gift-lock'); document.body.classList.add('gift-lock'); overlay.classList.add('is-open'); overlay.setAttribute('aria-hidden','false'); requestAnimationFrame(()=>centerSlide(0,'auto')); warmCarousel(slides.length); scheduleAuto(5000); setTimeout(()=>overlay.querySelector('.gift-close').focus(),50); event('surprise_view'); };
  const close=()=>{ stopAuto(); overlay.classList.remove('is-open'); overlay.setAttribute('aria-hidden','true'); document.documentElement.classList.remove('gift-lock'); document.body.classList.remove('gift-lock'); lastFocus?.focus?.(); event('surprise_close'); };
  trigger.addEventListener('click',e=>{e.preventDefault(); trigger.classList.add('is-pressed'); setTimeout(()=>trigger.classList.remove('is-pressed'),220); open();});
  overlay.querySelector('.gift-close').addEventListener('click',close); overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
  overlay.querySelector('.prev').addEventListener('click',()=>manual(()=>go(current-1))); overlay.querySelector('.next').addEventListener('click',()=>manual(()=>go(current+1)));
  track.addEventListener('pointerdown',()=>manual(()=>{}),{passive:true});
  play.addEventListener('click',()=>{paused=!paused;play.textContent=paused?'Retomar':'Pausar';play.setAttribute('aria-label',paused?'Retomar apresentação':'Pausar apresentação');if(paused)stopAuto();else scheduleAuto(4000)});
  track.addEventListener('scroll',()=>{ const center=track.scrollLeft+track.clientWidth/2; let nearest=0,best=Infinity; slides.forEach((s,i)=>{const d=Math.abs(s.offsetLeft+s.offsetWidth/2-center);if(d<best){best=d;nearest=i;}}); update(nearest,false); },{passive:true});
  track.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(current+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(current-1)}});
  document.addEventListener('keydown',e=>{if(!overlay.classList.contains('is-open'))return;if(e.key==='Escape')close();if(e.key==='Tab'){const fs=[...modal.querySelectorAll('button,a,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled);const a=fs[0],b=fs.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}}});
  download.addEventListener('click',downloadAndCheckout);
  overlay.querySelector('.gift-skip').addEventListener('click',directCheckout);
  overlay.setAttribute('aria-hidden','true');
  if(document.readyState==='complete')setTimeout(warmCarousel,250);
  else window.addEventListener('load',()=>setTimeout(warmCarousel,250),{once:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAuto();else if(overlay.classList.contains('is-open'))scheduleAuto(4000)});
  window.addEventListener('pageshow',(browserEvent)=>{if(!browserEvent.persisted)return;resetCheckoutState();document.documentElement.classList.remove('gift-lock');document.body.classList.remove('gift-lock');overlay.classList.remove('is-open');overlay.setAttribute('aria-hidden','true');});
})();

