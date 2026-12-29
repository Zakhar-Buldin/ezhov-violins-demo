document.addEventListener('submit',event=>{if(event.target.matches('form[data-demo]')){event.preventDefault();event.stopImmediatePropagation();}},true);
document.addEventListener('click', event => { const link=event.target.closest('a[data-back]'); if (!link) return; try { const ref=new URL(document.referrer); if(ref.origin===location.origin && history.length>1) { event.preventDefault(); history.back(); } } catch {} });
document.addEventListener("play",event=>{if(event.target.tagName!=="VIDEO")return;document.querySelectorAll("video").forEach(video=>{if(video!==event.target)video.pause();});},true);

const reviewForm=document.getElementById('review-form');
if(reviewForm) reviewForm.addEventListener('submit',async event=>{
 event.preventDefault();
 const photos=[...reviewForm.querySelector('[name="photos[]"]').files];
 if(photos.length>3 || photos.some(file=>file.size>5*1024*1024)){document.getElementById('review-result').textContent='Можно прикрепить до 3 фотографий по 5 МБ.';return;}
 const button=reviewForm.querySelector('button[type="submit"]');
 const result=document.getElementById('review-result');
 button.disabled=true;result.textContent='Отправляем отзыв…';result.className='';
 try {
  const response=await fetch(reviewForm.action,{method:'POST',headers:{Accept:'application/json'},body:new FormData(reviewForm),signal:AbortSignal.timeout(90000)});
  const data=await response.json();result.textContent=data.message;result.className=response.ok?'review-success':'review-error';
  if(response.ok){reviewForm.reset();button.textContent='Отзыв отправлен';}else{button.disabled=false;}
 }catch{result.textContent='Не удалось отправить отзыв. Проверьте соединение и попробуйте ещё раз.';result.className='review-error';button.disabled=false;}
});

document.addEventListener('click',event=>{
 const button=event.target.closest('[data-review-toggle]');if(!button)return;
 const container=button.closest('.review-details');const open=container.classList.toggle('is-open');button.setAttribute('aria-expanded',String(open));
});

document.addEventListener('click',event=>{
 const button=event.target.closest('[data-biography-toggle]');if(!button)return;
 const biography=document.getElementById(button.getAttribute('aria-controls'));
 const open=biography.classList.toggle('is-open');button.setAttribute('aria-expanded',String(open));button.textContent=open?'Свернуть биографию':'Читать полностью';
});

// Native modal provides focus trapping, Escape handling and focus restoration.
const reviewDialog=document.getElementById('review-dialog');
if(reviewDialog){
 document.querySelector('[data-review-open]')?.addEventListener('click',()=>reviewDialog.showModal());
 reviewDialog.querySelector('[data-review-close]')?.addEventListener('click',()=>reviewDialog.close());
 let reviewBackdropDown=false;
 const outsideReviewDialog=event=>{const box=reviewDialog.getBoundingClientRect();return event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom;};
 reviewDialog.addEventListener('pointerdown',event=>{reviewBackdropDown=event.target===reviewDialog&&outsideReviewDialog(event);});
 reviewDialog.addEventListener('click',event=>{if(reviewBackdropDown&&event.target===reviewDialog&&outsideReviewDialog(event))reviewDialog.close();reviewBackdropDown=false;});
}

