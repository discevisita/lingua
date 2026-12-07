/* LINGUA PATHWAY — explicit A1 > Units > Lessons navigation */
(() => {
  "use strict";
  const units = [
    {id:"u1",title:"Tanışma ve kişisel bilgiler",lessons:["a1-10","a1-09"]},
    {id:"u2",title:"İnsanlar, nesneler ve temel isimler",lessons:["a1-11","a1-05","a1-06"]},
    {id:"u3",title:"Ev, çevre ve kişisel tercihler",lessons:["a1-07","a1-15"]},
    {id:"u4",title:"Sorular, saatler ve günlük yönergeler",lessons:["a1-08","a1-12"]},
    {id:"u5",title:"Günlük rutinler ve şu an yapılanlar",lessons:["a1-01","a1-02"]},
    {id:"u6",title:"Yetenekler, ricalar ve günlük hizmetler",lessons:["a1-13","a1-16"]},
    {id:"u7",title:"Yiyecek, miktar ve alışveriş",lessons:["a1-14","a1-17"]},
    {id:"u8",title:"Günlük metinleri anlama ve yazma",lessons:["a1-int-01","a1-int-02"]},
    {id:"u9",title:"Geçmiş ve seyahat deneyimleri",lessons:["a1-03","a1-04","a1-18"]}
  ];
  let activeUnitId=null, activeLessonId=null;
  const grid=document.getElementById("courseGrid"), panel=document.getElementById("lessonDetail"), badge=document.getElementById("activeLessonBadge");
  if(!grid||!panel)return;
  const style=document.createElement("style");
  style.textContent=".pathway-hierarchy{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:.45rem;margin:0 0 .35rem;padding:.15rem .1rem;color:var(--text-muted,#9aa8ba);font-size:.88rem;font-weight:650}.pathway-hierarchy strong{color:var(--text,#f4f6fa)}.pathway-hierarchy .pathway-separator{opacity:.55}.pathway-lesson-index{white-space:nowrap}";
  document.head.appendChild(style);
  function locationFor(id){const i=units.findIndex(u=>u.lessons.includes(id));return i<0?null:{unit:units[i],unitNumber:i+1,lessonNumber:units[i].lessons.indexOf(id)+1};}
  function breadcrumb(parts){const nav=document.createElement("nav");nav.className="pathway-hierarchy";nav.setAttribute("aria-label","Ders konumu");parts.forEach((part,i)=>{if(i){const sep=document.createElement("span");sep.className="pathway-separator";sep.textContent="›";nav.appendChild(sep);}const el=document.createElement(i===parts.length-1?"strong":"span");el.textContent=part;nav.appendChild(el);});return nav;}
  function decorate(){
    const unitList=!!grid.querySelector("[data-unit]"), lessonList=!!grid.querySelector("[data-open]"), levelList=!!grid.querySelector("[data-level]");
    grid.querySelector(".pathway-hierarchy")?.remove();
    if(unitList)grid.prepend(breadcrumb(["A1","Üniteler"]));
    else if(lessonList&&activeUnitId){const i=units.findIndex(u=>u.id===activeUnitId);if(i>=0){grid.prepend(breadcrumb(["A1","Üniteler",(i+1)+". Ünite"]));grid.querySelectorAll("[data-open]").forEach((card,n)=>{const number=card.querySelector(".lesson-number");if(number){number.textContent=(n+1)+". Ders";number.classList.add("pathway-lesson-index");}});}}
    if(levelList){/* Keep level selection visually uncluttered. */}
    if(panel.classList.contains("open")&&activeLessonId){const loc=locationFor(activeLessonId);if(loc){const head=panel.querySelector(".detail-head");if(head){head.querySelector(".pathway-hierarchy")?.remove();head.prepend(breadcrumb(["A1","Üniteler",loc.unitNumber+". Ünite",loc.lessonNumber+". Ders"]));const pill=head.querySelector(".pill");if(pill){const minutes=pill.textContent.match(/(\d+)\s*dk/i)?.[1];pill.textContent="A1 · "+loc.unitNumber+". Ünite · "+loc.lessonNumber+". Ders"+(minutes?" · "+minutes+" dk":"");}}if(badge){badge.textContent="A1 · "+loc.unitNumber+". Ünite · "+loc.lessonNumber+". Ders";badge.hidden=false;}}}
  }
  document.addEventListener("click",event=>{const t=event.target instanceof Element?event.target:null;if(!t)return;if(t.closest("#homeNav")){activeUnitId=null;activeLessonId=null;return;}const u=t.closest("[data-unit]");if(u){activeUnitId=u.getAttribute("data-unit");activeLessonId=null;return;}if(t.closest("[data-level]")){activeUnitId=null;activeLessonId=null;return;}const l=t.closest("[data-open]");if(l){activeLessonId=l.getAttribute("data-open");return;}if(t.closest("#globalBackButton")&&!panel.classList.contains("open")&&activeUnitId){activeUnitId=null;activeLessonId=null;}},true);
  const observer=new MutationObserver(decorate);observer.observe(grid,{childList:true,subtree:true});observer.observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style"]});decorate();
})();