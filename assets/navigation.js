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
