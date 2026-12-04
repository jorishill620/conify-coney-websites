(function(){
  function el(t,c){var e=document.createElement(t);if(c)e.className=c;return e}
  function beams(host){
    var wrap=el('div','rc-beams');wrap.setAttribute('aria-hidden','true');
    // x offset, width, height, colour, blur, opacity, seconds
    [[-330,4,420,'#f37837',1,.55,7],[-210,16,560,'#f37837',6,.6,9],[-110,70,640,'#fcc00a',16,.55,11],[20,120,720,'#f59a1f',26,.6,13],
     [170,60,620,'#fcc00a',14,.45,10],[280,10,520,'#7d86ff',4,.75,8],[390,3,380,'#fcc00a',1,.6,6]].forEach(function(b){
      var i=el('i');['--x','--w','--h','--c','--b','--o','--t'].forEach(function(k,n){var v=b[n];i.style.setProperty(k,n===3||n===5?v:v+(n===6?'s':'px'))});wrap.appendChild(i)});
    host.insertBefore(wrap,host.firstChild);
  }
  var hero=document.querySelector('.tile--hero'),fin=document.querySelector('.final');
  if(hero){beams(hero);
    var dock=el('nav','rc-dock');dock.setAttribute('aria-label','Technologie');
    [['knime','KNIME','knime'],['diligent','Diligent One Platform','diligent'],['acl','ACL Analytics','acl-analytics'],['process','Process Science','process-science'],['evidant','Evidant','evidant'],['3rdrisk','3rdRisk','3rdrisk']].forEach(function(p){
      var a=el('a');a.href='../../'+p[2]+'.html';a.style.setProperty('--c','var(--p-'+p[0]+')');
      a.innerHTML='<svg class="glyph" aria-hidden="true"><use href="#g-'+p[0]+'"/></svg><span>'+p[1]+'</span>';dock.appendChild(a)});
    hero.appendChild(dock)}
  if(fin){fin.style.position='relative';beams(fin)}
  // product page: spotlight on its cards too
  [].forEach.call(document.querySelectorAll('.bento__card,.gallery__item,.step,.card,.included__panel,.lineup__item'),function(t){
    t.classList.add('rc-spot');
    t.addEventListener('pointermove',function(e){var r=t.getBoundingClientRect();t.style.setProperty('--mx',(e.clientX-r.left)+'px');t.style.setProperty('--my',(e.clientY-r.top)+'px')});
    t.addEventListener('pointerleave',function(){t.style.removeProperty('--mx')})});
  // cursor spotlight on the cards
  [].forEach.call(document.querySelectorAll('.tile:not(.tile--hero)'),function(t){
    t.addEventListener('pointermove',function(e){var r=t.getBoundingClientRect();t.style.setProperty('--mx',(e.clientX-r.left)+'px');t.style.setProperty('--my',(e.clientY-r.top)+'px')});
    t.addEventListener('pointerleave',function(){t.style.removeProperty('--mx')})});
})();