// Fit the tablet biography preview to the actual loaded portrait height.
const biographyPreview=document.getElementById('master-biography');
const biographyPortrait=document.querySelector('.master-image > img');
const biographyButton=document.querySelector('[data-biography-toggle]');
if(biographyPreview&&biographyPortrait&&biographyButton){
 const fitBiographyPreview=()=>{
  if(!matchMedia('(min-width:751px) and (max-width:1366px)').matches)return;
  const available=biographyPortrait.getBoundingClientRect().bottom-biographyPreview.getBoundingClientRect().top-biographyButton.getBoundingClientRect().height-12;
  biographyPreview.style.setProperty('--biography-preview-height',Math.max(48,Math.floor(available))+'px');
 };
 window.addEventListener('resize',fitBiographyPreview);
 biographyPortrait.addEventListener('load',fitBiographyPreview);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(fitBiographyPreview).observe(biographyPortrait);
 document.fonts?.ready.then(fitBiographyPreview);
 fitBiographyPreview();
}
// Full-size review and detail galleries with zoom, keyboard and touch controls.
if(document.querySelector('.review-screenshot, .review-photos a, [data-photo-main], .detail-page .gallery a, [data-photo-master], .master-gallery a, .master-portraits a')){
 const viewer=document.createElement('dialog');
 viewer.className='review-lightbox';
 viewer.setAttribute('aria-label','Просмотр фотографий');
 viewer.innerHTML=`<div class="review-lightbox-toolbar"><span class="review-lightbox-count" role="status" aria-live="polite"></span><div class="review-lightbox-tools"><button type="button" data-photo-out aria-label="Уменьшить фото">−</button><button type="button" data-photo-reset aria-label="Сбросить увеличение">100%</button><button type="button" data-photo-in aria-label="Увеличить фото">+</button><button type="button" data-photo-close aria-label="Закрыть просмотр фото">×</button></div></div><div class="review-lightbox-body"><button type="button" class="review-lightbox-prev" data-photo-prev aria-label="Предыдущее фото">‹</button><div class="review-lightbox-stage"><img alt="" draggable="false"><p class="review-lightbox-status" role="status"></p></div><button type="button" class="review-lightbox-next" data-photo-next aria-label="Следующее фото">›</button></div><p class="review-lightbox-caption"></p>`;
 document.body.append(viewer);
 const stage=viewer.querySelector('.review-lightbox-stage'),photo=stage.querySelector('img');
 const status=stage.querySelector('.review-lightbox-status');
 const reset=viewer.querySelector('[data-photo-reset]');
 let gallery=[],index=0,scale=1,panX=0,panY=0,fitW=0,fitH=0,opener=null;
 const pointers=new Map();let start=null,pinch=null,moved=false;
 function paint(){
  const box=stage.getBoundingClientRect();
  const maxX=Math.max(0,(fitW*scale-box.width)/2),maxY=Math.max(0,(fitH*scale-box.height)/2);
  panX=Math.max(-maxX,Math.min(maxX,panX));panY=Math.max(-maxY,Math.min(maxY,panY));
  photo.style.transform=`translate(${panX}px,${panY}px) scale(${scale})`;
  stage.classList.toggle('is-zoomed',scale>1);
  reset.textContent=Math.round(scale*100)+'%';
  viewer.querySelector('[data-photo-out]').disabled=scale<=1;
  viewer.querySelector('[data-photo-in]').disabled=scale>=5;
 }
 function zoom(value){scale=Math.max(1,Math.min(5,value));paint();}
 function fit(){
  if(!viewer.open||!photo.naturalWidth)return;
  const box=stage.getBoundingClientRect();
  const ratio=Math.min(box.width/photo.naturalWidth,box.height/photo.naturalHeight,1);
  fitW=photo.naturalWidth*ratio;fitH=photo.naturalHeight*ratio;
  photo.style.width=fitW+'px';photo.style.height=fitH+'px';paint();
 }
 function show(next){
  index=(next+gallery.length)%gallery.length;scale=1;panX=panY=0;pointers.clear();start=pinch=null;
  photo.hidden=true;status.textContent='Загрузка фотографии…';
  viewer.querySelector('.review-lightbox-count').textContent=`${index+1} / ${gallery.length}`;
  const card=opener.closest('.review-card');
  viewer.querySelector('.review-lightbox-caption').textContent=(card?.querySelector('h2')||opener.closest('.detail-page')?.querySelector('h1'))?.textContent||gallery[index].alt||'Фотографии';
  photo.alt=gallery[index].alt;
  viewer.querySelector('[data-photo-prev]').disabled=gallery.length<2;
  viewer.querySelector('[data-photo-next]').disabled=gallery.length<2;
  paint();photo.src=gallery[index].url;
 }
 photo.addEventListener('load',()=>{photo.hidden=false;status.textContent='';fit();});
 photo.addEventListener('error',()=>{status.textContent='Не удалось загрузить фото. Попробуйте открыть его позже.';});
 document.addEventListener('click',event=>{
  const link=event.target.closest('.review-screenshot, .review-photos a, [data-photo-main], .detail-page .gallery a, [data-photo-master], .master-gallery a, .master-portraits a');
  if(!link||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button)return;
  event.preventDefault();opener=link;
  const card=link.closest('.review-card');
  const master=link.closest('.master-section');
  const elements=card?[...card.querySelectorAll('a.review-screenshot, .review-photos a')]:master?[...master.querySelectorAll('[data-photo-master], .master-gallery a, .master-portraits a')]:[...link.closest('.detail-page').querySelectorAll('[data-photo-main], .gallery a')];
  const describe=element=>({url:element.href||element.src,alt:(element.matches('img')?element:element.querySelector('img'))?.alt||'Фотография'});
  gallery=[...new Map(elements.map(element=>{const item=describe(element);return [item.url,item];})).values()];
  viewer.showModal();show(gallery.findIndex(item=>item.url===describe(link).url));
 });
 viewer.querySelector('[data-photo-close]').addEventListener('click',()=>viewer.close());
 viewer.querySelector('[data-photo-prev]').addEventListener('click',()=>show(index-1));
 viewer.querySelector('[data-photo-next]').addEventListener('click',()=>show(index+1));
 viewer.querySelector('[data-photo-in]').addEventListener('click',()=>zoom(scale*1.4));
 viewer.querySelector('[data-photo-out]').addEventListener('click',()=>zoom(scale/1.4));
 reset.addEventListener('click',()=>{panX=panY=0;zoom(1);});
 viewer.addEventListener('close',()=>{pointers.clear();opener?.focus({preventScroll:true});});
 viewer.addEventListener('keydown',event=>{
  if(event.key==='ArrowRight'){event.preventDefault();show(index+1);}
  if(event.key==='ArrowLeft'){event.preventDefault();show(index-1);}
  if(event.key==='+'||event.key==='='){event.preventDefault();zoom(scale*1.4);}
  if(event.key==='-'){event.preventDefault();zoom(scale/1.4);}
  if(event.key==='0'){event.preventDefault();panX=panY=0;zoom(1);}
 });
 stage.addEventListener('wheel',event=>{event.preventDefault();zoom(scale*(event.deltaY<0?1.15:1/1.15));},{passive:false});
 photo.addEventListener('dblclick',()=>{panX=panY=0;zoom(scale>1?1:2);});
 function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y);}
 stage.addEventListener('pointerdown',event=>{
  if(event.button!==0)return;
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});stage.setPointerCapture(event.pointerId);
  if(pointers.size===1){start={x:event.clientX,y:event.clientY,panX,panY,scale};moved=false;}
  if(pointers.size===2){pinch={distance:distance(),scale};moved=true;}
 });
 stage.addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId))return;
  pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pointers.size===2&&pinch){zoom(pinch.scale*distance()/Math.max(1,pinch.distance));return;}
  if(pointers.size!==1||!start)return;
  const dx=event.clientX-start.x,dy=event.clientY-start.y;
  if(Math.hypot(dx,dy)>6)moved=true;
  if(scale>1){panX=start.panX+dx;panY=start.panY+dy;paint();}
 });
 function endPointer(event){
  if(!pointers.has(event.pointerId))return;
  if(pointers.size===1&&start&&!pinch&&start.scale===1&&event.type==='pointerup'){
   const dx=event.clientX-start.x,dy=event.clientY-start.y;
   if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)show(index+(dx<0?1:-1));
  }
  pointers.delete(event.pointerId);
  if(!pointers.size){start=pinch=null;}else{start=null;}
 }
 stage.addEventListener('pointerup',endPointer);
 stage.addEventListener('pointercancel',endPointer);
 stage.addEventListener('click',event=>{if(event.target===stage&&!moved)viewer.close();});
 new ResizeObserver(fit).observe(stage);
}

// The main detail photograph remains keyboard accessible without changing its layout.
document.addEventListener('keydown',event=>{if(event.target.matches('[data-photo-main], [data-photo-master]')&&(event.key==='Enter'||event.key===' ')){event.preventDefault();event.target.click();}});
