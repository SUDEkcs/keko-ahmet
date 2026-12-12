/* Önden yükleme: açık sayfa tamamen yüklendikten sonra diğer sayfaları ve
   görsellerini sırayla tarayıcı önbelleğine alır. Böylece menüde hangi
   sayfaya geçilirse geçilsin sayfa beklemeden açılır.

   Sıra (açık sayfa hariç):
   1. Tüm sayfaların HTML'i (her biri birkaç KB).
   2. Her sayfanın ilk ekranda görünen görselleri. Önce Ürünler, sonra menü sırası.
   3. Sayfaların geri kalan görselleri.
   4. En son ana sayfadaki tanıtım videosunun başı (yalnızca hızlı bağlantıda).

   Fare bir bağlantının üstüne gelince ya da parmak dokununca o sayfa sıranın
   başına alınır. Aynı anda en fazla iki indirme yapılır, böylece açık sayfanın
   kendi istekleri yavaşlamaz. Veri tasarrufu açıksa ya da bağlantı 2G ise
   yalnızca HTML'ler alınır. Chrome bunlara ek olarak sayfanın başındaki
   speculationrules ile üzerine gelinen sayfayı arka planda hazırlar. */
(function () {
  "use strict";

  /* Dosyadan (file://) açıldıysa her şey zaten diskte. */
  if (location.protocol === "file:" || !window.fetch || !window.DOMParser) return;

  var baglanti = navigator.connection || {};
  var tutumlu = baglanti.saveData || /2g/.test(baglanti.effectiveType || "");
  var hizli = !baglanti.effectiveType || baglanti.effectiveType === "4g";

  var SAYFALAR = ["urunler.html", "anasayfa.html", "hakkimizda.html", "galeri.html", "iletisim.html"];
  var acik = location.pathname.split("/").pop() || "index.html";
  /* index.html ana sayfanın aynısı: görselleri zaten yüklü, yalnızca HTML'i al. */
  var anaSayfadayiz = acik === "index.html" || acik === "anasayfa.html";

  var ESZAMANLI = 2;
  var calisan = 0;
  var kuyruk = [];
  var alindi = {};
  var sayfaGorselleri = {};
  var gizliKutu;

  function kutu() {
    if (!gizliKutu) {
      gizliKutu = document.createElement("div");
      gizliKutu.hidden = true;
      gizliKutu.setAttribute("aria-hidden", "true");
      document.body.appendChild(gizliKutu);
    }
    return gizliKutu;
  }

  function ekle(is, onde) {
    if (alindi[is.anahtar]) {
      /* Sırada bekliyorsa ve acil olduysa en öne al. */
      var i = kuyruk.indexOf(alindi[is.anahtar]);
      if (onde && i > 0) { kuyruk.splice(i, 1); kuyruk.unshift(alindi[is.anahtar]); alindi[is.anahtar].onde = true; }
      return;
    }
    alindi[is.anahtar] = is;
    is.onde = !!onde;
    if (onde) kuyruk.unshift(is); else kuyruk.push(is);
    surdur();
  }

  function surdur() {
    while (calisan < ESZAMANLI && kuyruk.length) {
      var is = kuyruk.shift();
      calisan++;
      is.calis(function () { calisan--; setTimeout(surdur, 0); });
    }
  }

  /* Görseli sayfadaki <picture> ile aynı şekilde yükle: tarayıcı AVIF/WebP ve
     ekran genişliğine göre aynı dosyayı seçer, sonra önbellekten gösterir. */
  function gorselIsi(resim) {
    var anahtar = (resim.querySelector("source") || resim).getAttribute("srcset") || resim.getAttribute("src");
    return {
      anahtar: anahtar,
      calis: function (bitti) {
        var kopya = document.importNode(resim, true);
        var img = kopya.tagName === "IMG" ? kopya : kopya.querySelector("img");
        if (!img) return bitti();
        img.removeAttribute("loading");
        img.removeAttribute("fetchpriority");
        var tamam = false;
        function son() { if (!tamam) { tamam = true; bitti(); } }
        img.addEventListener("load", son);
        img.addEventListener("error", son);
        setTimeout(son, 15000);
        kutu().appendChild(kopya);
      }
    };
  }

  /* Sayfanın HTML'ini al, görsellerini bul. İlk ekranda görünen ilk üçü
     hemen sıraya girer, gerisi "devami" listesine ayrılır. */
  var bekleyenSayfa = 0;

  function sayfaIsi(adres) {
    return {
      anahtar: adres,
      calis: function (bitti) {
        var onde = this.onde;
        fetch(adres, { credentials: "same-origin" })
          .then(function (y) { return y.ok ? y.text() : ""; })
          .then(function (metin) {
            if (metin && !tutumlu && !(anaSayfadayiz && adres === "anasayfa.html")) {
              var belge = new DOMParser().parseFromString(metin, "text/html");
              var resimler = [].slice.call(belge.querySelectorAll("main picture, main img:not(picture img)"));
              sayfaGorselleri[adres] = resimler.slice(3);
              var ilk = resimler.slice(0, 3);
              if (onde) ilk.reverse();
              ilk.forEach(function (r) { ekle(gorselIsi(r), onde); });
            }
          })
          .catch(function () {})
          .then(function () {
            /* Bütün sayfaların ilk ekranı sıraya girdikten sonra geri kalanlar. */
            if (--bekleyenSayfa === 0) ekle(devamIsi);
            bitti();
          });
      }
    };
  }

  function devaminiSiraya(adres) {
    (sayfaGorselleri[adres] || []).forEach(function (r) { ekle(gorselIsi(r)); });
    sayfaGorselleri[adres] = [];
  }

  function adresi(a) {
    if (!a || a.origin !== location.origin) return null;
    var ad = a.pathname.split("/").pop();
    return SAYFALAR.indexOf(ad) > -1 && ad !== acik ? ad : null;
  }

  /* Üzerine gelinen sayfa: önce HTML'i, sonra tüm görselleri öne alınır. */
  function oncele(e) {
    var adres = adresi(e.target.closest && e.target.closest("a[href]"));
    if (!adres) return;
    if (!alindi[adres] || kuyruk.indexOf(alindi[adres]) > -1) {
      ekle(sayfaIsi(adres), true);
    } else {
      var kalan = sayfaGorselleri[adres] || [];
      sayfaGorselleri[adres] = [];
      kalan.slice().reverse().forEach(function (r) { ekle(gorselIsi(r), true); });
    }
  }

  function videoIsi() {
    var video = document.querySelector("video[data-onyukle]");
    if (!video || !hizli || tutumlu) return;
    /* Önce yalnızca baş bilgisi: oynat'a basılınca hemen başlar. */
    if (video.preload === "none") video.preload = "metadata";
    /* Video ekrana girerse ilk saniyeleri de tamponla. */
    if ("IntersectionObserver" in window) {
      var gozcu = new IntersectionObserver(function (girdiler) {
        if (girdiler[0].isIntersecting) {
          gozcu.disconnect();
          if (video.paused) video.preload = "auto";
        }
      });
      gozcu.observe(video);
    }
  }

  function bosta(is) {
    if ("requestIdleCallback" in window) requestIdleCallback(is, { timeout: 2000 });
    else setTimeout(is, 300);
  }

  var sira = SAYFALAR.filter(function (s) { return s !== acik; });
  bekleyenSayfa = sira.length;

  var devamIsi = {
    anahtar: "#devami",
    calis: function (bitti) {
      if (!tutumlu) sira.forEach(devaminiSiraya);
      ekle({ anahtar: "#video", calis: function (b) { videoIsi(); b(); } });
      bitti();
    }
  };

  function basla() {
    sira.forEach(function (s) { ekle(sayfaIsi(s)); });
  }

  document.addEventListener("pointerover", oncele, { passive: true });
  document.addEventListener("touchstart", oncele, { passive: true });
  document.addEventListener("focusin", oncele);

  if (document.readyState === "complete") bosta(basla);
  else window.addEventListener("load", function () { bosta(basla); });
})();
