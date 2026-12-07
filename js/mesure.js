// Mesure d’audience Plausible : sans cookie, données agrégées (voir mentions légales).
// Active seulement sur weareoptio.fr, si OPTIO_CONFIG.plausibleSrc est renseigné.
// Étapes suivies : pages vues (landing, radar), « Rapport demandé » (envoi Tally, dans radar.html),
// « Rendez-vous » (clic vers cal.com), « Rapport d’exemple » (clic vers le rapport d’exemple).
(function(){
  "use strict";
  var cfg=window.OPTIO_CONFIG||{}, src=cfg.plausibleSrc||"";
  window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments);};
  window.plausible.init=window.plausible.init||function(i){window.plausible.o=i||{};};
  if(!src||!/(^|\.)weareoptio\.fr$/.test(location.hostname)) return; // ni en local, ni en test, ni hors ligne
  var s=document.createElement("script"); s.async=true; s.src=src; document.head.appendChild(s);
  window.plausible.init();
  document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest("a[href]"); if(!a) return;
    var h=a.getAttribute("href")||"", page=location.pathname;
    if(/cal\.com\//.test(h)) window.plausible("Rendez-vous",{props:{page:page}});
    else if(/rapport=1/.test(h)) window.plausible("Rapport d’exemple",{props:{page:page}});
  },true);
})();
