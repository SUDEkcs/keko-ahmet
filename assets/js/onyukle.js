/* Önden yükleme: açılan sayfa bittikten ve tarayıcı boşa düştükten sonra
   sıradaki sayfaları sessizce hazırlar. Veri tasarrufu açıksa ya da bağlantı
   yavaşsa hiçbir şey yapmaz. Sıra: ana sayfa videosu, Ürünler, Galeri. */
(function () {
  "use strict";

  var baglanti = navigator.connection || {};
  if (baglanti.saveData || /2g/.test(baglanti.effectiveType || "")) return;
  var hizli = !baglanti.effectiveType || baglanti.effectiveType === "4g";

  var sayfa = location.pathname.split("/").pop() || "anasayfa.html";
  var sira = ["urunler.html", "galeri.html"].filter(function (s) { return s !== sayfa; });

  function bosta(is) {
    if ("requestIdleCallback" in window) requestIdleCallback(is, { timeout: 3000 });
    else setTimeout(is, 1500);
  }

  function onGetir(adres) {
    var l = document.createElement("link");
    l.rel = "prefetch";
    l.href = adres;
    document.head.appendChild(l);
  }

  window.addEventListener("load", function () {
    bosta(function () {
      /* Ana sayfadaki tanıtım videosunun baş kısmını tamponla. */
      var video = document.querySelector("video[data-onyukle]");
      /* Kullanıcı oynatmaya başladıysa dokunma. */
      if (video && hizli && video.paused && video.readyState === 0) {
        video.preload = "auto";
        video.load();
      }
      /* Sonra diğer sayfaları sırayla hazırla. */
      sira.forEach(function (adres, i) {
        setTimeout(function () { bosta(function () { onGetir(adres); }); }, 800 * (i + 1));
      });
    });
  });
})();
