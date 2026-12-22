document.addEventListener('click', event => { const link=event.target.closest('a[data-back]'); if (!link) return; try { const ref=new URL(document.referrer); if(ref.origin===location.origin && history.length>1) { event.preventDefault(); history.back(); } } catch {} });
document.addEventListener("play",event=>{if(event.target.tagName!=="VIDEO")return;document.querySelectorAll("video").forEach(video=>{if(video!==event.target)video.pause();});},true);

const reviewForm=document.getElementById('review-form');
if(reviewForm) reviewForm.addEventListener('submit',async event=>{
 event.preventDefault();
 const button=reviewForm.querySelector('button[type="submit"]');
 const result=document.getElementById('review-result');
 button.disabled=true;result.textContent='Отправляем отзыв…';result.className='';
 try {
  const response=await fetch(reviewForm.action,{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams(new FormData(reviewForm)),signal:AbortSignal.timeout(15000)});
  const data=await response.json();result.textContent=data.message;result.className=response.ok?'review-success':'review-error';
  if(response.ok){reviewForm.reset();button.textContent='Отзыв отправлен';}else{button.disabled=false;}
 }catch{result.textContent='Не удалось отправить отзыв. Проверьте соединение и попробуйте ещё раз.';result.className='review-error';button.disabled=false;}
});
