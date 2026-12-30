const CACHE='lingua-platform-v436';
const ON_DEMAND_ASSETS=new Set([
  './css/theme.css?v=62','./css/desktop-adaptation.css?v=47','./css/desktop-adaptation.css?v=14','./css/desktop-adaptation.css?v=11','./css/desktop-adaptation.css?v=10','./css/desktop-adaptation.css?v=9',
  './shared/data/language-data.js?v=47','./shared/data/english-club-tv-vocabulary.js?v=1','./shared/data/lexis-filter-taxonomy.js?v=2',
  './shared/data/lexis-filter-metadata.js?v=4','./shared/data/lexis-stage2-metadata.js?v=1',
  './shared/data/lexis-stage2-content.js?v=1','./shared/data/lexis-pos-audit.js?v=3',
  './shared/data/lexis-context-examples.js?v=5','./shared/core/learning-store.js?v=4',
  './shared/core/american-speech.js?v=3','./shared/core/teaching-method.js?v=2',
  './lexis/css/app.css?v=34','./lexis/js/app.js?v=61',
  './context/css/app.css?v=23','./context/css/stories-desktop.css?v=6',
  './context/js/app.js?v=26','./context/stories.js?v=56',
  './pathway/css/app-current.css?v=42','./pathway/js/lesson-content.js?v=3','./pathway/js/lesson-data.js?v=11','./pathway/js/lesson-engine.js?v=6','./pathway/js/app.js?v=151'
]);

const SHELL=[
  './',
  './index.html',
  './assets/lingua-logo.svg',
  './css/platform.css?v=15',
  './css/theme.css?v=62',
  './css/desktop-adaptation.css?v=47',
];

self.addEventListener('install',event=>{
  event.waitUntil(
    caches.open(CACHE)
      .then(cache=>cache.addAll(SHELL))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(
        keys.filter(key=>(key.startsWith('ik-pwa-')||key.startsWith('lingua-platform-'))&&key!==CACHE)
          .map(key=>caches.delete(key))
      ))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  const url=new URL(event.request.url);
  const isDocument=event.request.mode==='navigate';
  const assetKey='./'+url.pathname.slice(1)+url.search;
  const isAppAsset=ON_DEMAND_ASSETS.has(assetKey)||url.pathname.endsWith('/sw.js');

  if(isDocument){
    event.respondWith(
      fetch(event.request,{cache:'no-store'}).then(response=>{
        if(response.ok){
          const copy=response.clone();
          caches.open(CACHE).then(cache=>cache.put(event.request,copy));
        }
        return response;
      }).catch(()=>caches.match(event.request).then(cached=>cached||Response.error()))
    );
    return;
  }

  if(isAppAsset){
    // Versioned assets are immutable: serve a cached copy immediately on repeat visits.
    // A new query-string version naturally bypasses the old cache after a release.
    event.respondWith(
      caches.open(CACHE).then(cache=>cache.match(event.request).then(cached=>{
        if(cached)return cached;
        return fetch(event.request).then(response=>{
          if(response.ok){
            const copy=response.clone();
            cache.put(event.request,copy);
          }
          return response;
        }).catch(()=>Response.error());
      }))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
      if(response.ok){
        const copy=response.clone();
        caches.open(CACHE).then(cache=>cache.put(event.request,copy));
      }
      return response;
    }))
  );
});
