(function(){
 "use strict";
 const style=document.createElement("style");
 style.textContent=".lesson-explanation-window .lesson-topic-explanation{display:grid;gap:12px;padding:16px;margin:14px 0;border:1px solid rgba(126,145,177,.28);border-radius:12px;background:rgba(22,34,54,.34)}.lesson-explanation-window .lesson-topic-explanation h4{margin:0 0 2px;font-size:1.08rem}.lesson-explanation-window .lesson-teaching-part{display:grid;gap:6px}.lesson-explanation-window .lesson-teaching-part h5{margin:0;font-size:.96rem;font-weight:800}.lesson-explanation-window .lesson-teaching-part p{margin:0;line-height:1.7}.lesson-explanation-window .lesson-topic-explanation .formula{padding:10px 12px;border-radius:8px;background:rgba(99,125,166,.14)}";
 document.head.appendChild(style);
 const text=node=>String(node&&node.textContent||"").trim();
 function part(title,nodes){
  if(!nodes.length)return null;
  const section=document.createElement("section");section.className="lesson-teaching-part";
  const heading=document.createElement("h5");heading.textContent=title;section.appendChild(heading);
  nodes.forEach(node=>section.appendChild(node));
  return section;
 }
 function formatArticle(article){
  if(article.dataset.clearTeachingFormat==="v1")return;
  const title=article.querySelector(":scope > h4");
  const nodes=[...article.children].filter(node=>node!==title);
  const explanations=[],formulas=[],warnings=[],other=[];
  nodes.forEach(node=>{
   if(node.tagName!=="P"){other.push(node);return;}
   const content=text(node).toLocaleLowerCase("tr");
   if(node.classList.contains("formula")||content.startsWith("cümle kalıbı:")||content.startsWith("formül:"))formulas.push(node);
   else if(content.startsWith("burada dikkat")||content.startsWith("karıştırma:")||content.startsWith("sık yapılan hata")||content.startsWith("dikkat:"))warnings.push(node);
   else explanations.push(node);
  });
  article.replaceChildren();
  if(title)article.appendChild(title);
  const intro=part("1. Konu ne anlatır?",explanations);
  const structure=part("2. Nasıl kullanılır?",formulas);
  const caution=part("3. Dikkat edilmesi gereken nokta",warnings);
  [intro,structure,caution].filter(Boolean).forEach(section=>article.appendChild(section));
  other.forEach(node=>article.appendChild(node));
  if(!intro&&!structure&&!caution){
   const fallback=document.createElement("p");
   fallback.textContent="Bu konunun anlamını ve kullanımını aşağıdaki açıklamadan öğren.";
   article.appendChild(fallback);
  }
  article.dataset.clearTeachingFormat="v1";
 }
 function formatCustomWindow(windowNode){
  if(windowNode.querySelector(".lesson-topic-explanation"))return;
  const title=windowNode.querySelector(":scope > h4");
  const paragraphs=[...windowNode.querySelectorAll(":scope > p")];
  if(!paragraphs.length)return;
  const article=document.createElement("article");article.className="lesson-topic-explanation";
  if(title)article.appendChild(title);
  paragraphs.forEach(node=>article.appendChild(node));
  windowNode.appendChild(article);
 }
 function clean(){
  const root=document.querySelector("#lessonDetail");
  if(!root)return;
  root.querySelectorAll(".teaching-sequence,.teaching-stage-list").forEach(node=>node.remove());
  root.querySelectorAll(".lesson-explanation-window").forEach(formatCustomWindow);
  root.querySelectorAll(".lesson-explanation-window .lesson-topic-explanation").forEach(formatArticle);
  root.querySelectorAll(".lesson-explanation-window .lesson-window-intro").forEach(node=>{
   if(/önce anlam ve iletişim amacı|önce iletişim amacını anla|durumu anla/i.test(text(node)))node.remove();
  });
 }
 const observer=new MutationObserver(clean);
 function start(){
  clean();
  const root=document.querySelector("#lessonDetail");
  if(root)observer.observe(root,{childList:true,subtree:true});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
 window.addEventListener("pageshow",clean);
})();