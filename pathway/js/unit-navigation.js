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
  let activeUnitId=null, activeLessonId=null, decorating=false;
  const grid=document.getElementById("courseGrid"), panel=document.getElementById("lessonDetail"), badge=document.getElementById("activeLessonBadge");
  if(!grid||!panel)return;
  const style=document.createElement("style");
  style.textContent=".pathway-hierarchy{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:.45rem;margin:0 0 .35rem;padding:.15rem .1rem;color:var(--text-muted,#9aa8ba);font-size:.88rem;font-weight:650}.pathway-hierarchy strong{color:var(--text,#f4f6fa)}.pathway-hierarchy .pathway-separator{opacity:.55}.pathway-lesson-index{white-space:nowrap}";
  document.head.appendChild(style);
  function locationFor(id){const i=units.findIndex(u=>u.lessons.includes(id));return i<0?null:{unit:units[i],unitNumber:i+1,lessonNumber:units[i].lessons.indexOf(id)+1};}
  function breadcrumb(parts){
    const nav=document.createElement("nav");nav.className="pathway-hierarchy";nav.setAttribute("aria-label","Ders konumu");
    parts.forEach((part,i)=>{if(i){const sep=document.createElement("span");sep.className="pathway-separator";sep.textContent="›";nav.appendChild(sep);}const el=document.createElement(i===parts.length-1?"strong":"span");el.textContent=part;nav.appendChild(el);});
    return nav;
  }
  function setBreadcrumb(container,parts){
    const current=container.querySelector(":scope > .pathway-hierarchy");
    const expected=parts.join("›");
    if(current&&current.textContent.replace(/\s/g,"")===expected)return;
    current?.remove();
    container.prepend(breadcrumb(parts));
  }
  function decorate(){
    if(decorating)return;
    decorating=true;
    try{
      const unitList=!!grid.querySelector("[data-unit]"), lessonList=!!grid.querySelector("[data-open]"), levelList=!!grid.querySelector("[data-level]");
      const currentGridCrumb=grid.querySelector(":scope > .pathway-hierarchy");
      if(unitList)setBreadcrumb(grid,["A1","Üniteler"]);
      else if(lessonList&&activeUnitId){
        const i=units.findIndex(u=>u.id===activeUnitId);
        if(i>=0){
          setBreadcrumb(grid,["A1","Üniteler","Ü"+(i+1)]);
          grid.querySelectorAll("[data-open]").forEach((card,n)=>{
            const number=card.querySelector(".lesson-number");
            if(number){const label="D"+(n+1);if(number.textContent!==label)number.textContent=label;if(!number.classList.contains("pathway-lesson-index"))number.classList.add("pathway-lesson-index");}
          });
        }
      }else if(currentGridCrumb)currentGridCrumb.remove();
      if(levelList){/* Keep level selection visually uncluttered. */}
      if(panel.classList.contains("open")&&activeLessonId){
        const loc=locationFor(activeLessonId);
        if(loc){
          const head=panel.querySelector(".detail-head");
          if(head){
            setBreadcrumb(head,["A1","Ü"+loc.unitNumber,"D"+loc.lessonNumber]);
            const pill=head.querySelector(".pill");
            if(pill){
              const minutes=pill.textContent.match(/(\d+)\s*dk/i)?.[1];
              const label="A1 · Ü"+loc.unitNumber+" · D"+loc.lessonNumber+(minutes?" · "+minutes+" dk":"");
              if(pill.textContent!==label)pill.textContent=label;
            }
          }
          if(badge){const label="A1 · Ü"+loc.unitNumber+" · D"+loc.lessonNumber;if(badge.textContent!==label)badge.textContent=label;badge.hidden=false;}
        }
      }
    }finally{decorating=false;}
  }
  document.addEventListener("click",event=>{
    const t=event.target instanceof Element?event.target:null;if(!t)return;
    if(t.closest("#homeNav")){activeUnitId=null;activeLessonId=null;return;}
    const u=t.closest("[data-unit]");if(u){activeUnitId=u.getAttribute("data-unit");activeLessonId=null;return;}
    if(t.closest("[data-level]")){activeUnitId=null;activeLessonId=null;return;}
    const l=t.closest("[data-open]");if(l){activeLessonId=l.getAttribute("data-open");return;}
    if(t.closest("#globalBackButton")&&!panel.classList.contains("open")&&activeUnitId){activeUnitId=null;activeLessonId=null;}
  },true);
  const observer=new MutationObserver(()=>{if(!decorating)decorate();});
  observer.observe(grid,{childList:true,subtree:true});
  observer.observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:["class","style"]});
  decorate();
})();