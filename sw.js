const CACHE='lingua-platform-v187';
const FILES=[
 './','./index.html','./lingua-logo.jpg','./css/platform.css?v=5','./css/theme.css?v=18',
 './shared/data/language-data.js?v=38','./shared/data/lexis-filter-taxonomy.js?v=2','./shared/data/lexis-filter-metadata.js?v=4','./shared/data/lexis-pos-audit.js?v=3','./shared/data/lexis-stage2-metadata.js?v=1','./shared/data/lexis-stage2-content.js?v=1','./shared/data/lexis-stage2-metadata.js?v=1','./shared/data/lexis-stage2-content.js?v=1','./shared/core/learning-store.js?v=2','./shared/core/american-speech.js?v=2',
 './lexis/','./lexis/index.html','./lexis/css/app.css?v=23','./lexis/js/app.js?v=38','./lexis/manifest.webmanifest','./shared/data/lexis-context-examples.js?v=4',
 './context/','./context/index.html','./shared/data/lexis-stage2-content.js?v=1','./context/css/app.css?v=13','./context/js/app.js?v=16','./context/stories.js?v=44',
 './pathway/','./pathway/index.html','./shared/data/lexis-stage2-content.js?v=1','./pathway/css/app.css?v=36','./pathway/js/app.js?v=83'
];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('ik-pwa-')||k.startsWith('lingua-platform-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;const u=new URL(event.request.url);const app=u.pathname.endsWith('/')||u.pathname.endsWith('/index.html')||u.pathname.endsWith('.js')||u.pathname.endsWith('.css')||u.pathname.endsWith('/sw.js');if(app){event.respondWith(fetch(event.request,{cache:'no-store'}).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(event.request,c));}return r;}).catch(()=>caches.match(event.request).then(r=>r||Response.error())));return;}event.respondWith(caches.match(event.request).then(r=>r||fetch(event.request)));});
