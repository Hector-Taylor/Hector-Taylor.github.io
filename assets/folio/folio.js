(()=>{
 const viewer=document.createElement('dialog');
 viewer.className='viewer';
 viewer.setAttribute('aria-label','Expanded image');
 viewer.innerHTML='<div class="media-bar"><span class="count"></span><a target="_blank" rel="noopener">Source ↗</a><button class="dismiss" autofocus>Close ×</button></div><div class="image-stage"></div><div class="media-bar"><span class="caption" aria-live="polite"></span><div class="arrows"><button aria-label="Previous image">←</button><button aria-label="Next image">→</button></div></div>';
 document.body.append(viewer);
 const stage=viewer.querySelector('.image-stage');
 const source=viewer.querySelector('a');
 let group=[],current=0;
 function show(position){
   current=(position+group.length)%group.length;
   const {image,caption,url}=group[current];
   const copy=image.cloneNode(true);
   copy.removeAttribute('style');copy.removeAttribute('onerror');
   copy.removeAttribute('loading');
   stage.replaceChildren(copy);
   viewer.querySelector('.count').textContent=(current+1)+' / '+group.length;
   viewer.querySelector('.caption').textContent=caption;
   if(url)source.href=url;
   else source.removeAttribute('href');
   source.hidden=!url;
 }
 for(const area of ['.proz-photos','.thinking']){
  const album=[];
  document.querySelectorAll(area+' figure:not(.trace-study):not(.demo)').forEach(fig=>{
    const image=fig.querySelector('img,svg');
    if(!image)return;
    const oldLink=image.closest('a');
    const caption=fig.querySelector('figcaption')?.textContent.trim().replace(/\s*↗$/,'')||image.alt||image.getAttribute('aria-label');
    const button=document.createElement('button');
    button.className='zoom-image';button.type='button';
    button.setAttribute('aria-label','Expand image, '+caption);
    button.setAttribute('aria-haspopup','dialog');
    const index=album.length;
    album.push({image,caption,url:oldLink?.href});
    (oldLink||image).replaceWith(button);button.append(image);
    button.onclick=()=>{group=album;show(index);viewer.showModal()};
  });
 }
 const change=delta=>show(current+delta);
 const [prev,next]=viewer.querySelectorAll('.arrows button');
 prev.onclick=()=>change(-1);next.onclick=()=>change(1);
 viewer.querySelector('.dismiss').onclick=stage.onclick=()=>viewer.close();
 viewer.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft')change(-1);
  if(e.key==='ArrowRight')change(1)
 });
 let touch;
 stage.addEventListener('touchstart',e=>{touch=e.touches[0].clientX},{passive:true});
 stage.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-touch;
  if(Math.abs(dx)>55){e.preventDefault();change(dx>0?-1:1)}
 },{passive:false});
})();

(()=>{
 const all=document.getElementById('all'),arms=[...document.querySelectorAll('.arm')];
 const showAll=()=>arms.every(d=>d.open);
 all.hidden=false;
 all.onclick=()=>{const open=!showAll();arms.forEach(d=>d.open=open)};
 for(const arm of arms)arm.addEventListener('toggle',()=>{all.textContent=showAll()?'Collapse all':'Expand all'});
})();

// Without JavaScript, every film remains available with native controls.
for (const group of document.querySelectorAll('.views')) {
  const buttons = [...group.querySelectorAll('button')];
  const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
  function select(active) {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', i === active);
      panels[i].hidden = i !== active;
    });
  }
  buttons.forEach((button, i) => { button.onclick = () => select(i); });
  select(0);
  group.hidden = false;
}

// A direct link opens just the requested essay.
function openEssay() {
  const essay = document.getElementById(location.hash.slice(1));
  if (!essay?.matches('details.arm')) return;
  essay.open = true;
  essay.scrollIntoView({block:'start', behavior:'instant'});
}
window.addEventListener('hashchange', openEssay);
openEssay();

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
for (const figure of document.querySelectorAll('.demo')) {
  const videos = [...figure.querySelectorAll('video')];
  const button = figure.querySelector('button');
  const essay = figure.closest('details');
  let wanted = !reducedMotion.matches;
  let inView = false;
  let revision = 0;
  videos.forEach(video => { video.controls = false; video.muted = true; });
  button.hidden = false;
  function sync() {
    const turn = ++revision;
    const play = wanted && inView && !figure.hidden && essay.open && !document.hidden;
    const action = play ? 'Pause' : 'Play';
    if (figure.classList.contains('hand-demo')) {
      button.querySelector('span').textContent = action;
      button.dataset.action = action;
      button.setAttribute('aria-label', action + ' hand demonstrations');
    } else button.textContent = action;
    for (const video of videos) {
      if (!play) video.pause();
      else video.play().catch(() => {
        if (turn !== revision) return;
        wanted = false;
        sync();
        if (videos.some(v => v.error)) {
          videos.forEach(v => v.controls = true);
          button.hidden = true;
        }
      });
    }
  }
  button.onclick = () => { wanted = !wanted; sync(); };
  if (figure.classList.contains('hand-demo')) {
    videos.forEach(video => video.addEventListener('click', () => {
      if (!video.controls) button.click();
    }));
  }
  reducedMotion.addEventListener('change', e => { wanted = !e.matches; sync(); });
  document.addEventListener('visibilitychange', sync);
  essay.addEventListener('toggle', sync);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    sync();
  }).observe(figure);
}
