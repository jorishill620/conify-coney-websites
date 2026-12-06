/* Wraps the hero's own eyebrow, headline and sub-line in a frame element; no text is added. */
(function(){
  var hero=document.querySelector('.tile--hero'),eb=hero&&hero.querySelector('.tile__eyebrow'),
      h1=hero&&hero.querySelector('.tile__name'),sub=hero&&hero.querySelector('.tile__sub');
  if(!eb||!h1||!sub)return;
  var w=document.createElement('div');w.className='bp-copy';
  hero.insertBefore(w,eb);w.appendChild(eb);w.appendChild(h1);w.appendChild(sub);
  for(var i=0;i<4;i++){var x=document.createElement('i');x.setAttribute('aria-hidden','true');w.appendChild(x)}
})();
