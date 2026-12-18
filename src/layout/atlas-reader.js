function renderGuide(){
 const en=document.documentElement.lang==='en';
 $('contents').replaceChildren();
 all('#pages>section').forEach((el,i)=>{
  const btn=document.createElement('button');btn.onclick=()=>bookPage(i);
  btn.innerHTML='<span>'+String(i+1).padStart(2,'0')+'</span>'+el.dataset[en?'en':'zh'];
  $('contents').append(btn)
 });
 $('bookPrev').textContent=en?'‹ Previous':'‹ 上一节';
 $('bookNext').textContent=en?'Next ›':'下一节 ›';
 bookPage(0)
}

