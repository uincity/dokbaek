import imageSources from './image-sources.js?v=20261022-gallery-sketch';
const main = document.querySelector('#main');
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const inquiryEmail='uuincity@naver.com';
const inquirySubject='[집단적독백] 공연 초청 문의';
const inquiryBody='안녕하세요. 집단적독백 공연 초청을 문의드립니다.\n\n1. 문의자 / 단체명:\n2. 연락 가능한 이메일:\n3. 공연 희망 날짜 및 시간:\n4. 공연 장소:\n5. 행사 성격 및 예상 관객:\n6. 기타 요청사항:\n\n감사합니다.';
const inquiryMailto=`mailto:${inquiryEmail}?subject=${encodeURIComponent(inquirySubject)}&body=${encodeURIComponent(inquiryBody)}`;
let site, members, songs, concerts, memberMap, songMap, sourceMap;
let unitPerformances=[], unitError=null;
let activeTheme='default', themeToggleButton=null;
function svgEl(tag, attrs={}) {
  const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));
  return node;
}
function snowflakeIcon() {
  const svg=svgEl('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','aria-hidden':'true'});
  for(const d of ['M12 2v20','M3.34 7l17.32 10','M20.66 7L3.34 17','M9.5 4.5L12 7l2.5-2.5','M9.5 19.5L12 17l2.5 2.5']) {
    svg.append(svgEl('path',{d}));
  }
  return svg;
}
function playIcon() {
  const svg=svgEl('svg',{viewBox:'0 0 24 24',fill:'currentColor','aria-hidden':'true'});
  svg.append(svgEl('path',{d:'M7 5v14l11-7z'}));
  return svg;
}
function christmasOrnament() {
  // Minimal inline ornament keeps the seasonal accent CSP-safe and lightweight.
  const svg=svgEl('svg',{viewBox:'0 0 120 84',fill:'none',class:'season-ornament','aria-hidden':'true'});
  svg.append(
    svgEl('path',{d:'M12 8C42 26 78 28 112 10',stroke:'#1F4E3D','stroke-width':'2.2','stroke-linecap':'round'}),
    svgEl('path',{d:'M42 18l-10 12M42 18l8 14M68 22l-10 12M68 22l10 12M92 17l-8 13M92 17l10 11',stroke:'#1F4E3D','stroke-width':'1.8','stroke-linecap':'round'}),
    svgEl('line',{x1:'68',y1:'22',x2:'68',y2:'42',stroke:'#9E7B3B','stroke-width':'1.5'}),
    svgEl('circle',{cx:'68',cy:'54',r:'13',fill:'#9B2C2C',stroke:'#9E7B3B','stroke-width':'1.8'}),
    svgEl('path',{d:'M63 49a6 6 0 0 1 6-2',stroke:'#FFFCF7','stroke-width':'1.5','stroke-linecap':'round',opacity:'.7'}),
    svgEl('line',{x1:'94',y1:'16',x2:'94',y2:'34',stroke:'#9E7B3B','stroke-width':'1.4'}),
    svgEl('path',{d:'M94 34l3.2 7 7.6.8-5.7 5.2 1.5 7.5-6.6-3.8-6.6 3.8 1.5-7.5-5.7-5.2 7.6-.8z',fill:'#9E7B3B'}),
    svgEl('circle',{cx:'42',cy:'22',r:'3.5',fill:'#9B2C2C'}),
    svgEl('circle',{cx:'37',cy:'25',r:'2.8',fill:'#9B2C2C'})
  );
  return svg;
}
function applyTheme(theme) {
  activeTheme=theme==='christmas'?'christmas':'default';
  if(activeTheme==='christmas')document.documentElement.dataset.theme='christmas';
  else delete document.documentElement.dataset.theme;
  if(themeToggleButton) {
    const isChristmas=activeTheme==='christmas';
    themeToggleButton.setAttribute('aria-pressed',String(isChristmas));
    themeToggleButton.replaceChildren(snowflakeIcon(),el('span',isChristmas?'크리스마스 테마 끄기':'크리스마스 테마 켜기'));
  }
}
function initSeasonDecor() {
  if(document.querySelector('.snow-layer'))return;
  const layer=el('div',null,'snow-layer');
  layer.setAttribute('aria-hidden','true');
  for(let i=0;i<10;i++)layer.append(el('span',null,'snowflake'));
  document.body.append(layer);
}
function initThemeToggle() {
  const footer=document.querySelector('.site-footer');
  const links=document.querySelector('#footer-links');
  if(!footer || !links)return;
  const controls=el('div',null,'footer-controls');
  links.before(controls);
  controls.append(links);
  themeToggleButton=el('button',null,'theme-toggle');
  themeToggleButton.type='button';
  themeToggleButton.addEventListener('click',()=>applyTheme(activeTheme==='christmas'?'default':'christmas'));
  controls.append(themeToggleButton);
  applyTheme(activeTheme);
}
const evidenceLabels = {confirmed:'', planned:'진행 계획', program:'인쇄 프로그램'};
function evidenceText(entry) {
  return [evidenceLabels[entry.evidenceStatus], entry.isEncore ? '앵콜' : ''].filter(Boolean).join(' · ');
}

// All text from JSON, queries and hashes enters the DOM as text, never HTML.
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function add(parent, ...nodes) { parent.append(...nodes.filter(Boolean)); return parent; }
function link(text, href, className) { const a = el('a', text, className); a.href = href; return a; }
function external(text, url) {
  const a = link(text, url); a.target = '_blank'; a.rel = 'noopener noreferrer';
  a.setAttribute('aria-label', `${text} (새 창)`); return a;
}
function venueLink(venue) {
  const maps={'고덕우갤러리':'https://naver.me/xMni5Yd6','꿈꾸는공작소':'https://naver.me/xMni5Yd6'};
  const url=maps[(venue || '').replace(/\s/g,'')];
  if(!url)return el('span',venue || '장소 확인 중');
  const a=external(venue,url);a.className='venue-link';
  const logo=el('img',null,'venue-map-logo');
  logo.src='./image/navermap.webp';logo.alt='';logo.width=20;logo.height=20;
  a.prepend(logo);
  a.setAttribute('aria-label',`${venue} 네이버지도 (새 창)`);return a;
}
function pill(text, color='') { return el('span',text,`pill ${color}`); }
function safeMedia(path) {
  const reviewedPosters=new Set(['2026/포스터/포스터_수녀원 음악회(20261108)_5.png','2026/포스터/포스터_노을음악회_20261024.jpg']);
  return typeof path === 'string' && (/^(image|public-media)\//.test(path) || reviewedPosters.has(path)) && !path.split('/').includes('..') && !/[\\?#]/.test(path);
}
function image(path, alt, className='', eager=false, fullResolution=false) {
  const wrap = el('span',null,`image-wrap ${className}`);
  const fallback = () => { wrap.replaceChildren(el('span', '이미지 준비 중', 'image-placeholder')); };
  if (!safeMedia(path)) { fallback(); return wrap; }
  const img = el('img'); img.alt = alt; img.loading = eager ? 'eager' : 'lazy'; img.decoding = 'async';
  img.dataset.originalSrc=path;
  const info=imageSources[path];
  if(info){img.width=info.width;img.height=info.height;}
  if(eager && !fullResolution)img.fetchPriority='high';
  img.addEventListener('error',fallback,{once:true});
  if(info && !fullResolution){
    img.sizes=className==='credit-avatar' ? '68px' : className==='member-profile-avatar' ? '168px' : className==='video-card-img' || className==='video-card-img is-poster' ? '120px' : className==='rehearsal-thumb-img' ? '(min-width:680px) 280px, calc(100vw - 40px)' : className==='concert-strip-thumb' ? '(min-width:900px) 260px, 44vw' : className==='print-image' ? '(min-width:768px) 240px, 45vw' : className==='group-art' ? '(min-width:1200px) 1120px, calc(100vw - 40px)' : className==='video-showcase-thumb' || className==='video-showcase-thumb is-poster' ? '(min-width:1024px) 320px, (min-width:600px) 46vw, calc(100vw - 40px)' : className==='year-highlight-thumb' ? '(min-width:820px) 520px, calc(100vw - 40px)' : page==='members' ? '(min-width:1000px) 160px, (min-width:431px) 28vw, 42vw' : eager ? '(min-width:1200px) 1120px, calc(100vw - 40px)' : 'auto, (min-width:1200px) 1120px, calc(100vw - 40px)';
    img.srcset=info.variants.map(([src,width])=>`${src} ${width}w`).join(', ');
    img.src=info.variants.at(-1)[0];
  }else img.src=path.split('/').map(encodeURIComponent).join('/');
  wrap.append(img); return wrap;
}
function dateText(c) {
  if (!c.date) return '날짜 확인 중';
  const [year,month,day] = c.date.split('-').map(Number);
  const weekday=c.datePrecision==='day' ? `(${['일','월','화','수','목','금','토'][new Date(Date.UTC(year,month-1,day)).getUTCDay()]})` : '';
  return `${year}년 ${month}월${c.datePrecision === 'day' ? ` ${day}일${weekday}` : ''}${c.time ? ` · ${c.time}` : ''}`;
}
function concertLink(c, entry=null) { return `archive.html?year=${c.year}#${entry?.id || c.id}`; }
function concertDetailLink(c) { return `concert.html?year=${c.year}&id=${encodeURIComponent(c.id)}`; }
function performancePhotos(c) {
  if(c.visibility!=='public' || c.mediaVisibility!=='reviewed-only')return [];
  const seen=new Set();
  return (c.media || []).map((m,index)=>({m,index})).filter(({m})=>{
    if(m.usage!=='performance-photo' || m.type!=='image' || m.reviewed!==true ||
       (m.visibility && m.visibility!=='public') || !safeMedia(m.path) || !m.alt?.trim() || seen.has(m.path))return false;
    seen.add(m.path);return true;
  }).sort((a,b)=>(Number.isFinite(a.m.order)?a.m.order:a.index+1)-(Number.isFinite(b.m.order)?b.m.order:b.index+1) || a.index-b.index).map(({m})=>m);
}
function photoEssayLink(c) {
  if(c.status!=='completed' || c.visibility!=='public')return null;
  const photos=performancePhotos(c);
  return link(`그날의 사진과 이야기${photos.length?` · 사진 ${photos.length}장`:''} ↗`,concertDetailLink(c),'photo-essay-link');
}
function ordered(list) { return [...list].sort((a,b)=>(a.date || '').localeCompare(b.date || '') || a.id.localeCompare(b.id)); }
function occurrences(songId, list=concerts) {
  return ordered(list).flatMap(c=>c.setlist.filter(e=>e.kind==='song' && e.songId===songId).map(e=>({c,e})));
}
function memberRepertoireIds(list=concerts) {
  return new Set(list.flatMap(c=>c.setlist.filter(e=>e.kind==='song' && e.songId && e.credits?.length).map(e=>e.songId)));
}
function stats(list, showNotes=true, useMemberRepertoire=false) {
  const complete = list.filter(c=>concertStatus(c)==='completed').length;
  const upcoming = list.filter(c=>concertStatus(c)==='scheduled').length;
  const songCount = useMemberRepertoire
    ? memberRepertoireIds(list).size
    : new Set(list.flatMap(c=>c.setlist.filter(e=>e.kind==='song' && e.songId && e.evidenceStatus==='confirmed').map(e=>e.songId))).size;
  const box = el('div',null,'stats');
  const songNote=useMemberRepertoire ? '멤버 참여곡 기준' : '계획·이벤트 제외';
  for (const [n,label,note] of [[complete,'기록된 공연','공연 기록 기준'],[upcoming,'예정 공연','완료 기록과 별도'],[songCount,'연주 곡',songNote]]) {
    box.append(add(el('div',null,'stat'),el('b',n),el('span',label),showNotes ? el('small',note) : null));
  }
  return box;
}
function heading(title, eyebrow, description, phrase=null) {
  const hero = el('section',null,'hero');
  hero.append(el('p',eyebrow,'eyebrow'));
  if (phrase) {
    const line = el('div',null,'manuscript'); line.setAttribute('aria-label',phrase);
    for (const char of phrase) { const cell = el('span',char === ' ' ? '\u00a0' : char); cell.setAttribute('aria-hidden','true'); cell.style.setProperty('--i',line.childElementCount); line.append(cell); }
    hero.append(line);
  }
  add(hero,el('h1',title),el('p',description,'lede')); return hero;
}
function section(title, more=null) {
  const s=el('section',null,'section'); add(s,add(el('div',null,'section-head'),el('h2',title),more)); return s;
}
function sources(ids) { return (ids || []).map(id=>sourceMap.get(id)?.label).filter(Boolean).join(' · '); }
function disclosure(label, className='') {
  const d=el('details',null,className);d.append(el('summary',label));return d;
}
function songInformation(song) {
  const info=el('div',null,'song-information');
  if(song.artistCredit || song.composer)info.append(el('p',`작곡가(가수) · ${song.artistCredit || song.composer}`,'composer'));
  if(song.genre)info.append(el('p',`장르 · ${song.genre}`,'song-genre'));
  if(song.note)info.append(el('p',song.note,'song-description'));
  const ids=[...new Set(['artistCredit','genre','note'].flatMap(field=>song.fieldEvidence?.[field]?.sourceIds || []))];
  if(ids.length)info.append(el('p',`곡 정보 · ${sources(ids)}`,'source-note'));
  return info;
}
// These original portraits were visually checked; other artwork stays uncropped.
const facePortraits=new Set(['매니저(열심남).png','로나짱.png','베리짱.png','베키짱(기타).png','유니뀨짱.png','쿠르짱.png','세뉴짱.png'].map(n=>'image/'+n));
function memberName(member) { return member.displayName || member.nickname; }
function memberLink(member, text='', className='') {
  return member.showInIntroduction===false
    ? el('span',text,className)
    : link(text,`members.html#${member.id}`,className);
}
function credits(entry) {
  const box = el('div',null,'credits');
  const grouped=new Map();
  for (const credit of entry.credits || []) {
    const member = memberMap.get(credit.memberId);
    if (!member) continue;
    if(!grouped.has(member.id))grouped.set(member.id,{member,roles:new Set()});
    grouped.get(member.id).roles.add(credit.role);
  }
  for(const {member,roles} of grouped.values()) {
    const a = memberLink(member,'','credit');
    const avatar=image(member.avatar,'','credit-avatar');
    if(facePortraits.has(member.avatar)){avatar.classList.add('face-crop');avatar.dataset.memberId=member.id;}
    add(a,avatar,add(el('span',null,'credit-text'),el('strong',memberName(member)),el('span',[...roles].join(' · '))));box.append(a);
  }
  for(const guest of entry.guestCredits || []) {
    box.append(add(el('span',null,'credit'),add(el('span',null,'credit-text'),el('strong',guest.name),el('span',guest.role))));
  }
  if (!box.childElementCount || entry.creditsStatus !== 'confirmed') box.append(el('small',`${entry.formats?.includes('합주') ? '합주 · 참여 멤버' : '연주자'} 확인 중`));
  return box;
}
const dialog=document.querySelector('#media-dialog');
let returnFocus=null;
function openDialog(title,content,trigger) {
  returnFocus=trigger; document.querySelector('#media-title').textContent=title;
  document.querySelector('#media-content').replaceChildren(content); dialog.showModal();
}
document.querySelector('#close-dialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{ document.querySelector('#media-content').replaceChildren(); dialog.classList.remove('photo-dialog'); (returnFocus?.isConnected?returnFocus:main)?.focus(); });
dialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab')return;
  const focusable=[...dialog.querySelectorAll('button, a[href], input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])')].filter(node=>!node.disabled && node.getClientRects().length);
  const first=focusable[0], last=focusable.at(-1);
  if(!first){event.preventDefault();return;}
  if(event.shiftKey && document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey && document.activeElement===last){event.preventDefault();first.focus();}
});
dialog.addEventListener('click',event=>{ if(event.target===dialog) { const r=dialog.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) dialog.close(); } });
function parseYoutubeInfo(videoUrl) {
  if (!videoUrl) return null;
  let url;
  try { url=new URL(videoUrl); } catch { return null; }
  let id=null;
  if (url.hostname==='youtu.be') id=url.pathname.slice(1);
  if (['www.youtube.com','youtube.com'].includes(url.hostname)) id=url.searchParams.get('v');
  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const rawStart=url.searchParams.get('t') || url.searchParams.get('start');
  const startSeconds=rawStart && /^\d+s?$/.test(rawStart) ? parseInt(rawStart,10) : 0;
  const startLabel=startSeconds>0 ? `${Math.floor(startSeconds/60)}:${String(startSeconds%60).padStart(2,'0')}부터` : '';
  return {id,startSeconds,startLabel,url:videoUrl};
}
function openYoutubeDialog(info, title, trigger) {
  const frame=el('iframe');
  frame.src=`https://www.youtube-nocookie.com/embed/${info.id}${info.startSeconds>0?`?start=${info.startSeconds}`:''}`;
  frame.title=`${title} · 집단적독백 공연 영상`;
  frame.allow='fullscreen';
  frame.referrerPolicy='strict-origin-when-cross-origin';
  openDialog(title || '공연 영상',frame,trigger);
}
function video(entry, concert=null) {
  const info=parseYoutubeInfo(entry.videoUrl);
  if (!info) return null;
  const title=entry.title || songMap.get(entry.songId)?.title || entry.originalTitle || '공연';
  const thumbInfo=concert ? concertThumbInfo(concert) : null;
  const card=el('div',null,'video-card');
  // Compact local-artwork bar avoids external thumbnail requests blocked by CSP.
  const trigger=el('button',null,'video-card-thumb');trigger.type='button';
  trigger.setAttribute('aria-label',`${title} · 공연 영상 보기`);
  if(thumbInfo) {
    trigger.append(image(thumbInfo.path,`${title} 공연 이미지`,`video-card-img${thumbInfo.fit==='contain'?' is-poster':''}`));
  } else {
    trigger.append(add(el('span',null,'video-card-img is-typographic'),el('small',concert?.no?`NO.${concert.no}`:'LIVE'),el('strong','영상')));
  }
  const play=el('span',null,'video-play-badge is-sm');play.append(playIcon());
  trigger.append(play);
  trigger.addEventListener('click',()=>openYoutubeDialog(info,title,trigger));
  const body=el('div',null,'video-card-body');
  const meta=add(el('div',null,'video-card-meta'),el('strong','공연 영상'),info.startLabel?el('span',info.startLabel,'video-start-tag'):null);
  const actions=el('div',null,'video-card-actions');
  const b=el('button','공연 영상 보기','button video-button');b.type='button';
  b.addEventListener('click',()=>openYoutubeDialog(info,title,b));
  const ext=external('YouTube에서 보기 ↗',info.url);ext.className='video-card-ext';
  add(actions,b,ext);
  add(body,meta,actions);
  add(card,trigger,body);
  return card;
}
function preview(c) {
  const card=el('article',null,'concert-preview');
  const a=link('',concertLink(c),'preview-main');
  const notice=concertNotice(c);
  add(a,el('p',dateText(c),'preview-date'),pill(notice || '종료 공연',notice?'red':''),el('h3',c.title));
  add(card,a,add(el('p'),venueLink(c.venue)),el('small',c.story));return card;
}
function unitParticipants(event) {
  return [...new Map(event.songs.flatMap(song=>song.performers).map(p=>[p.member_id,p])).values()];
}
// Adapt the single small-stage source to the shared concert/history views.
function unitConcert(event) {
  const id=`unit-${event.id}`;
  const credits=people=>people.flatMap(p=>p.roles.map(role=>({memberId:p.member_id,role})));
  return {
    id,unitEventId:event.id,shortLabel:event.source_category || event.title,year:Number(event.date.slice(0,4)),no:null,
    date:event.date,datePrecision:'day',time:null,title:event.title,venue:event.venue,
    story:event.description || '멤버들이 함께한 작은 무대의 기록입니다.',
    status:event.status,visibility:'public',mediaVisibility:'reviewed-only',
    participants:credits(event.songs.flatMap(song=>song.performers)).filter((p,i,list)=>list.findIndex(other=>other.memberId===p.memberId && other.role===p.role)===i),
    setlist:event.songs.map(song=>({
      id:`${id}-song-${song.order}`,order:song.order,kind:'song',songId:song.song_id,
      title:song.title,originalTitle:song.source_title,formats:song.formats || [],
      evidenceStatus:event.status==='completed'?'confirmed':'planned',isEncore:false,
      credits:credits(song.performers),creditsStatus:'confirmed',guestCredits:[],
      videoUrl:song.videoUrl || null,sourceIds:['unit-performance-list'],additionalEvents:[]
    })),
    media:(event.media || []).map(m=>m.type==='image' && m.usage==='sketch'
      ? {...m,usage:'performance-photo',alt:m.label}:m),
    moments:[],notes:event.notes?[event.notes]:[],sourceIds:['unit-performance-list']
  };
}
// Small stages use editorial status only, even after the scheduled date passes.
function unitSchedule(list) {
  return {
    upcoming:ordered(list.filter(event=>event.status==='scheduled')),
    past:ordered(list.filter(event=>event.status==='completed')).reverse()
  };
}
function checkUnitData(events) {
  if(!Array.isArray(events))throw new Error('작은 무대 자료는 행사 목록이어야 합니다.');
  const ids=new Set();
  for(const event of events) {
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.id) || ids.has(event.id) ||
       !['scheduled','completed'].includes(event.status) || !/^\d{4}-\d{2}-\d{2}$/.test(event.date) ||
       !event.title?.trim() || !event.venue?.trim() || !Array.isArray(event.songs) || !event.songs.length)
      throw new Error('작은 무대 행사 정보가 올바르지 않습니다.');
    ids.add(event.id);
    for(const song of event.songs) {
      if(!song.title?.trim() || !Array.isArray(song.performers) || !song.performers.length ||
         song.performers.some(p=>!memberMap.has(p.member_id) || !p.name?.trim() || !Array.isArray(p.roles) || !p.roles.length || p.roles.some(role=>!role?.trim())))
        throw new Error(`작은 무대 프로그램 정보가 올바르지 않습니다 (${event.id}).`);
    }
  }
  return events;
}
function unitLoadNotice() {
  const box=el('div',null,'notice unit-error');box.setAttribute('role','alert');
  return add(box,el('p','작은 무대 기록을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.'),link('다시 열기',location.href,'button'));
}
function unitMediaImage(media) {
  // Use the supplied original; width/height reserve its uncropped aspect ratio.
  const art=image(media.path,media.label,'unit-media-image',false,true);
  const img=art.querySelector('img');
  if(media.width && media.height) {
    art.style.aspectRatio=`${media.width} / ${media.height}`;
    if(img){img.width=media.width;img.height=media.height;}
  }
  return art;
}
function unitMedia(event) {
  const approved=(event.media || []).filter(media=>media.reviewed===true && safeMedia(media.path));
  if(!approved.length)return null;
  const poster=approved.length===1 && approved[0].usage==='poster';
  const box=el('div',null,`unit-media${poster?' unit-poster':''}`);
  const posters=approved.filter(media=>media.usage==='poster');
  const sketches=approved.filter(media=>media.usage!=='poster');
  if(posters.length && sketches.some(media=>media.usage==='sketch')) {
    box.classList.add('unit-media-mixed');
    const sketchGallery=unitMedia({...event,media:sketches});
    const posterGallery=unitMedia({...event,media:posters});
    posterGallery.prepend(el('h4','공연 포스터','unit-media-heading'));
    return add(box,sketchGallery,posterGallery);
  }
  if(approved.some(media=>media.usage==='sketch'))box.append(el('h4','현장 스케치','unit-media-heading'));
  const gallery=el('div',null,'unit-media-grid');
  for(const media of approved) {
    if(media.type==='image') {
      const button=el('button',null,'unit-media-button');button.type='button';
      button.setAttribute('aria-label',`${media.label} 크게 보기`);button.setAttribute('aria-haspopup','dialog');
      const art=unitMediaImage(media);
      add(button,art,el('span','크게 보기 ↗','unit-media-caption'));
      art.querySelector('img')?.addEventListener('error',()=>{
        button.disabled=true;
        button.querySelector('.unit-media-caption').textContent='이미지를 불러오지 못했습니다.';
      },{once:true});
      button.addEventListener('click',()=>openDialog(media.label,unitMediaImage(media),button));
      gallery.append(button);
    }
    if(media.type==='video') {
      const player=el('video');player.controls=true;player.preload='none';player.src=media.path;player.setAttribute('aria-label',media.label);gallery.append(player);
    }
  }
  box.append(gallery);return box;
}
const UNIT_TYPE_LABELS={wedding:'결혼축가',outreach:'병원 · 나눔 음악회',other:'작은 무대'};
function unitTypeLabel(type) { return UNIT_TYPE_LABELS[type] || '작은 무대'; }
function unitCard(event, compact=false) {
  const card=el('article',null,`unit-card${compact?' unit-compact':''}`);
  card.dataset.unitId=event.id;
  card.dataset.unitType=event.type || 'other';
  if(!compact)card.id=event.id;
  const [year,month,day]=event.date.split('-');
  const stamp=el('time',null,'unit-date');stamp.dateTime=event.date;
  stamp.setAttribute('aria-label',`${year}년 ${Number(month)}월 ${Number(day)}일`);
  add(stamp,el('span',`${Number(month)}월`),el('strong',Number(day)),el('small',year));
  const body=el('div',null,'unit-copy');
  const title=el('h3');title.append(compact?link(event.title,`unit.html#${event.id}`):document.createTextNode(event.title));
  const participants=unitParticipants(event);
  const statusRow=add(el('div',null,'unit-status-row'),
    pill(event.status==='scheduled'?'공연 예정':'공연 완료',event.status==='scheduled'?'red':''),
    !compact?el('span',unitTypeLabel(event.type),'unit-type-badge'):null);
  add(body,statusRow,title,el('p',event.venue,'unit-venue'));
  if(event.description && !compact)body.append(el('p',event.description,'unit-description'));
  if(!compact && event.status==='scheduled')body.append(el('p','함께 나눌 음악을 준비하고 있습니다.','unit-description'));
  const names=el('ul',null,'unit-members');names.setAttribute('aria-label','참여 멤버');
  for(const person of participants) {
    const member=memberMap.get(person.member_id);
    names.append(add(el('li'),memberLink(member,memberName(member))));
  }
  const eventVideos=!compact?event.songs.map(s=>({song:s,info:parseYoutubeInfo(s.videoUrl)})).filter(x=>x.info):[];
  const countText=`${participants.length}명 참여 · ${event.songs.length}곡${eventVideos.length?` · 영상 ${eventVideos.length}편`:''}`;
  add(body,el('p',countText,'unit-count'),names);
  if(compact)body.append(el('p',event.songs.map(song=>song.title).join(' · '),'unit-song-preview'));
  else {
    const summary=el('p',event.songs.map(song=>song.title).join(' · '),'unit-song-preview');
    // Surface direct video playback & archive link right on the card without extra clicks.
    const quickActions=el('div',null,'unit-quick-actions');
    if(eventVideos.length) {
      const first=eventVideos[0];
      const vBtn=el('button',`연주 영상 보기${first.info.startLabel?` · ${first.info.startLabel}`:''}`,'button primary unit-video-cta');
      vBtn.type='button';
      vBtn.addEventListener('click',()=>openYoutubeDialog(first.info,first.song.title,vBtn));
      quickActions.append(vBtn);
    }
    quickActions.append(link(`${year} 아카이브에서 보기 ↗`,`archive.html?year=${year}#unit-${event.id}`,'unit-archive-link'));
    const detail=disclosure(`프로그램 자세히 보기 (${event.songs.length}곡)`,'unit-program');
    const list=el('ol');
    for(const song of [...event.songs].sort((a,b)=>a.order-b.order)) {
      const item=el('li');
      const songTitle=el('h4');songTitle.append(song.song_id && songMap.has(song.song_id)?link(song.title,`repertoire.html#${song.song_id}`):document.createTextNode(song.title));
      item.append(songTitle);
      if(song.formats.length)item.append(el('small',song.formats.join(' · '),'unit-format'));
      const players=el('ul',null,'unit-performers');
      for(const person of song.performers) {
        const member=memberMap.get(person.member_id);
        players.append(add(el('li'),memberLink(member,memberName(member)),el('span',person.roles.join(' · '))));
      }
      item.append(players);
      const adaptedConcert=concerts.find(c=>c.unitEventId===event.id) || unitConcert(event);
      const v=video({videoUrl:song.videoUrl,title:song.title,songId:song.song_id,originalTitle:song.source_title},adaptedConcert);
      if(v)item.append(v);
      list.append(item);
    }
    detail.append(list);add(body,summary,quickActions,detail);
  }
  add(card,stamp,body);
  if(!compact) {
    const media=unitMedia(event);
    if(media?.classList.contains('unit-poster'))card.classList.add('unit-has-poster');
    if(media?.classList.contains('unit-media-mixed') || event.description)card.classList.add('unit-featured');
    add(card,media);
  }
  return card;
}
function unitHomePreview() {
  const preview=section('독백의 작은 무대',link('작은 무대 전체 보기 ↗','unit.html'));preview.id='small-stages';
  preview.append(el('p','때로는 둘이서, 때로는 함께.','unit-intro'));
  if(unitError)preview.append(unitLoadNotice());
  else {
    const schedule=unitSchedule(unitPerformances);
    const selected=schedule.upcoming.length?[schedule.upcoming[0],...(schedule.past.length?[schedule.past[0]]:schedule.upcoming.slice(1,2))]:schedule.past.slice(0,2);
    if(!selected.length)return null;
    preview.append(add(el('div',null,'unit-grid'),...selected.map(event=>unitCard(event,true))));
  }
  return preview;
}
function unitPage() {
  const hero=heading('독백의 작은 무대','SMALL STAGES · UNIT SESSIONS','때로는 둘이서, 때로는 함께.');hero.classList.add('unit-hero');
  hero.append(el('p','결혼식의 축복을 전하는 노래부터 누군가의 하루를 위로하는 작은 음악회까지. 멤버들이 다양한 조합으로 만들어가는 음악의 순간을 기록합니다. 작은 무대도 공연 아카이브와 참여 멤버의 공연이력에 함께 남깁니다.','unit-hero-copy'));
  main.append(hero);
  if(unitError){main.append(unitLoadNotice());return;}
  const schedule=unitSchedule(unitPerformances);
  // Summary stats strip matching the site's recap pattern
  const completed=schedule.past;
  const totalSongs=completed.reduce((sum,e)=>sum+e.songs.length,0);
  const totalVideos=completed.reduce((sum,e)=>sum+e.songs.filter(s=>Boolean(parseYoutubeInfo(s.videoUrl))).length,0);
  const totalMedia=completed.reduce((sum,e)=>sum+(e.media || []).filter(m=>m.reviewed===true && safeMedia(m.path)).length,0);
  const statsGrid=el('div',null,'archive-stats-grid cols-4 unit-stats-grid');
  for(const [val,label,note] of [
    [`${completed.length}회`,'완료된 작은 무대','결혼축가 · 음악회'],
    [`${totalSongs}곡`,'함께한 곡','프로그램 기준'],
    [`${totalVideos}편`,'연결된 영상','바로 재생 가능'],
    [`${totalMedia}장`,'현장 스케치 · 포스터','공개 자료 기준']
  ]) {
    statsGrid.append(add(el('div',null,'member-stat-card'),el('b',val),el('span',label),el('small',note)));
  }
  main.append(statsGrid);
  // Show upcoming stages first only when scheduled; otherwise prioritize completed stages.
  const upcomingSection=section('예정된 작은 무대');upcomingSection.id='unit-upcoming';
  if(schedule.upcoming.length) {
    upcomingSection.append(add(el('div',null,'unit-grid'),...schedule.upcoming.map(event=>unitCard(event))));
    main.append(upcomingSection);
  }
  const pastSection=section('지나온 작은 무대');pastSection.id='unit-past';
  if(schedule.past.length) {
    const types=[...new Set(schedule.past.map(e=>e.type || 'other'))];
    const grid=add(el('div',null,'unit-grid'),...schedule.past.map(event=>unitCard(event)));
    if(types.length>1) {
      const filterBar=el('div',null,'rep-genre-chips unit-filter-chips');
      filterBar.setAttribute('role','group');filterBar.setAttribute('aria-label','작은 무대 유형 필터');
      const btns=[];
      const applyFilter=target=>{
        btns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===target)));
        grid.querySelectorAll('.unit-card').forEach(card=>{
          card.hidden=Boolean(target) && card.dataset.unitType!==target;
        });
      };
      for(const [val,label] of [['',`전체 (${schedule.past.length})`],...types.map(t=>[t,`${unitTypeLabel(t)} (${schedule.past.filter(e=>(e.type||'other')===t).length})`])]) {
        const b=el('button',label,'rep-genre-chip');b.type='button';b.dataset.type=val;
        b.addEventListener('click',()=>applyFilter(val));
        btns.push(b);filterBar.append(b);
      }
      applyFilter('');
      pastSection.append(filterBar);
    }
    pastSection.append(grid);
  } else {
    pastSection.append(el('p','작은 무대의 기록을 차곡차곡 모읍니다.','empty-state'));
  }
  main.append(pastSection);
  if(!schedule.upcoming.length) {
    upcomingSection.classList.add('unit-upcoming-compact');
    upcomingSection.append(add(el('div',null,'unit-invite-card'),
      el('p','새로운 작은 무대를 준비하면 이곳에서 전하겠습니다. 결혼축가나 작은 음악회 초청을 고민 중이시라면 언제든 문의해 주세요.'),
      link('공연 초청 문의하기 ↗','index.html#performance-inquiry','button')));
    main.append(upcomingSection);
  }
}
function performanceInquiry() {
  const card=el('section',null,'performance-inquiry');card.id='performance-inquiry';
  const title=el('h2','집단적독백을 초대하고 싶으신가요?');title.id='inquiry-title';
  card.setAttribute('aria-labelledby',title.id);
  add(card,el('p','공연 초청 및 문의','eyebrow'),title,
    el('p','집단적독백은 음악을 함께 나누는 즐거움을 소중하게 생각하는 아마추어 기타 밴드입니다. 기본적으로 무료 공연을 지향하며, 작은 음악회부터 지역 행사, 문화공간의 공연까지 다양한 무대를 함께하고 싶습니다. 공연 초청이나 협업 제안은 이메일로 문의해주세요. 일정과 공연 내용은 사전 협의를 통해 결정합니다.'),
    el('p','담당 · 집단적독백 매니저','inquiry-manager'));
  const controls=el('div',null,'inquiry-controls');
  const send=link('공연 문의 이메일 보내기',inquiryMailto,'button primary inquiry-send');
  const label=el('label','문의 이메일');label.htmlFor='inquiry-address';
  const address=el('input');address.id='inquiry-address';address.type='text';address.readOnly=true;address.value=inquiryEmail;
  address.setAttribute('aria-describedby','inquiry-status');label.append(address);
  const copy=el('button','이메일 주소 복사','button inquiry-copy');copy.type='button';
  const status=el('p','','inquiry-status');status.id='inquiry-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');
  copy.addEventListener('click',async()=>{
    copy.disabled=true;status.textContent='';
    try {
      await navigator.clipboard.writeText(inquiryEmail);
      status.textContent='이메일 주소를 복사했습니다.';
    } catch {
      status.textContent='자동 복사를 사용할 수 없습니다. 위 이메일 주소를 직접 선택해 복사해주세요.';
      address.focus();address.select();
    } finally {copy.disabled=false;}
  });
  add(controls,send,label,copy);add(card,controls,status,
    el('p','버튼을 누르면 기본 메일 앱에서 편지를 작성합니다. 발송은 메일 앱에서 직접 진행해주세요.','source-note'));
  return card;
}
function homeVideoShowcase() {
  // Local approved artwork avoids external thumbnail requests blocked by CSP.
  const picks=[
    {concertId:'2026-10-18-gallery',songId:'gently-by-your-side',thumb:'public-media/2026-10-18-gallery/sketch-04.webp',meta:'2026.10.18 · 고덕우 갤러리'},
    {concertId:'2026-10-18-gallery',songId:'melodia-noite',thumb:'public-media/2026-10-18-gallery/sketch-05.webp',meta:'2026.10.18 · 고덕우 갤러리'},
    {concertId:'2026-10-18-gallery',songId:'angae',thumb:'public-media/2026-10-18-gallery/sketch-06.webp',meta:'2026.10.18 · 고덕우 갤러리'},
    {concertId:'unit-sunset-20261024',songId:'ijeoya',thumb:'image/노을음악회1.png',meta:'2026.10.24 · 작은 무대 노을음악회'}
  ];
  const cards=[];
  for(const pick of picks) {
    const concert=concerts.find(c=>c.id===pick.concertId);
    const entry=concert?.setlist.find(e=>e.songId===pick.songId && e.videoUrl);
    const info=parseYoutubeInfo(entry?.videoUrl);
    if(!concert || !entry || !info)continue;
    const title=entry.title || songMap.get(entry.songId)?.title || entry.originalTitle;
    const performers=[...new Set((entry.credits || []).map(cr=>memberMap.get(cr.memberId)).filter(Boolean).map(memberName))].join(' · ');
    const card=el('article',null,'video-showcase-card');
    const trigger=el('button',null,'video-showcase-trigger');trigger.type='button';
    trigger.setAttribute('aria-label',`${title} 공연 영상 재생`);
    const thumb=image(pick.thumb,`${title} 현장 스케치`,'video-showcase-thumb');
    const play=el('span',null,'video-play-badge');play.append(playIcon());
    add(trigger,thumb,play,info.startLabel?el('span',info.startLabel,'video-time-badge'):null);
    trigger.addEventListener('click',()=>openYoutubeDialog(info,title,trigger));
    const body=el('div',null,'video-showcase-body');
    const actions=el('div',null,'video-showcase-actions');
    const watch=el('button','영상 재생','');watch.type='button';
    watch.addEventListener('click',()=>openYoutubeDialog(info,title,watch));
    add(actions,watch,external('YouTube ↗',info.url));
    add(body,el('span',pick.meta,'video-showcase-meta'),el('h3',title),performers?el('small',performers):null,actions);
    add(card,trigger,body);cards.push(card);
  }
  if(!cards.length)return null;
  const s=section('영상으로 다시 보는 무대',link('공연 영상 전체 보기 ↗','archive.html?year=2026'));
  s.id='video-highlights';
  s.append(add(el('div',null,'video-showcase-grid'),...cards));
  return s;
}
function homeRecapStrip() {
  const regularDone=concerts.filter(c=>!c.unitEventId && concertStatus(c)==='completed');
  const unitDone=unitPerformances.filter(e=>e.status==='completed');
  const videoCount=concerts.reduce((sum,c)=>sum+c.setlist.filter(e=>Boolean(parseYoutubeInfo(e.videoUrl))).length,0);
  const songCount=memberRepertoireIds(concerts).size;
  const s=section('한눈에 보는 기록');s.id='year-recap';
  const grid=el('div',null,'home-recap');
  const latestYear=regularDone.map(c=>c.year).sort((a,b)=>b-a)[0] || site.years[0].year;
  const items=[
    [`${regularDone.length}회`,'완료된 정규 공연','2025~2026 공식 무대',`archive.html?year=${latestYear}`],
    [`${unitDone.length}회`,'독백의 작은 무대','결혼축가 · 병원 음악회','unit.html'],
    [`${videoCount}편`,'연결된 공연 영상','바로 꺼내 보는 라이브','#video-highlights'],
    [`${songCount}곡`,'함께한 레퍼토리','멤버 참여곡 기준','repertoire.html']
  ];
  for(const [value,label,note,href] of items) {
    grid.append(add(link('',href,'recap-card'),el('b',value),el('span',label),el('small',note)));
  }
  s.append(grid);
  return s;
}
function home() {
  const hero=heading('기타로 만나, 함께 웃고, 무대에서 만납니다.','DOKBAEK · ACOUSTIC CLUB','익숙한 노래부터 재즈와 영화음악, 작은 소품곡까지. 클래식 기타로 함께 음악을 즐기는 사람들, 집단적독백입니다.');
  hero.classList.add('home-hero');
  const badge=el('p',null,'season-badge');
  add(badge,snowflakeIcon(),el('span','2026 연말 에디션 · 한 해의 기록을 열며'));
  hero.prepend(badge,christmasOrnament());
  const schedule=homeSchedule(concerts);
  const regularPast=schedule.past.filter(c=>!c.unitEventId);
  const completedPast=regularPast.filter(c=>concertStatus(c)==='completed');
  const cancelledPast=regularPast.filter(c=>concertStatus(c)==='cancelled');
  const hasVideos=concerts.some(c=>c.setlist.some(e=>Boolean(parseYoutubeInfo(e.videoUrl))));
  const heroActions=add(el('div',null,'actions'),link(schedule.upcoming.length?'공연소식 보기':'2026 무대 보기','#upcoming','button primary'),link('지난 공연 보기','#past-shows','button'));
  if(hasVideos)heroActions.append(link('연주 영상 보기','#video-highlights','button'));
  hero.append(heroActions);
  hero.append(image(site.groupImage,'집단적독백 밴드 단체 이미지','group-art',true));
  main.append(hero);
  const upcoming=section(schedule.upcoming.length?'다음 공연':'2026 우리의 무대');upcoming.id='upcoming';upcoming.classList.add('upcoming-section');
  if(schedule.upcoming.length) {
    const [first,...rest]=schedule.upcoming;
    const feature=el('article',null,'upcoming-feature');feature.dataset.concertId=first.id;
    const copy=el('div',null,'upcoming-copy');
    add(copy,pill('공연 예정','red'),el('h3',first.title),el('p',dateText(first),'show-date'),add(el('p',null,'show-venue'),venueLink(first.venue)),link('공연 상세 보기 ↗',concertLink(first),'button primary'),el('p',first.story,'show-story'));
    if(first.address)copy.querySelector('.show-venue').after(el('p',first.address,'show-address'));
    const entries=[...first.setlist].sort((a,b)=>a.order-b.order);
    if(entries.length){
      copy.querySelector('.button').after(link('프로그램 보기 ↗',`${concertLink(first)}-program`,'button'));
      const program=disclosure(`프로그램 미리보기 · ${entries.length}곡`,'upcoming-program');
      const list=el('ol');
      for(const e of entries)list.append(add(el('li'),link(e.title || songMap.get(e.songId)?.title || e.originalTitle,concertLink(first,e))));
      program.append(list);copy.append(program);
    }
    feature.append(copy);
    const poster=first.visibility==='public' && first.mediaVisibility!=='withheld'
      ? (first.media || []).find(m=>m.reviewed && m.type==='image' && m.label.includes('포스터')) : null;
    if(poster){feature.classList.add('has-poster');feature.append(printButton(first,poster,'upcoming-poster'));}
    upcoming.append(feature);
    if(rest.length)upcoming.append(add(el('div',null,'card-grid'),...rest.map(preview)));
  } else if(completedPast.length) {
    // Showcase the latest completed concert instead of a bare empty state between seasons.
    const featured=completedPast[0];
    const photos=performancePhotos(featured);
    const coverPhoto=photos.find(p=>p.placement==='cover') || photos[0];
    const featuredVideos=featured.setlist.filter(e=>Boolean(parseYoutubeInfo(e.videoUrl))).length;
    const card=el('article',null,'year-highlight');
    const copy=el('div',null,'year-highlight-copy');
    const actions=el('div',null,'actions');
    actions.append(link(`그날의 사진과 이야기${photos.length?` · ${photos.length}장`:''} ↗`,concertDetailLink(featured),'button primary'));
    if(featuredVideos)actions.append(link(`연주 영상 ${featuredVideos}곡 보기`,'#video-highlights','button'));
    actions.append(link('공연 프로그램 보기',concertLink(featured),'button'));
    add(copy,pill(`${featured.year} 하이라이트`,'red'),el('h3',featured.title),el('p',dateText(featured),'show-date'),
      add(el('p',null,'show-venue'),venueLink(featured.venue)),el('p',featured.story),actions);
    card.append(copy);
    if(coverPhoto) {
      const mediaLink=link('',concertDetailLink(featured),'year-highlight-media');
      add(mediaLink,image(coverPhoto.path,coverPhoto.alt,'year-highlight-thumb'),el('span',`${featured.venue} 현장 스케치 · 포토 에세이 보기 ↗`,'year-highlight-caption'));
      card.append(mediaLink);
    }
    upcoming.append(card);
  } else upcoming.append(add(el('div',null,'schedule-empty'),el('p','다음 공연을 준비 중입니다.'),link('레퍼토리 살펴보기 ↗','repertoire.html','button')));
  if(schedule.pending.length) {
    const d=disclosure('일정 확인 중','schedule-pending');
    for(const c of schedule.pending)d.append(add(el('p'),link(`${c.title} · ${dateText(c)}`,concertLink(c))));
    upcoming.append(d);
  }
  main.append(upcoming,homeRecapStrip());
  const videosSection=homeVideoShowcase();
  if(videosSection)main.append(videosSection);
  const music=section('우리가 연주하는 음악',link('레퍼토리 살펴보기 ↗','repertoire.html'));
  const highlights=el('div',null,'music-highlights');
  for(const [title,copy] of [['익숙한 노래','함께 흥얼거릴 수 있는 멜로디.'],['재즈와 보사노바','기타로 나누는 가벼운 리듬.'],['영화음악과 소품','짧은 선율에 담긴 장면들.'],['클래식 기타의 매력','여섯 줄이 들려주는 다양한 소리.']])highlights.append(add(el('article'),el('h3',title),el('p',copy)));
  music.append(highlights);main.append(music);
  const recent=section('지난 공연',link('아카이브 보기 ↗',`archive.html?year=${completedPast[0]?.year || regularPast[0]?.year || site.years[0].year}`));recent.id='past-shows';
  recent.append(add(el('div',null,'card-grid'),...completedPast.slice(0,2).map(preview)));
  if(cancelledPast.length) {
    const cancelledFold=disclosure(`취소된 공연 기록 보기 (${cancelledPast.length})`,'past-cancelled-fold');
    for(const c of cancelledPast)cancelledFold.append(add(el('p'),link(`${c.no?`No.${c.no} · `:''}${c.title} · ${dateText(c)} (취소)`,concertLink(c))));
    recent.append(cancelledFold);
  }
  main.append(recent);
  add(main,unitHomePreview());
  const years=section('한 해씩, 한 장씩'); const grid=el('div',null,'year-grid');
  for (const y of site.years) {
    const card=link('',`archive.html?year=${y.year}`,'year-card');
    add(card,el('span',y.year,'year-number'),el('span','↗','arrow'),el('h3',y.title),el('p',y.phrase)); grid.append(card);
  }
  years.append(grid);
  const together=section('함께 만드는 시간');together.classList.add('together-section');
  add(together,el('p','연습하고 이야기하고, 다시 기타를 잡습니다. 함께 소리를 맞추고 무대를 준비하는 시간도 우리가 음악을 즐기는 방법입니다.'),link('집단적독백 이야기 ↗','about.html','button'));
  add(main,years,together,performanceInquiry());
}
function seoulToday(now=new Date()) {
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const value=type=>parts.find(p=>p.type===type).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}
function hasConcertDay(c) { return c.datePrecision==='day' && /^\d{4}-\d{2}-\d{2}$/.test(c.date || ''); }
function concertStatus(c, today=seoulToday()) {
  if(c.unitEventId)return c.status;
  // Display classification only; elapsed time never confirms a song's performance.
  return c.status==='scheduled' && hasConcertDay(c) && c.date<today ? 'completed' : c.status;
}
function concertNotice(c) {
  const status=concertStatus(c);
  return {scheduled:'공연 예정',cancelled:'취소 공연'}[status] || '';
}
function homeSchedule(list, today=seoulToday()) {
  const publicList=list.filter(c=>['public','public-summary'].includes(c.visibility));
  const scheduled=ordered(publicList.filter(c=>concertStatus(c,today)==='scheduled'));
  return {
    upcoming:scheduled.filter(hasConcertDay),
    past:ordered(publicList.filter(c=>['completed','cancelled'].includes(concertStatus(c,today)))).reverse(),
    pending:scheduled.filter(c=>!hasConcertDay(c))
  };
}
function concertShortLabel(c) {
  if(c.no)return `No.${c.no}${concertStatus(c)==='cancelled'?' (취소)':''}`;
  return c.shortLabel || c.title || c.venue;
}
function repertoireTable(list) {
  const songIds=[...memberRepertoireIds(list)];
  const wrap=el('div',null,'table-wrap'); wrap.tabIndex=0; wrap.setAttribute('aria-label','공연별 레퍼토리 비교표, 가로 스크롤 가능');
  const table=el('table'); const caption=el('caption','프로그램에 기록된 레퍼토리'); caption.className='sr-only';
  const head=el('thead'); const tr=el('tr'); add(tr,el('th','곡'));
  for (const c of list) {
    const th=el('th',concertShortLabel(c)); th.scope='col';
    if(concertStatus(c)==='cancelled')th.className='is-cancelled-col';
    tr.append(th);
  }
  head.append(tr); const body=el('tbody');
  for (const id of songIds) {
    const row=el('tr'); const title=el('th'); title.scope='row'; title.append(link(songMap.get(id).title,`repertoire.html#${id}`)); row.append(title);
    for (const c of list) {
      const td=el('td');
      if(concertStatus(c)==='cancelled')td.className='is-cancelled-col';
      const entries=c.setlist.filter(e=>e.kind==='song' && e.songId===id);
      for (const e of entries) {
        const label=[evidenceText(e) || '수록',concertNotice(c)].filter(Boolean).join(' · ');
        const cell=el('div',null,'rep-table-cell');
        const a=link(label,concertLink(c,e)); a.dataset.entryId=e.id; cell.append(a);
        if(concertStatus(c)==='completed' && parseYoutubeInfo(e.videoUrl))cell.append(pill('영상','video-pill'));
        td.append(cell);
      }
      if (!entries.length) td.textContent='—'; row.append(td);
    }
    body.append(row);
  }
  add(table,caption,head,body); wrap.append(table); return wrap;
}
function repertoireViews(list) {
  const view=el('div',null,'repertoire-views');
  const cards=el('div',null,'repertoire-mobile');
  const ids=[...memberRepertoireIds(list)];
  for(const id of ids) {
    const card=el('article',null,'repertoire-mini');card.dataset.songId=id;
    add(card,add(el('h3'),link(songMap.get(id).title,`repertoire.html#${id}`)));
    const records=el('ul');
    for(const {c,e} of occurrences(id,list)) {
      const a=link('',concertLink(c,e));a.dataset.entryId=e.id;
      const hasVideo=concertStatus(c)==='completed' && Boolean(parseYoutubeInfo(e.videoUrl));
      const label=[evidenceText(e),concertNotice(c),hasVideo?'영상':''].filter(Boolean).join(' · ');
      add(a,el('span',`${concertShortLabel(c)} · ${c.venue}`),label ? el('small',label) : null);
      records.append(add(el('li'),a));
    }
    card.append(records);cards.append(card);
  }
  const compare=disclosure('공연별 비교표 보기','repertoire-comparison');
  compare.append(repertoireTable(list));
  // The same table is open on desktop and explicitly expandable on mobile.
  // display:none removes the alternative card view from focus and accessibility.
  const mq=window.matchMedia('(max-width:760px)');
  const updateCards=()=>{cards.hidden=!mq.matches || compare.open;};
  const sync=()=>{compare.open=!mq.matches;updateCards();};
  sync();mq.addEventListener('change',sync);compare.addEventListener('toggle',updateCards);
  add(view,compare,cards);return view;
}
function printButton(c,media,className='') {
  const b=el('button',null,`print-button ${className}`);b.type='button';
  b.setAttribute('aria-label',`${c.venue} ${media.label} 크게 보기`);
  const alt=`${c.title} · ${dateText(c)} · ${c.venue} ${media.label}`;
  add(b,image(media.path,alt,'print-image'),add(el('span',null,'print-caption'),el('span',media.label),el('span','확대 ↗')));
  b.addEventListener('click',()=>openDialog(`${c.venue} · ${media.label}`,image(media.path,alt,'',true,true),b));return b;
}
function concertSection(c, list, index, options={}) {
  const s=el('section',null,'concert-section'); s.id=c.id;
  const number=add(el('div',null,'concert-number'),el('small',c.no ? 'NO.' : 'LIVE'),el('span',c.no || '♪'));
  const info=el('div',null,'concert-info');
  const notice=concertNotice(c);
  add(info,pill(notice || (c.unitEventId?'작은 무대':c.visibility==='public-summary'?'사적 공연 · 요약 기록':'종료 공연'),notice?'red':''),el('h2',c.title),el('p',dateText(c)),add(el('p'),venueLink(c.venue)));
  if(c.address)info.append(el('p',c.address,'show-address'));
  const cover=el('div',null,'concert-cover');
  const copy=el('div',null,'concert-cover-copy');
  add(copy,add(el('div',null,'concert-heading'),number,info),el('p',c.story,'concert-story'));
  if(page!=='concert')add(copy,photoEssayLink(c));
  const media=c.mediaVisibility==='withheld'?[]:(c.media||[]).filter(m=>m.reviewed===true && m.type==='image' && m.usage!=='performance-photo' && (!m.visibility || m.visibility==='public'));
  const poster=media.find(m=>m.label.includes('포스터'));
  if(poster)cover.append(printButton(c,poster,'cover-poster'));else cover.classList.add('without-poster');
  if(media.length) {
    const buttons=el('div',null,'cover-print-actions');
    for(const m of media.filter(m=>m!==poster)) {
      const b=el('button',`${m.label.includes('프로그램')?'프로그램 보기':m.label+' 보기'} ↗`,'button');b.type='button';
      b.addEventListener('click',()=>openDialog(`${c.venue} · ${m.label}`,image(m.path,`${c.venue} ${m.label}`,'',true,true),b));buttons.append(b);
    }
    copy.append(buttons);
  }
  cover.append(copy);s.append(cover);
  // Restore rehearsal video styling using the CSP-safe modal card pattern.
  if(c.rehearsalVideo) {
    const rehearsal=c.rehearsalVideo;
    const vInfo=parseYoutubeInfo(rehearsal.url);
    const card=el('div',null,'rehearsal-video-card');
    const thumbWrap=el('button',null,'rehearsal-thumb');thumbWrap.type='button';
    thumbWrap.setAttribute('aria-label',`${rehearsal.title} 재생`);
    thumbWrap.append(image(rehearsal.thumbnail,rehearsal.title,'rehearsal-thumb-img'));
    if(vInfo){const play=el('span',null,'video-play-badge');play.append(playIcon());thumbWrap.append(play);thumbWrap.addEventListener('click',()=>openYoutubeDialog(vInfo,rehearsal.title,thumbWrap));}
    const rBody=el('div',null,'rehearsal-body');
    const rActions=el('div',null,'rehearsal-actions');
    if(vInfo){const playBtn=el('button','리허설 영상 보기','button primary');playBtn.type='button';playBtn.addEventListener('click',()=>openYoutubeDialog(vInfo,rehearsal.title,playBtn));rActions.append(playBtn);}
    rActions.append(external('YouTube에서 보기 ↗',rehearsal.url));
    add(rBody,pill('리허설 기록','navy'),el('h3',rehearsal.title),rActions);
    add(card,thumbWrap,rBody);s.append(card);
  }
  // Show a compact preview strip of reviewed performance photos directly in the archive.
  const photos=performancePhotos(c);
  if(page!=='concert' && photos.length) {
    const previewWrap=el('div',null,'concert-photo-strip-wrap');
    const stripHead=add(el('div',null,'concert-strip-head'),el('h3',`현장 스케치 미리보기 (${photos.length}장)`),link(c.photoEssay?'포토 에세이 전체 보기 ↗':'현장 사진 전체 보기 ↗',concertDetailLink(c)));
    const strip=el('div',null,'concert-photo-strip');
    for(const m of photos.slice(0,4)) {
      const tile=link('',concertDetailLink(c),'concert-strip-tile');
      tile.setAttribute('aria-label',`${m.alt} · 포토 에세이 보기`);
      tile.append(image(m.path,m.alt,'concert-strip-thumb'));
      strip.append(tile);
    }
    add(previewWrap,stripHead,strip);s.append(previewWrap);
  }
  if (c.notes?.length) s.append(add(el('div',null,'notice'),...c.notes.map(n=>el('p',n))));
  if(media.length) {
    const materials=disclosure('포스터·프로그램 보기','concert-media');
    // Mobile readers reach the songs before choosing to open the printed material.
    materials.open=false;
    const grid=el('div',null,'print-grid');
    media.forEach(m=>grid.append(printButton(c,m)));materials.append(grid);s.append(materials);
  }
  const songEntries=c.setlist.filter(e=>e.kind==='song');
  const videoCount=c.setlist.filter(e=>Boolean(parseYoutubeInfo(e.videoUrl))).length;
  const programFold=disclosure(`${c.status==='cancelled'?'취소 전 프로그램':'무대에 담은 곡들'} · ${songEntries.length}곡${videoCount?` (영상 ${videoCount}편)`:''}`,'concert-program-fold');
  programFold.open=options.defaultOpen!==false;
  const setlist=concertProgram(c);
  if(videoCount>0) {
    const filterRow=el('div',null,'concert-program-tools');
    const onlyVideoBtn=el('button',`영상 있는 곡만 (${videoCount})`,'rep-genre-chip');onlyVideoBtn.type='button';
    let onlyVideo=false;
    onlyVideoBtn.setAttribute('aria-pressed','false');
    onlyVideoBtn.addEventListener('click',()=>{
      onlyVideo=!onlyVideo;
      onlyVideoBtn.setAttribute('aria-pressed',String(onlyVideo));
      setlist.querySelectorAll('.set-item').forEach(item=>{
        item.hidden=onlyVideo && !item.querySelector('.video-card');
      });
    });
    filterRow.append(onlyVideoBtn);
    programFold.append(filterRow);
  }
  programFold.append(setlist);
  s.append(programFold);
  if(c.moments?.length) {
    s.append(el('h3','무대에 담은 이야기'));
    s.append(add(el('div',null,'moments'),...c.moments.map(m=>el('p',m,'moment'))));
  }
  if(c.status!=='cancelled' && !photos.length)s.append(el('p',c.mediaVisibility==='withheld'?'이 공연은 요약 기록만 공개합니다.':c.setlist.some(e=>e.videoUrl)?'곡별 재생 버튼을 누르면 이곳에서 바로 공연 영상을 볼 수 있습니다.':'공개가 확인된 현장 사진과 영상은 아직 없습니다.','media-note'));
  s.append(concertEvidence(c));
  const nav=el('nav',null,'concert-pagination'); nav.setAttribute('aria-label',`${c.venue} 이전 다음 공연`);
  if(index>0) nav.append(link(`← ${list[index-1].venue}`,`#${list[index-1].id}`)); else nav.append(el('span'));
  if(index<list.length-1) nav.append(link(`${list[index+1].venue} →`,`#${list[index+1].id}`));
  s.append(nav); return s;
}
function concertProgram(c) {
  const setlist=el('ol',null,'setlist');setlist.id=`${c.id}-program`;
  for (const entry of [...c.setlist].sort((a,b)=>a.order-b.order)) {
    const li=el('li',null,`set-item ${entry.kind==='event'?'event':''}`); li.id=entry.id;
    const body=el('div'); const song=songMap.get(entry.songId);
    const h=el('h3');
    h.append(song && memberRepertoireIds().has(song.id) ? link(entry.title || song.title,`repertoire.html#${song.id}`) : el('span',entry.title || song?.title));
    body.append(h);
    const badges=el('div');
    for(const format of entry.formats || []) badges.append(pill(format));
    if(entry.isEncore) badges.append(pill('앵콜','red'));
    if(evidenceLabels[entry.evidenceStatus]) badges.append(pill(evidenceLabels[entry.evidenceStatus],'navy'));
    body.append(badges);
    add(body,credits(entry),video(entry,c));
    const extraSources=(entry.sourceIds||[]).filter(id=>!(c.sourceIds||[]).includes(id));
    if(song || entry.additionalEvents?.length) {
      const story=disclosure('곡 이야기','song-story');
      if(song)story.append(songInformation(song));
      if(entry.originalTitle && entry.originalTitle!==song?.title)story.append(el('p',`자료의 표기 · ${entry.originalTitle}`,'source-note'));
      for(const extra of entry.additionalEvents||[])story.append(el('p',`함께 담은 이야기 · ${extra.title}${evidenceLabels[extra.evidenceStatus] ? ` (${evidenceLabels[extra.evidenceStatus]})` : ''}`));
      if(extraSources.length)story.append(el('p',`곡별 근거 · ${sources(entry.sourceIds)}`,'source-note'));
      body.append(story);
    } else if(extraSources.length) {
      const evidence=disclosure('곡별 근거','song-story');evidence.append(el('p',sources(entry.sourceIds),'source-note'));body.append(evidence);
    }
    add(li,el('span',entry.kind==='event'?'—':entry.isEncore?'EN':String(entry.order).padStart(2,'0'),'set-number'),body); setlist.append(li);
  }
  return setlist;
}
function concertEvidence(c) {
  const evidence=disclosure('기록의 근거','concert-evidence');
  const evidenceIds=[...new Set([...(c.sourceIds||[]),...c.setlist.flatMap(e=>e.sourceIds||[])])];
  const sourceList=el('ul');evidenceIds.forEach(id=>{const src=sourceMap.get(id);if(src)sourceList.append(el('li',src.label));});
  return add(evidence,sourceList,el('p','인쇄 프로그램과 진행 계획은 실제 곡별 연주 여부와 구분해 기록합니다.','source-note'));
}
// This controls rendering batches, never the number of photographs that may be registered.
const PHOTO_BATCH_SIZE=12;
function concertPage() {
  const c=concerts.find(c=>c.id===params.get('id') && String(c.year)===params.get('year'));
  if(!c) {
    main.append(heading('공연을 찾을 수 없습니다.','공연 아카이브','공개된 공연의 주소를 확인해 주세요.'),link('공연 아카이브로 돌아가기','archive.html?year=2026','button'));return;
  }
  const photoEssay=c.photoEssay;
  document.title=`${photoEssay?.title || c.title} · 집단적독백`;
  const essay=el('article',null,'concert-essay');
  const breadcrumb=el('nav',null,'essay-breadcrumb');breadcrumb.setAttribute('aria-label','현재 위치');
  add(breadcrumb,link('공연 아카이브',`archive.html?year=${c.year}`),el('span','›'),link(String(c.year),`archive.html?year=${c.year}`),el('span','›'),el('span',c.no?`No.${c.no}`:c.venue));
  const hero=heading(photoEssay?.title || c.title,photoEssay?.subtitle || (c.no?`NO.${c.no} · 공연 기록`:'공연 기록'),photoEssay?'':dateText(c));
  const notice=concertNotice(c);
  add(hero,notice?pill(notice,'red'):null,add(el('p',null,'essay-venue'),venueLink(c.venue)),c.address?el('p',c.address,'show-address'):null);
  add(essay,breadcrumb,hero);main.append(essay);
  const photos=performancePhotos(c), failed=new Set();
  const available=()=>photos.filter(m=>!failed.has(m.path));
  const count=el('p',null,'essay-photo-count');count.setAttribute('role','status');
  const regions=[];
  let updateGallery=()=>{};
  const refresh=()=>{
    const n=available().length;count.textContent=n?`현장 사진 ${n}장`:'';count.hidden=!n;
    for(const region of regions)if(!region.querySelector('figure'))region.remove();
    updateGallery();
  };
  const failPhoto=m=>{
    failed.add(m.path);
    essay.querySelectorAll('figure[data-photo-path]').forEach(f=>{if(f.dataset.photoPath===m.path)f.remove();});
    refresh();
  };
  const openPhotos=(selected,trigger)=>{
    let current=selected;
    const view=el('div',null,'photo-viewer');
    const frame=el('figure',null,'photo-viewer-frame');
    const controls=el('div',null,'photo-controls');
    const prev=el('button','← 이전','button'),next=el('button','다음 →','button');
    prev.type=next.type='button';
    const position=el('span',null,'photo-position');position.setAttribute('role','status');
    add(controls,prev,position,next);add(view,frame,controls);
    const draw=()=>{
      const list=available();
      if(!list.length){dialog.close();return;}
      if(!list.includes(current))current=list[0];
      const index=list.indexOf(current), m=current;
      const art=image(m.path,m.alt,'photo-enlarged',true);
      const img=art.querySelector('img');
      if(img){
        img.sizes='(min-width:1200px) 1100px, 92vw';
        img.addEventListener('error',()=>{failPhoto(m);draw();},{once:true});
      }
      frame.replaceChildren(art,...(m.caption?[el('figcaption',m.caption)]:[]));
      position.textContent=`${index+1} / ${list.length}`;
      prev.disabled=next.disabled=list.length===1;
    };
    const move=delta=>{
      const list=available();if(!list.length)return;
      current=list[(list.indexOf(current)+delta+list.length)%list.length];draw();
    };
    prev.addEventListener('click',()=>move(-1));next.addEventListener('click',()=>move(1));
    const keys=event=>{
      if(event.key==='ArrowLeft' || event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1);}
    };
    dialog.addEventListener('keydown',keys);
    dialog.addEventListener('close',()=>dialog.removeEventListener('keydown',keys),{once:true});
    let touchStart=null;
    frame.addEventListener('touchstart',event=>{const t=event.touches[0];touchStart=[t.clientX,t.clientY];},{passive:true});
    frame.addEventListener('touchend',event=>{
      if(!touchStart)return;const t=event.changedTouches[0],dx=t.clientX-touchStart[0],dy=t.clientY-touchStart[1];
      if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1);touchStart=null;
    },{passive:true});
    dialog.classList.add('photo-dialog');openDialog(`${c.venue} · 현장 사진`,view,trigger);draw();
  };
  const photoFigure=(m,cover=false)=>{
    const f=el('figure',null,cover?'essay-cover-photo':'essay-photo');f.dataset.photoPath=m.path;
    const button=el('button',null,'photo-button');button.type='button';button.setAttribute('aria-label',`${m.alt} · 크게 보기`);
    const art=image(m.path,m.alt,'essay-photo-image',cover);
    const img=art.querySelector('img');const info=imageSources[m.path];
    if(img){
      img.sizes=cover?'(min-width:1200px) 1040px, calc(100vw - 40px)':'(min-width:1000px) 480px, (min-width:600px) 45vw, calc(100vw - 40px)';
      const width=info?.width || m.width,height=info?.height || m.height;
      if(width && height){img.width=width;img.height=height;art.style.aspectRatio=`${width} / ${height}`;if(height>width)f.classList.add('portrait-photo');}
      img.addEventListener('error',()=>failPhoto(m),{once:true});
    }
    add(button,art);button.addEventListener('click',()=>openPhotos(m,button));
    add(f,button,m.caption?el('figcaption',m.caption):null);return f;
  };
  const cover=photos.find(m=>m.placement==='cover') || photos.find(m=>!m.placement) || photos[0];
  if(cover)essay.append(photoFigure(cover,true));
  essay.append(count);
  if(photoEssay) {
    essay.classList.add('narrative-essay');
    essay.append(el('p',photoEssay.introduction,'essay-introduction'));
    for(const chapter of photoEssay.chapters) {
      const scene=section(chapter.title);scene.classList.add('essay-chapter');
      scene.append(el('p',chapter.text,'essay-chapter-text'));
      const photo=photos.find(m=>m.path===chapter.photo);
      if(photo) {
        const figure=photoFigure(photo);const img=figure.querySelector('img');
        if(img)img.sizes='(min-width:1000px) 840px, calc(100vw - 40px)';
        scene.append(figure);
      }
      essay.append(scene);
    }
    const closing=el('footer',null,'essay-closing');
    add(closing,add(el('p'),el('strong',photoEssay.closing.lead)),el('p',photoEssay.closing.text),add(el('p'),el('em',photoEssay.closing.emphasis)));
    essay.append(closing);
  } else {
  const story=section(c.status==='cancelled'?'공연 취소 안내':'그날의 이야기');story.classList.add('essay-story');
  if(c.story)story.append(el('p',c.story,'concert-story'));
  if(c.introduction)story.append(el('p',c.introduction));
  for(const moment of c.moments || [])story.append(el('p',moment));
  for(const note of c.notes || [])story.append(el('p',note,'source-note'));
  essay.append(story);
  const selected=photos.filter(m=>m!==cover && m.placement==='story').slice(0,4);
  for(const m of photos)if(selected.length<4 && m!==cover && !m.placement && !selected.includes(m))selected.push(m);
  if(selected.length) {
    const scenes=section('그날의 장면');scenes.classList.add('essay-scenes');
    const grid=el('div',null,'essay-photo-grid');selected.forEach(m=>grid.append(photoFigure(m)));
    add(scenes,grid);essay.append(scenes);regions.push(scenes);
  }
  const rest=photos.filter(m=>m!==cover && !selected.includes(m));
  if(rest.length) {
    const gallery=section('더 많은 현장 사진');gallery.classList.add('essay-gallery');
    const grid=el('div',null,'essay-photo-grid gallery-grid');
    const more=el('button','사진 더 보기','button');more.type='button';
    const status=el('p',null,'gallery-status');status.setAttribute('role','status');
    let cursor=0;
    const appendBatch=()=>{
      const batch=[];
      while(cursor<rest.length && batch.length<PHOTO_BATCH_SIZE){const m=rest[cursor++];if(!failed.has(m.path))batch.push(m);}
      batch.forEach(m=>grid.append(photoFigure(m)));updateGallery();
    };
    updateGallery=()=>{
      const n=rest.filter(m=>!failed.has(m.path)).length;
      const shown=grid.childElementCount;
      status.textContent=`${shown} / ${n}장 표시`;
      more.hidden=!rest.slice(cursor).some(m=>!failed.has(m.path));
      if(!n)gallery.remove();
    };
    more.addEventListener('click',()=>{
      const before=grid.childElementCount;appendBatch();
      // Keep keyboard focus at the newly revealed photographs even on the final batch.
      grid.children[before]?.querySelector('button')?.focus();
    });
    add(gallery,grid,status,more);essay.append(gallery);appendBatch();
  }
  }
  const program=section(c.status==='cancelled'?'취소 전 프로그램':'무대에 담은 곡들');program.classList.add('essay-program');
  const fold=disclosure(`프로그램 ${c.setlist.length}곡 보기`,'essay-program-fold');fold.open=!photoEssay;
  fold.append(concertProgram(c));program.append(fold);essay.append(program);
  const media=c.mediaVisibility==='reviewed-only'?(c.media||[]).filter(m=>m.reviewed===true && m.type==='image' && m.usage!=='performance-photo' && (!m.visibility || m.visibility==='public')):[];
  if(media.length) {
    const prints=section('공연 인쇄물');const grid=el('div',null,'print-grid');
    media.forEach(m=>grid.append(printButton(c,m)));add(prints,grid);essay.append(prints);
  }
  essay.append(concertEvidence(c));
  const nav=el('nav',null,'concert-pagination');nav.setAttribute('aria-label','공연 기록 이동');
  nav.append(link(`${c.year}년 아카이브로 돌아가기`,concertLink(c)));
  const list=ordered(concerts),index=list.indexOf(c);
  if(index>0)nav.append(link(`← ${list[index-1].venue}`,concertDetailLink(list[index-1])));
  if(index<list.length-1)nav.append(link(`${list[index+1].venue} →`,concertDetailLink(list[index+1])));
  essay.append(nav);refresh();
}
function guitarDecoration() {
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 320 250');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('guitar-decoration');
  function shape(tag,attrs){const node=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));svg.append(node);}
  shape('path',{d:'M320 12 C270 6 259 45 221 52 C176 57 175 4 120 14 C70 24 45 72 56 122 C44 178 74 235 126 238 C179 241 183 194 221 201 C260 209 265 249 320 240 Z',fill:'var(--wood-light)',stroke:'var(--brass)', 'stroke-width':'1'});
  [65,61,56].forEach(r=>shape('circle',{cx:'167',cy:'125',r,fill:r===56?'var(--walnut)':'none',stroke:'var(--brass)','stroke-width':r===61?'3':'1'}));
  shape('circle',{cx:'167',cy:'125',r:'51',fill:'var(--ink)',opacity:'.85'});
  shape('rect',{x:'271',y:'81',width:'12',height:'88',rx:'2',fill:'var(--walnut)'});
  for(let i=0;i<6;i++)shape('line',{class:`guitar-string guitar-string-${i+1}`,x1:'5',y1:103+i*9,x2:'282',y2:103+i*9,stroke:'var(--brass)','stroke-width':'.85'});
  return svg;
}
function archiveStats(list) {
  const completed=list.filter(c=>concertStatus(c)==='completed');
  const regularDone=completed.filter(c=>!c.unitEventId).length;
  const unitDone=completed.filter(c=>c.unitEventId).length;
  const upcoming=list.filter(c=>concertStatus(c)==='scheduled').length;
  const songCount=new Set(completed.flatMap(c=>c.setlist.filter(e=>e.kind==='song' && e.songId && e.evidenceStatus==='confirmed').map(e=>e.songId))).size;
  const videoCount=completed.reduce((sum,c)=>sum+c.setlist.filter(e=>Boolean(parseYoutubeInfo(e.videoUrl))).length,0);
  const photoCount=completed.reduce((sum,c)=>sum+performancePhotos(c).length,0);
  const cards=[
    [`${completed.length}회`,'완료 무대',`정규 ${regularDone}${unitDone?` · 작은 무대 ${unitDone}`:''}`],
    ...(upcoming>0?[[`${upcoming}회`,'예정 공연','완료 기록과 별도']]:[]),
    [`${songCount}곡`,'연주 곡','확인된 연주 기준'],
    [`${videoCount}편`,'연결된 영상','완료 무대 기준'],
    ...(photoCount>0?[[`${photoCount}장`,'현장 사진','공개 스케치 기준']]:[])
  ];
  const box=el('div',null,`archive-stats-grid cols-${Math.min(cards.length,4)}`);
  for(const [val,label,note] of cards) {
    box.append(add(el('div',null,'member-stat-card'),el('b',val),el('span',label),el('small',note)));
  }
  return box;
}
function jumpLabel(c) {return `${c.no?`No.${c.no}`:c.shortLabel || '작은 무대'} · ${c.venue || c.title}${concertStatus(c)==='cancelled'?' (취소)':''}`;}
function timeline(list) {
  const items=el('ol',null,'concert-timeline');
  for(const c of list) {
    const a=link('',`#${c.id}`,'timeline-link');
    const isCancelled=concertStatus(c)==='cancelled';
    const videoCount=isCancelled?0:c.setlist.filter(e=>Boolean(parseYoutubeInfo(e.videoUrl))).length;
    const photoCount=performancePhotos(c).length;
    const kindLabel=c.unitEventId?'작은 무대':(c.no?`No.${c.no} ${isCancelled?'취소':'정규'}`:'공연');
    const badges=add(el('span',null,'timeline-badges'),
      pill(kindLabel,isCancelled?'red':'navy'),
      videoCount?pill(`영상 ${videoCount}편`,'video-pill'):null,
      photoCount?pill(`사진 ${photoCount}장`):null,
      c.photoEssay?pill('포토 에세이'):null);
    add(a,el('span',dateText(c),'timeline-date'),add(el('span',null,'timeline-copy'),badges,el('strong',c.title),el('span',c.venue||'장소 확인 중')),el('span',concertNotice(c) || '종료 공연','timeline-status'),el('span','↗','timeline-arrow'));
    const li=add(el('li'),a);
    if(isCancelled)li.classList.add('is-cancelled');
    items.append(li);
  }
  return items;
}
function archive() {
  const year=Number(params.get('year') || site.years[0].year);
  const tabs=el('nav',null,'year-tabs'); tabs.setAttribute('aria-label','아카이브 연도');
  for(const y of site.years) { const a=link(y.year,`archive.html?year=${y.year}`); if(y.year===year)a.setAttribute('aria-current','page'); tabs.append(a); }
  main.append(tabs);
  const y=site.years.find(y=>y.year===year);
  if(!y) { main.append(heading('아직 기록되지 않은 해','ARCHIVE','위에서 기록이 있는 연도를 선택해 주세요.')); return; }
  document.title=`${year}, ${y.title} · 집단적독백`;
  const schedule=homeSchedule(concerts.filter(c=>c.year===year));
  const completedPast=schedule.past.filter(c=>concertStatus(c)==='completed');
  const cancelledPast=schedule.past.filter(c=>concertStatus(c)==='cancelled');
  const list=[...schedule.upcoming,...completedPast,...cancelledPast,...schedule.pending];
  const album=el('section',null,'album-cover');
  const title=heading(`${year},\n${y.title}`,`${year} · CONCERT ARCHIVE`,y.description);
  const jumps=el('nav',null,'concert-jumps');jumps.setAttribute('aria-label','공연 바로가기');
  list.forEach(c=>jumps.append(link(jumpLabel(c),`#${c.id}`)));title.append(jumps);
  const motif=el('div',null,'album-art');motif.setAttribute('aria-hidden','true');
  add(motif,guitarDecoration(),el('p',y.phrase,'album-phrase'));
  add(album,title,motif,archiveStats(list));main.append(album);
  if(year===2026) {
    const gathering=section('송년모임');
    const recapUrl='yearend-2026.html';
    const thumbnail=link('',recapUrl,'yearend-thumbnail');
    thumbnail.setAttribute('aria-label','즐거운 우리의 단체사진으로 송년모임 후기 열기');
    const photo=el('img');
    photo.src='public-media/2026-yearend/gift-group.webp';
    photo.alt='즐거운 우리의 단체사진';
    photo.width=1448;
    photo.height=1086;
    photo.loading='lazy';
    thumbnail.append(photo);
    const summary=add(el('div'),el('p','12월 24일 저녁부터 25일 저녁까지, 크리스마스를 함께 보냈습니다.'),link('2026년 크리스마스 송년모임 후기 ↗',recapUrl,'button'));
    gathering.append(add(el('div',null,'yearend-preview'),thumbnail,summary));
    main.append(gathering);
  }
  if(y.historicalLineup) main.append(el('p',`${year}년에는 기타 ${y.historicalLineup.guitars}명과 매니저 ${y.historicalLineup.manager}명이 함께했습니다.`,'historical-note'));
  const navigation=section('그해의 무대');navigation.classList.add('year-navigation');navigation.append(timeline(list));
  const cal=disclosure('한 해 전체 보기','year-calendar');const grid=el('div',null,'calendar');
  for(let month=1;month<=12;month++) {
    const inMonth=list.filter(c=>c.date && Number(c.date.split('-')[1])===month);
    const box=el('div',null,`month ${inMonth.length?'':'empty'}`); box.append(el('span',String(month).padStart(2,'0'),'month-number'));
    for(const c of inMonth) {
      const suffix=c.status==='cancelled'?' (취소)':concertStatus(c)==='scheduled'?' (예정)':'';
      box.append(link(`${c.no ? `No.${c.no} · ` : ''}${c.venue}${suffix}`,`#${c.id}`));
    }
    grid.append(box);
  }
  add(cal,grid,el('p','공연을 선택해 그날의 기록을 펼쳐 보세요.','calendar-caption'));navigation.append(cal);main.append(navigation);
  if(schedule.upcoming.length) {
    const group=section('예정 공연');group.classList.add('archive-group');group.dataset.status='scheduled';
    schedule.upcoming.forEach(c=>group.append(concertSection(c,list,list.indexOf(c),{defaultOpen:true})));main.append(group);
  }
  if(completedPast.length) {
    const group=section('지난 공연');group.classList.add('archive-group');group.dataset.status='past';
    // Keep the most recent completed concert expanded and fold older ones to reduce vertical scroll.
    const latestRegularIndex=completedPast.findIndex(c=>!c.unitEventId);
    const openIndex=latestRegularIndex>=0?latestRegularIndex:0;
    completedPast.forEach((c,i)=>group.append(concertSection(c,list,list.indexOf(c),{defaultOpen:i===openIndex})));
    main.append(group);
  }
  if(cancelledPast.length) {
    const fold=disclosure(`취소된 공연 기록 보기 (${cancelledPast.length})`,'archive-cancelled-fold');
    cancelledPast.forEach(c=>fold.append(concertSection(c,list,list.indexOf(c),{defaultOpen:false})));
    main.append(fold);
  }
  if(schedule.pending.length) {
    const group=section('일정 확인 중');group.classList.add('archive-group');group.dataset.status='pending';
    schedule.pending.forEach(c=>group.append(concertSection(c,list,list.indexOf(c),{defaultOpen:false})));main.append(group);
  }
  const rep=section(`${year} 레퍼토리`,link('전체 곡 찾아보기 ↗',`repertoire.html?year=${year}`));
  add(rep,repertoireViews(list),el('p','인쇄 프로그램과 진행 계획은 별도로 표시합니다. 낭송·낭독 이벤트는 곡 수에 포함하지 않습니다.','table-legend'));main.append(rep);
}
function history(c,e) {
  const h=el('div',null,'history');
  add(h,link(`${c.year} · ${c.no?`No.${c.no} · `:''}${c.venue}`,concertLink(c,e)),el('p',dateText(c)),evidenceLabels[e.evidenceStatus] ? pill(evidenceLabels[e.evidenceStatus],'navy') : null);
  const map=venueLink(c.venue);if(map.tagName==='A')h.append(map);
  if(e.title) h.append(el('p',e.title));
  const notice=concertNotice(c);
  if(notice)h.append(pill(notice,'red'));
  if(e.isEncore)h.append(pill('앵콜','red'));
  add(h,el('p',(e.formats || []).join(' · ')),credits(e),video(e,c));
  if(e.originalTitle && e.originalTitle!==songMap.get(e.songId)?.title)h.append(el('small',`자료의 표기 · ${e.originalTitle}`));
  for(const extra of e.additionalEvents || [])h.append(el('p',`부가 이벤트 · ${extra.title}`));
  h.append(el('p',`근거 · ${sources(e.sourceIds)}`,'source-note')); return h;
}
const GENRE_GROUPS=['클래식·기타','재즈·보사노바','가요·포크·발라드','OST·크로스오버','라틴·팝·기타'];
function songGenreGroup(genre) {
  const g=(genre || '').toLowerCase();
  if(g.includes('bossa') || g.includes('jazz'))return '재즈·보사노바';
  if(g.includes('ost') || g.includes('popera') || g.includes('crossover') || g.includes('new age'))return 'OST·크로스오버';
  if(g.includes('k-pop') || g.includes('ballad') || g.includes('folk') || g.includes('trot') || g.includes('ccm'))return '가요·포크·발라드';
  if(g.includes('classical') || g.includes('spanish guitar'))return '클래식·기타';
  return '라틴·팝·기타';
}
function repertoire() {
  main.append(heading('곡에서 시작하는 기록.','REPERTOIRE','한 곡이 여러 무대를 이어갑니다. 장르와 연주 영상, 공연별 편성을 한곳에서 찾아보세요.'));
  const repSongs=songs.filter(s=>memberRepertoireIds().has(s.id));
  const songMeta=new Map(repSongs.map(song=>{
    const allRows=occurrences(song.id);
    const completedRows=allRows.filter(({c})=>concertStatus(c)==='completed');
    const hasVideo=completedRows.some(({e})=>Boolean(parseYoutubeInfo(e.videoUrl)));
    return [song.id,{allRows,completedCount:completedRows.length,hasVideo,group:songGenreGroup(song.genre)}];
  }));
  const videoSongCount=repSongs.filter(s=>songMeta.get(s.id).hasVideo).length;
  const multiSongs=repSongs
    .filter(s=>songMeta.get(s.id).completedCount>=2)
    .sort((a,b)=>songMeta.get(b.id).completedCount-songMeta.get(a.id).completedCount || a.title.localeCompare(b.title,'ko'));
  // Summary stats strip
  const summaryGrid=el('div',null,'rep-stats-grid');
  for(const [val,label,note] of [
    [`${repSongs.length}곡`,'전체 레퍼토리','멤버 참여곡 기준'],
    [`${videoSongCount}곡`,'영상 있는 곡','완료 무대 기준'],
    [`${multiSongs.length}곡`,'2회 이상 연주','여러 무대를 이은 곡']
  ]) {
    summaryGrid.append(add(el('div',null,'member-stat-card'),el('b',val),el('span',label),el('small',note)));
  }
  main.append(summaryGrid);
  // Signature multi-performed songs quick jump
  if(multiSongs.length) {
    const sig=el('section',null,'rep-signature');
    sig.setAttribute('aria-label','자주 무대에 오른 곡');
    sig.append(el('h2','자주 무대에 오른 곡'));
    const sigGrid=el('div',null,'rep-signature-chips');
    for(const song of multiSongs.slice(0,6)) {
      const count=songMeta.get(song.id).completedCount;
      const chip=el('button',null,'rep-sig-chip');chip.type='button';
      add(chip,el('strong',song.title),el('span',`${count}회`));
      chip.addEventListener('click',()=>{
        query.value='';year.value='';member.value='';format.value='';
        activeGenre='';videoOnly.checked=false;syncGenreChips();
        render(true);
        const target=document.getElementById(song.id);
        if(target){target.open=true;target.scrollIntoView({behavior:'smooth',block:'start'});target.querySelector('summary')?.focus({preventScroll:true});}
      });
      sigGrid.append(chip);
    }
    sig.append(sigGrid);
    main.append(sig);
  }
  const form=el('form',null,'filters rep-filters'); form.setAttribute('role','search'); form.addEventListener('submit',e=>e.preventDefault());
  const query=el('input'); query.type='search'; query.id='song-query'; query.placeholder='곡명 · 작곡가 · 장르 · 설명'; query.value=params.get('q')||'';
  const searchLabel=el('label','곡 찾기'); searchLabel.htmlFor=query.id; searchLabel.append(query); form.append(searchLabel);
  function select(label,name,options,defaultLabel='전체') {
    const s=el('select');s.id=`filter-${name}`;s.name=name;
    for(const [value,text] of (defaultLabel?[['',defaultLabel],...options]:options)) { const o=el('option',text);o.value=value;s.append(o); }
    s.value=params.get(name) || (defaultLabel ? '' : options[0]?.[0] || '');
    const l=el('label',label);l.htmlFor=s.id;l.append(s);form.append(l);return s;
  }
  const year=select('연도','year',site.years.map(y=>[String(y.year),String(y.year)]));
  const member=select('참여 멤버','member',members.map(m=>[m.id,memberName(m)]));
  const formats=[...new Set(concerts.flatMap(c=>c.setlist.filter(e=>e.kind==='song').flatMap(e=>e.formats || [])))].sort();
  const format=select('편성','format',formats.map(f=>[f,f]));
  const sort=select('정렬','sort',[['default','기본순'],['popular','많이 연주된 순'],['title','가나다순']],null);
  let activeGenre=GENRE_GROUPS.includes(params.get('genre'))?params.get('genre'):'';
  const genreBar=el('div',null,'rep-genre-chips');genreBar.setAttribute('role','group');genreBar.setAttribute('aria-label','장르 필터');
  const genreButtons=[];
  const syncGenreChips=()=>genreButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.genre===activeGenre)));
  for(const [val,label] of [['','전체'],...GENRE_GROUPS.map(g=>[g,g])]) {
    const btn=el('button',label,'rep-genre-chip');btn.type='button';btn.dataset.genre=val;
    btn.addEventListener('click',()=>{activeGenre=val;syncGenreChips();render(true);});
    genreButtons.push(btn);genreBar.append(btn);
  }
  syncGenreChips();
  const bar=el('div',null,'filter-bottom rep-toolbar');const count=el('p'); count.setAttribute('role','status');count.setAttribute('aria-live','polite');
  const tools=el('div',null,'rep-toolbar-actions');
  const videoLabel=el('label',null,'rep-video-toggle');
  const videoOnly=el('input');videoOnly.type='checkbox';videoOnly.id='filter-video';videoOnly.checked=params.get('video')==='1';
  add(videoLabel,videoOnly,el('span',`영상 있는 곡만 (${videoSongCount})`));
  const expandAll=el('button','모두 펼치기','text-button');expandAll.type='button';
  const reset=el('button','필터 초기화','text-button');reset.type='button';
  add(tools,videoLabel,expandAll,reset);
  add(bar,count,tools);
  const results=el('div');results.id='song-results';
  add(main,form,genreBar,bar,results);
  main.append(el('p','멤버 필터는 공연별 목록에서 확인된 참여 기록을 보여줍니다. 일부 출연진은 확인 중입니다.','source-note'));
  const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim();
  function matches(c,e) {
    return (!year.value || c.year===Number(year.value)) && (!member.value || e.credits.some(cr=>cr.memberId===member.value)) && (!format.value || e.formats.includes(format.value));
  }
  let allExpanded=false;
  function updateExpandButton() {
    const cards=[...results.querySelectorAll('.song-card')];
    expandAll.hidden=!cards.length;
    allExpanded=cards.length>0 && cards.every(d=>d.open);
    expandAll.textContent=allExpanded?'모두 접기':'모두 펼치기';
  }
  function render(updateUrl=false) {
    results.replaceChildren();let n=0;const q=normalize(query.value);
    const matched=[];
    for(const song of repSongs) {
      const meta=songMeta.get(song.id);
      if(activeGenre && meta.group!==activeGenre) continue;
      const haystack=[song.title,...(song.aliases || []),song.artistCredit || '',song.composer || '',song.genre || '',meta.group || '',song.note || ''];
      if(q && !haystack.some(t=>normalize(t).includes(q))) continue;
      const rows=meta.allRows.filter(({c,e})=>matches(c,e));if(!rows.length)continue;
      const hasCompletedVideo=rows.some(({c,e})=>concertStatus(c)==='completed' && Boolean(parseYoutubeInfo(e.videoUrl)));
      if(videoOnly.checked && !hasCompletedVideo) continue;
      matched.push({song,meta,rows,hasCompletedVideo,completedRows:rows.filter(({c})=>concertStatus(c)==='completed').length});
    }
    if(sort.value==='popular')matched.sort((a,b)=>b.completedRows-a.completedRows || b.rows.length-a.rows.length || a.song.title.localeCompare(b.song.title,'ko'));
    else if(sort.value==='title')matched.sort((a,b)=>a.song.title.localeCompare(b.song.title,'ko'));
    for(const {song,rows,hasCompletedVideo,completedRows} of matched) {
      n++;
      const card=el('details',null,'song-card');card.id=song.id;
      const metaRow=add(el('span',null,'song-meta-line'),
        el('small',song.artistCredit || song.composer || '작곡 정보 확인 중'),
        song.genre?pill(song.genre,'navy'):null);
      const title=add(el('span'),el('strong',song.title),metaRow);
      const badges=el('span',null,'song-badges');
      if(hasCompletedVideo)badges.append(pill('영상','video-pill'));
      const countText=completedRows>0?`완료 ${completedRows}회${rows.length>completedRows?` · 전체 ${rows.length}`:''}`:'취소·예정만';
      badges.append(el('span',countText,`history-count${completedRows===0?' is-muted-status':''}`));
      add(card,add(el('summary'),title,badges),
        add(el('div',null,'song-body'),songInformation(song),...rows.map(({c,e})=>history(c,e))));
      card.addEventListener('toggle',updateExpandButton);
      results.append(card);
    }
    count.textContent=`${n}곡 · 선택한 조건의 공연 기록`;
    if(!n)results.append(el('p','조건에 맞는 곡이 없습니다. 검색어나 필터를 바꿔 주세요.','empty-state'));
    updateExpandButton();
    if(updateUrl) {
      const next=new URLSearchParams();
      for(const [k,v] of [['q',query.value],['year',year.value],['member',member.value],['format',format.value],['genre',activeGenre],['sort',sort.value==='default'?'':sort.value],['video',videoOnly.checked?'1':'']])if(v)next.set(k,v);
      window.history.replaceState(null,'',`repertoire.html${next.size?'?'+next:''}${location.hash}`);
    }
    revealHash(false);
  }
  query.addEventListener('input',()=>render(true));
  [year,member,format,sort,videoOnly].forEach(s=>s.addEventListener('change',()=>render(true)));
  expandAll.addEventListener('click',()=>{
    const targetOpen=!allExpanded;
    results.querySelectorAll('.song-card').forEach(d=>{d.open=targetOpen;});
    updateExpandButton();
  });
  reset.addEventListener('click',()=>{query.value='';year.value='';member.value='';format.value='';sort.value='default';activeGenre='';videoOnly.checked=false;syncGenreChips();render(true);query.focus();});
  render();
}
function concertThumbInfo(c) {
  const photos=performancePhotos(c);
  const cover=photos.find(p=>p.placement==='cover') || photos[0];
  if(cover)return {path:cover.path,alt:cover.alt,fit:'cover'};
  const poster=(c.media || []).find(m=>m.reviewed===true && m.type==='image' && m.label?.includes('포스터') && safeMedia(m.path));
  if(poster)return {path:poster.path,alt:`${c.title} 포스터`,fit:'contain'};
  return null;
}
function visibleMembers() { return members.filter(m=>m.showInIntroduction!==false); }
function memberSongRoles(entry, memberId) {
  return [...new Set((entry.credits || []).filter(cr=>cr.memberId===memberId).map(cr=>cr.role))];
}
function computeMemberSummary(m) {
  const visibleMap=new Map(visibleMembers().map(x=>[x.id,x]));
  const completedConcertsList=ordered(concerts.filter(c=>concertStatus(c)==='completed')).reverse();
  const otherConcertsList=ordered(concerts.filter(c=>concertStatus(c)!=='completed')).reverse();
  const completedEntries=[];
  const otherEntries=[];
  const partnerCounts=new Map();
  for(const c of completedConcertsList) {
    for(const e of c.setlist) {
      if(e.kind!=='song' || !(e.credits || []).some(cr=>cr.memberId===m.id))continue;
      completedEntries.push({c,e});
      const coIds=new Set((e.credits || []).map(cr=>cr.memberId).filter(id=>id!==m.id && visibleMap.has(id)));
      for(const coId of coIds)partnerCounts.set(coId,(partnerCounts.get(coId)||0)+1);
    }
  }
  for(const c of otherConcertsList) {
    for(const e of c.setlist) {
      if(e.kind!=='song' || !(e.credits || []).some(cr=>cr.memberId===m.id))continue;
      otherEntries.push({c,e});
    }
  }
  const completedConcerts=completedConcertsList.filter(c=>
    completedEntries.some(x=>x.c.id===c.id) || (c.participants || []).some(p=>p.memberId===m.id));
  const otherConcerts=otherConcertsList.filter(c=>
    otherEntries.some(x=>x.c.id===c.id) || (c.participants || []).some(p=>p.memberId===m.id));
  const uniqueSongs=new Set(completedEntries.map(x=>x.e.songId).filter(Boolean));
  const videoEntries=completedEntries.filter(x=>Boolean(parseYoutubeInfo(x.e.videoUrl)));
  const partners=[...partnerCounts.entries()]
    .map(([id,count])=>({member:visibleMap.get(id),count}))
    .sort((a,b)=>b.count-a.count || memberName(a.member).localeCompare(memberName(b.member)))
    .slice(0,3);
  return {completedConcerts,completedEntries,otherConcerts,otherEntries,uniqueSongs,videoEntries,partners};
}
function computeBandDuos() {
  const visibleMap=new Map(visibleMembers().map(x=>[x.id,x]));
  const pairCounts=new Map();
  for(const c of concerts) {
    if(concertStatus(c)!=='completed')continue;
    for(const e of c.setlist) {
      if(e.kind!=='song')continue;
      const ids=[...new Set((e.credits || []).map(cr=>cr.memberId).filter(id=>visibleMap.has(id)))].sort();
      for(let i=0;i<ids.length;i++) {
        for(let j=i+1;j<ids.length;j++) {
          const key=`${ids[i]}|${ids[j]}`;
          pairCounts.set(key,(pairCounts.get(key)||0)+1);
        }
      }
    }
  }
  return [...pairCounts.entries()]
    .map(([key,count])=>{const [a,b]=key.split('|');return {members:[visibleMap.get(a),visibleMap.get(b)],count};})
    .sort((a,b)=>b.count-a.count)
    .slice(0,4);
}
function memberAvatarThumb(member, className='member-chip-avatar') {
  const avatar=image(member.avatar,'',className);
  if(facePortraits.has(member.avatar)){avatar.classList.add('face-crop');avatar.dataset.memberId=member.id;}
  return avatar;
}
function memberVideoCard(c, e) {
  const info=parseYoutubeInfo(e.videoUrl);
  if(!info)return null;
  const title=e.title || songMap.get(e.songId)?.title || e.originalTitle;
  const thumbInfo=concertThumbInfo(c);
  const card=el('article',null,'video-showcase-card');
  const trigger=el('button',null,'video-showcase-trigger');trigger.type='button';
  trigger.setAttribute('aria-label',`${title} 공연 영상 재생`);
  if(thumbInfo) {
    const thumb=image(thumbInfo.path,thumbInfo.alt,`video-showcase-thumb${thumbInfo.fit==='contain'?' is-poster':''}`);
    trigger.append(thumb);
  } else {
    const fallback=el('span',null,'video-showcase-thumb is-typographic');
    add(fallback,el('small',c.no?`NO.${c.no}`:'LIVE'),el('strong',c.venue));
    trigger.append(fallback);
  }
  const play=el('span',null,'video-play-badge');play.append(playIcon());
  add(trigger,play,info.startLabel?el('span',info.startLabel,'video-time-badge'):null);
  trigger.addEventListener('click',()=>openYoutubeDialog(info,title,trigger));
  const body=el('div',null,'video-showcase-body');
  const actions=el('div',null,'video-showcase-actions');
  const watch=el('button','영상 재생','');watch.type='button';
  watch.addEventListener('click',()=>openYoutubeDialog(info,title,watch));
  add(actions,watch,external('YouTube ↗',info.url));
  const meta=`${c.date?c.date.replace(/-/g,'.'):c.year} · ${c.venue}`;
  add(body,el('span',meta,'video-showcase-meta'),el('h3',title),actions);
  add(card,trigger,body);
  return card;
}
function memberOverviewPanel() {
  const box=el('div',null,'member-overview');
  const shown=visibleMembers();
  const regularDone=concerts.filter(c=>!c.unitEventId && concertStatus(c)==='completed').length;
  const unitDone=unitPerformances.filter(u=>u.status==='completed').length;
  const videoTotal=concerts.filter(c=>concertStatus(c)==='completed').reduce((sum,c)=>sum+c.setlist.filter(e=>Boolean(parseYoutubeInfo(e.videoUrl))).length,0);
  add(box,el('p','DOKBAEK HARMONY','eyebrow'),el('h2','우리의 하모니 한눈에 보기'),
    el('p','위 멤버 카드를 누르면 개인별 완료 무대와 연주 영상, 함께 자주 맞춘 멤버를 자세히 볼 수 있습니다.','muted'));
  const statsRow=el('div',null,'member-stats-grid');
  for(const [val,label,note] of [
    [`${shown.length}명`,'함께하는 멤버','소개 공개 멤버'],
    [`${regularDone+unitDone}회`,'완료된 전체 무대',`정규 ${regularDone} · 작은 무대 ${unitDone}`],
    [`${videoTotal}편`,'연결된 공연 영상','바로 재생 가능']
  ]) {
    statsRow.append(add(el('div',null,'member-stat-card'),el('b',val),el('span',label),el('small',note)));
  }
  box.append(statsRow);
  const duos=computeBandDuos();
  if(duos.length) {
    const duoWrap=el('div',null,'member-duos');
    duoWrap.append(el('h3','자주 함께 호흡을 맞춘 조합'));
    const grid=el('div',null,'member-duo-grid');
    for(const duo of duos) {
      const [a,b]=duo.members;
      const card=el('div',null,'member-duo-card');
      const avatars=add(el('div',null,'member-duo-avatars'),memberAvatarThumb(a,'credit-avatar'),memberAvatarThumb(b,'credit-avatar'));
      const names=add(el('div',null,'member-duo-names'),link(memberName(a),`#${a.id}`),el('span','×'),link(memberName(b),`#${b.id}`));
      add(card,avatars,add(el('div',null,'member-duo-copy'),names,el('small',`완료 무대 ${duo.count}곡 함께`)));
      grid.append(card);
    }
    duoWrap.append(grid);
    box.append(duoWrap);
  }
  return box;
}
function memberPage() {
  const roleText=m=>m.roles.join(', ');
  const shown=visibleMembers();
  const summaries=new Map(shown.map(m=>[m.id,computeMemberSummary(m)]));
  main.append(heading('여섯 사람, 서로 다른 이야기.','OUR MEMBERS','집단적독백 멤버를 소개합니다. 멤버를 선택하면 참여 무대, 연주 영상, 함께 자주 맞춘 멤버를 볼 수 있습니다.'));
  const grid=el('div',null,'member-grid');
  for(const m of shown) {
    const summary=summaries.get(m.id);
    const a=link('',`#${m.id}`,'member-card');a.dataset.member=m.id;
    const meta=`무대 ${summary.completedConcerts.length}회${summary.videoEntries.length?` · 영상 ${summary.videoEntries.length}편`:''}`;
    add(a,image(m.avatar,''),el('h3',memberName(m)),el('p',roleText(m)),el('small',meta,'member-card-meta'));
    grid.append(a);
  }
  main.append(grid);
  const detail=el('section',null,'member-detail');detail.id='member-detail';detail.setAttribute('aria-live','polite');main.append(detail);
  function choose() {
    const m=memberMap.get(hashId());
    grid.querySelectorAll('a').forEach(a=>a.setAttribute('aria-current',String(a.dataset.member===m?.id)));
    detail.replaceChildren();
    if(!m || m.showInIntroduction===false) {
      detail.append(memberOverviewPanel());
      return;
    }
    const summary=summaries.get(m.id) || computeMemberSummary(m);
    // 1) Profile header
    const head=el('div',null,'member-profile-head');
    const avatarBox=image(m.avatar,`${memberName(m)} 캐릭터 일러스트`,'member-profile-avatar');
    const info=el('div',null,'member-profile-info');
    const rolePills=add(el('div',null,'member-role-pills'),...m.roles.map(role=>pill(role,'navy')));
    const actions=add(el('div',null,'actions'),link(`${memberName(m)} 참여곡 레퍼토리 ↗`,`repertoire.html?member=${m.id}`,'button'));
    add(info,el('p','DOKBAEK MEMBER','eyebrow'),el('h2',`${memberName(m)}의 무대`),rolePills,actions);
    add(head,avatarBox,info);
    detail.append(head);
    // 2) Summary metrics
    const statsGrid=el('div',null,'member-stats-grid');
    for(const [val,label,note] of [
      [`${summary.completedConcerts.length}회`,'완료된 무대','정규 · 작은 무대 포함'],
      [`${summary.uniqueSongs.size}곡`,'참여 레퍼토리',`누적 ${summary.completedEntries.length}건 연주`],
      [`${summary.videoEntries.length}편`,'연결된 영상','여기서 바로 재생']
    ]) {
      statsGrid.append(add(el('div',null,'member-stat-card'),el('b',val),el('span',label),el('small',note)));
    }
    detail.append(statsGrid);
    // 3) Frequent partners (visible members only)
    if(summary.partners.length) {
      const partnerBox=el('div',null,'member-partners');
      partnerBox.append(el('h3','함께 자주 맞춘 멤버'));
      const chips=el('div',null,'member-partner-chips');
      for(const {member:partner,count} of summary.partners) {
        const chip=link('',`#${partner.id}`,'member-partner-chip');
        add(chip,memberAvatarThumb(partner,'credit-avatar'),add(el('span',null,'member-partner-copy'),el('strong',memberName(partner)),el('small',`${count}곡 함께`)));
        chips.append(chip);
      }
      partnerBox.append(chips);
      detail.append(partnerBox);
    }
    // 4) Accessible tabs separating completed stages, videos, and scheduled/cancelled records
    const tabSpecs=[
      {id:'stages',label:`완료된 무대 (${summary.completedConcerts.length})`},
      ...(summary.videoEntries.length?[{id:'videos',label:`영상 모아보기 (${summary.videoEntries.length})`}]:[]),
      ...(summary.otherConcerts.length?[{id:'other',label:`예정·취소 기록 (${summary.otherConcerts.length})`}]:[])
    ];
    const tablist=el('div',null,'member-tabs');tablist.setAttribute('role','tablist');tablist.setAttribute('aria-label',`${memberName(m)} 기록 분류`);
    const panels=new Map();
    const buttons=[];
    const selectTab=targetId=>{
      for(const btn of buttons) {
        const active=btn.dataset.tab===targetId;
        btn.setAttribute('aria-selected',String(active));
        btn.tabIndex=active?0:-1;
      }
      for(const [pid,panel] of panels)panel.hidden=pid!==targetId;
    };
    tabSpecs.forEach((spec,idx)=>{
      const btn=el('button',spec.label,'member-tab');
      btn.type='button';btn.id=`member-tab-${spec.id}`;btn.dataset.tab=spec.id;
      btn.setAttribute('role','tab');btn.setAttribute('aria-controls',`member-panel-${spec.id}`);
      btn.addEventListener('click',()=>selectTab(spec.id));
      btn.addEventListener('keydown',event=>{
        if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
        event.preventDefault();
        const next=(idx+(event.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
        selectTab(buttons[next].dataset.tab);buttons[next].focus();
      });
      buttons.push(btn);tablist.append(btn);
      const panel=el('div',null,'member-tab-panel');
      panel.id=`member-panel-${spec.id}`;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',btn.id);
      panels.set(spec.id,panel);
    });
    // Completed stages grouped by concert (newest first, first concert open)
    const stagesPanel=panels.get('stages');
    if(!summary.completedConcerts.length) stagesPanel.append(el('p','확인된 완료 무대 기록이 아직 없습니다.','empty-state'));
    summary.completedConcerts.forEach((c,index)=>{
      const group=el('details',null,'member-concert-group');
      if(index===0)group.open=true;
      const items=summary.completedEntries.filter(x=>x.c.id===c.id).map(x=>x.e);
      const summaryRow=el('summary',null,'member-concert-summary');
      const badge=c.unitEventId?'작은 무대':(c.no?`No.${c.no}`:'공연');
      const titleWrap=add(el('span',null,'member-concert-title'),pill(badge,'navy'),el('strong',c.title));
      add(summaryRow,el('span',dateText(c),'member-concert-date'),titleWrap,el('small',`${items.length}곡`,'member-concert-count'));
      group.append(summaryRow);
      const body=el('div',null,'member-concert-body');
      const meta=add(el('p',null,'member-concert-meta'),venueLink(c.venue),link('공연 기록 보기 ↗',c.unitEventId?`unit.html#${c.unitEventId}`:concertLink(c)));
      body.append(meta);
      if(items.length) {
        const list=el('ul',null,'member-song-list');
        for(const e of items) {
          const li=el('li',null,'member-song-row');
          const songTitle=e.title || songMap.get(e.songId)?.title || e.originalTitle;
          const roles=memberSongRoles(e,m.id);
          const coNames=[...new Set((e.credits || []).filter(cr=>cr.memberId!==m.id).map(cr=>memberMap.get(cr.memberId)).filter(x=>x && x.showInIntroduction!==false).map(memberName))];
          const left=el('div',null,'member-song-info');
          const headingRow=el('div',null,'member-song-heading');
          headingRow.append(e.songId?link(songTitle,`repertoire.html?member=${m.id}#${e.songId}`):el('strong',songTitle));
          if(e.isEncore)headingRow.append(pill('앵콜','red'));
          for(const f of e.formats || [])headingRow.append(pill(f));
          add(left,headingRow,el('small',[roles.join(' · '),coNames.length?`함께 · ${coNames.join(', ')}`:''].filter(Boolean).join('  |  ')));
          const right=el('div',null,'member-song-actions');
          const vInfo=parseYoutubeInfo(e.videoUrl);
          if(vInfo) {
            const playBtn=el('button','영상 보기','button member-video-btn');playBtn.type='button';
            playBtn.addEventListener('click',()=>openYoutubeDialog(vInfo,songTitle,playBtn));
            add(right,playBtn,external('YouTube ↗',vInfo.url));
          }
          add(li,left,right);list.append(li);
        }
        body.append(list);
      }
      group.append(body);
      stagesPanel.append(group);
    });
    // Videos tab
    const videosPanel=panels.get('videos');
    if(videosPanel) {
      const vGrid=el('div',null,'member-video-grid');
      for(const {c,e} of summary.videoEntries) {
        const card=memberVideoCard(c,e);
        if(card)vGrid.append(card);
      }
      videosPanel.append(vGrid);
    }
    // Scheduled / Cancelled tab
    const otherPanel=panels.get('other');
    if(otherPanel) {
      otherPanel.append(el('p','완료된 무대 집계와는 별도로 예정 또는 취소된 공연의 프로그램 기록을 보관합니다.','muted'));
      for(const c of summary.otherConcerts) {
        const group=el('details',null,'member-concert-group is-other');
        const items=summary.otherEntries.filter(x=>x.c.id===c.id).map(x=>x.e);
        const notice=concertNotice(c) || '일정 확인';
        const summaryRow=el('summary',null,'member-concert-summary');
        add(summaryRow,el('span',dateText(c),'member-concert-date'),add(el('span',null,'member-concert-title'),pill(notice,'red'),el('strong',c.title)),el('small',`${items.length}곡`,'member-concert-count'));
        group.append(summaryRow);
        const body=el('div',null,'member-concert-body');
        body.append(add(el('p',null,'member-concert-meta'),venueLink(c.venue),link('공연 안내 보기 ↗',concertLink(c))));
        if(items.length) {
          const list=el('ul',null,'member-song-list');
          for(const e of items) {
            const songTitle=e.title || songMap.get(e.songId)?.title || e.originalTitle;
            const roles=memberSongRoles(e,m.id);
            const li=el('li',null,'member-song-row');
            add(li,add(el('div',null,'member-song-info'),el('span',songTitle),el('small',roles.join(' · '))),pill(evidenceLabels[e.evidenceStatus] || '계획','navy'));
            list.append(li);
          }
          body.append(list);
        }
        group.append(body);
        otherPanel.append(group);
      }
    }
    add(detail,tablist,...panels.values());
    selectTab('stages');
    if(hashId()===m.id)detail.scrollIntoView({block:'nearest'});
  }
  window.addEventListener('hashchange',choose); choose();
}
function about() {
  main.append(heading('기타를 함께 즐기는 사람들.','ABOUT DOKBAEK','익숙한 노래와 재즈, 영화음악과 작은 소품곡. 클래식 기타를 매개로 만나 음악을 즐기는 밴드입니다.'));
  const moment=(path,alt,caption,eager=false)=>add(el('figure',null,'about-moment'),image(path,alt,'',eager),el('figcaption',caption));
  main.append(moment('image/따뜻한 기타 앙상블 리허설.png','연습실에서 함께 클래식 기타를 연주하는 다섯 사람의 일러스트','서로의 소리에 귀 기울이며, 함께 맞춰 가는 시간.',true));
  const prose=el('div',null,'prose');
  add(prose,el('h2','이름에 담은 이야기'),el('p','‘집단적 독백’은 여럿이 함께 있어도 각자 자기 이야기를 하는 모습을 가리킵니다. 밴드의 대화도 종종 그렇게 흘러갑니다.'),el('p','하지만 연주할 때는 다릅니다. 서로 다른 소리와 표현을 듣고 맞추며, 하나의 음악을 만들어 갑니다. 집단적독백이라는 이름에는 그 즐거움이 담겨 있습니다.'),el('h2','우리가 남기는 기록'),el('p','작은 가족음악회에서 공개 무대까지, 기타와 노래에 짧은 낭송을 더하며 공연을 준비합니다. 이곳에는 공연의 이야기와 프로그램, 곡마다 이어지는 무대의 이력을 모읍니다.'),el('p','확인된 연주와 인쇄 프로그램, 진행 계획을 구분해 기록합니다. 아직 확인되지 않은 내용은 천천히 채워 갑니다.'),el('p','서로 다른 소리, 함께 쓰는 음악.','about-signature'));
  const moments=el('div',null,'about-moments');
  add(moments,
    moment('image/카페에서 함께한 따뜻한 셀카.png','카페에 모여 음료와 디저트를 즐기는 멤버들의 단체 셀카 일러스트','음악 밖에서도 이어지는, 우리의 이야기.'),
    moment('image/따뜻한 음악실 단체 셀카.png','기타와 악보가 있는 음악실에서 함께 웃는 멤버들의 단체 셀카 일러스트','기타와 웃음이 함께하는 연습실.'),
    moment('image/따뜻한 한식당 단체 셀카.png','한식당에서 음식을 나누며 함께 웃는 멤버들의 단체 셀카 일러스트','함께 먹고 웃으며, 또 하나의 추억을 쌓습니다.'));
  prose.insertBefore(moments,prose.querySelectorAll('h2')[1]);
  main.append(prose);
}
function hashId() { try{return decodeURIComponent(location.hash.slice(1));}catch{return '';} }
function initArchiveMotion() {
  if(page!=='archive')return;
  const album=main.querySelector('.album-cover'), timeline=main.querySelector('.concert-timeline');
  if(!album || !timeline)return;
  const art=album.querySelector('.album-art');
  const rows=[...timeline.children];
  const pending=new Set();
  const controller=new AbortController();
  const options={signal:controller.signal};
  let observer;
  // Visibility is never conditional on the observer: animate only upon entry.
  // A failed setup, hash jump, restored page or preference change stays readable.
  const stop=()=>{
    observer?.disconnect();controller.abort();pending.clear();
    album.classList.remove('cover-entering');art.classList.remove('strings-playing');
    timeline.classList.remove('timeline-drawing');
    rows.forEach(row=>row.classList.remove('timeline-entering'));
  };
  try {
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const restored=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
    if(reduced.matches || location.hash || restored)return;
    reduced.addEventListener('change',stop,options);
    window.addEventListener('pagehide',stop,options);
    window.addEventListener('hashchange',stop,options);
    const playStrings=()=>{
      if(!reduced.matches && !art.classList.contains('strings-playing'))art.classList.add('strings-playing');
    };
    art.addEventListener('animationend',event=>{
      if(event.target===art && event.animationName==='cover-enter')album.classList.remove('cover-entering');
      if(event.target.classList.contains('guitar-string-6'))art.classList.remove('strings-playing');
    },options);
    if(window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      art.addEventListener('pointerenter',playStrings,options);
      // Keep the decoration out of the tab order; existing cover links can trigger it.
      album.addEventListener('focusin',playStrings,options);
    }
    album.classList.add('cover-entering');playStrings();
    if(!('IntersectionObserver' in window))return;
    const visibleNow=node=>{
      const rect=node.getBoundingClientRect();
      return rect.top<innerHeight && rect.bottom>0;
    };
    if(!visibleNow(timeline))pending.add(timeline);
    rows.forEach(row=>{if(!visibleNow(row))pending.add(row);});
    observer=new IntersectionObserver(entries=>{
      try {
        let animated=0;
        for(const entry of entries) {
          if(!entry.isIntersecting || !pending.has(entry.target))continue;
          pending.delete(entry.target);observer.unobserve(entry.target);
          // Skip delayed deliveries/fast jumps near the top; cap work per frame.
          if(performance.now()-entry.time>160 || entry.boundingClientRect.top<innerHeight*.2)continue;
          if(entry.target===timeline)timeline.classList.add('timeline-drawing');
          else if(animated++<4)entry.target.classList.add('timeline-entering');
        }
        if(!pending.size)observer.disconnect();
      } catch {stop();}
    },{threshold:0,rootMargin:'0px 0px -24px 0px'});
    pending.forEach(node=>observer.observe(node));
    timeline.addEventListener('focusin',event=>{
      const row=event.target.closest('li');
      if(row){row.classList.remove('timeline-entering');pending.delete(row);observer.unobserve(row);}
    },options);
    timeline.addEventListener('animationend',event=>{
      if(event.animationName==='timeline-enter')event.target.classList.remove('timeline-entering');
      if(event.animationName==='timeline-line')timeline.classList.remove('timeline-drawing');
    },options);
  } catch {stop();}
}
function revealHash(scroll=true) {
  if(page==='members')return;
  const target=document.getElementById(hashId());if(!target)return;
  let node=target;
  while(node){if(node.tagName==='DETAILS')node.open=true;node=node.parentElement;}
  if(scroll)requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
}
window.addEventListener('hashchange',()=>revealHash());
const menu=document.querySelector('.menu-toggle');
// Reserve the actual sticky header height, including enlarged text or an open menu.
const headerObserver=new ResizeObserver(([entry])=>{
  document.documentElement.style.setProperty('--header-offset',`${entry.target.getBoundingClientRect().height+16}px`);
});
headerObserver.observe(document.querySelector('.site-header'));
menu.addEventListener('click',()=>{const expanded=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(expanded));document.querySelector('#main-nav').classList.toggle('is-open',expanded);});
function closeMenu(focus=false) {
  menu.setAttribute('aria-expanded','false');document.querySelector('#main-nav').classList.remove('is-open');
  if(focus)menu.focus();
}
document.addEventListener('click',event=>{if(menu.getAttribute('aria-expanded')==='true' && !event.target.closest('.site-header'))closeMenu();});
document.querySelector('#main-nav').addEventListener('click',event=>{if(event.target.closest('a'))closeMenu();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){menu.setAttribute('aria-expanded','false');document.querySelector('#main-nav').classList.remove('is-open');menu.focus();}});
document.querySelectorAll('#main-nav a').forEach(a=>{if(a.getAttribute('href').split(/[.?]/)[0]===page)a.setAttribute('aria-current','page');});
async function load(path) { const response=await fetch(path);if(!response.ok)throw new Error(`자료를 불러오지 못했습니다 (${response.status})`);return response.json(); }
const footerInquiry=link(`공연 문의 · ${inquiryEmail}`,inquiryMailto,'footer-inquiry');
document.querySelector('.site-footer').insertBefore(footerInquiry,document.querySelector('.site-footer>small'));
try {
  [site,members,songs]=await Promise.all(['data/site.json','data/members.json','data/songs.json'].map(load));
  activeTheme=site.theme==='christmas'?'christmas':'default';
  applyTheme(activeTheme);
  initSeasonDecor();
  site.years.sort((a,b)=>b.year-a.year);
  concerts=(await Promise.all(site.years.map(y=>load(y.file)))).flat().filter(c=>['public','public-summary'].includes(c.visibility));
  memberMap=new Map(members.map(m=>[m.id,m]));songMap=new Map(songs.map(s=>[s.id,s]));sourceMap=new Map(site.sources.map(s=>[s.id,s]));
  try {unitPerformances=checkUnitData(await load('data/unit-performances.json'));}
  catch(error){unitError=error;console.error('작은 무대 데이터 로드 실패:',error);}
  concerts.push(...unitPerformances.map(unitConcert));
  for(const c of concerts) {
    if(!site.years.some(y=>y.year===c.year))site.years.push({year:c.year,title:'공연 기록',phrase:'함께 나눈 음악의 순간',description:`${c.year}년에 함께한 공연과 작은 무대의 기록입니다.`});
  }
  site.years.sort((a,b)=>b.year-a.year);
  if(page!=='yearend-2026') {
    main.replaceChildren();
    ({index:home,archive,concert:concertPage,unit:unitPage,repertoire,members:memberPage,about}[page] || home)();
  }
  if(unitError && ['archive','concert','repertoire','members'].includes(page))main.prepend(unitLoadNotice());
  const channelIcons={YouTube:'image/youtube.png',Instagram:'image/instagram.png'};
  for(const c of site.channels){
    const channelLink=external(c.label,c.url);
    if(channelIcons[c.label]){
      const icon=el('img');icon.src=channelIcons[c.label];icon.alt=c.label;icon.width=32;icon.height=32;icon.className='channel-icon';
      channelLink.replaceChildren(icon);
      channelLink.setAttribute('aria-label',`${c.label} 공식 채널 (새 창)`);
    }
    document.querySelector('#footer-links').append(channelLink);
  }
  initThemeToggle();
  revealHash();
  initArchiveMotion();
} catch(error) {
  if(page!=='yearend-2026')main.replaceChildren(add(el('div',null,'error'),el('h1','기록을 불러오지 못했습니다.'),el('p',location.protocol==='file:'?'로컬 서버로 사이트를 열어 주세요. README의 실행 방법을 참고하세요.':'잠시 후 새로고침해 주세요. 자료 파일을 확인해야 할 수 있습니다.'),link('다시 열기',location.href,'button')));
  console.error(error);
}
