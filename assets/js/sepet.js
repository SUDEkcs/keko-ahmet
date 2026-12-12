/* Sepet: ürünler tarayıcıda saklanır, sipariş e-posta taslağı olarak gönderilir. */
(function () {
  "use strict";

  var URUNLER = {
      "portland-cimento": {
          "ad": "Portland Çimento CEM I 42,5 R",
          "birim": "50 kg torba",
          "fiyat": 320
      },
      "kirmizi-tugla": {
          "ad": "Kırmızı Tuğla",
          "birim": "Palet",
          "fiyat": 8250
      },
      "hazir-siva": {
          "ad": "Hazır Sıva",
          "birim": "25 kg torba",
          "fiyat": 190
      },
      "mantolama-yapistiricisi": {
          "ad": "Mantolama Yapıştırıcısı",
          "birim": "25 kg torba",
          "fiyat": 260
      },
      "surme-su-yalitimi": {
          "ad": "Sürme Su Yalıtımı",
          "birim": "20 kg kova",
          "fiyat": 1450
      },
      "seramik-karo": {
          "ad": "Mermer Desenli Seramik Karo",
          "birim": "Kutu",
          "fiyat": 640
      },
      "seramik-yapistiricisi": {
          "ad": "Seramik Yapıştırıcısı",
          "birim": "25 kg torba",
          "fiyat": 210
      },
      "saten-alci": {
          "ad": "Saten Alçı",
          "birim": "25 kg torba",
          "fiyat": 230
      },
      "cephe-astari": {
          "ad": "İç ve Dış Cephe Astarı",
          "birim": "20 kg kova",
          "fiyat": 1150
      },
      "ic-cephe-boyasi": {
          "ad": "Profesyonel İç Cephe Boyası",
          "birim": "20 kg kova",
          "fiyat": 1890
      },
      "su-terazisi-seti": {
          "ad": "Su Terazisi Seti",
          "birim": "3'lü set",
          "fiyat": 940
      },
      "el-testeresi": {
          "ad": "El Testeresi",
          "birim": "Adet",
          "fiyat": 420
      }
  };
  var ANAHTAR = "kekoAhmetSepet";
  var EPOSTA = "kekoahmetinsaat27@example.com";

  function oku() {
    try {
      var veri = JSON.parse(localStorage.getItem(ANAHTAR)) || {};
      Object.keys(veri).forEach(function (id) {
        if (!URUNLER[id] || !(veri[id] > 0)) delete veri[id];
      });
      return veri;
    } catch (e) {
      return {};
    }
  }

  var sepet = oku();

  function kaydet() {
    try { localStorage.setItem(ANAHTAR, JSON.stringify(sepet)); } catch (e) {}
  }

  function tl(n) {
    return n.toLocaleString("tr-TR") + " ₺";
  }

  function adetToplam() {
    return Object.keys(sepet).reduce(function (t, id) { return t + sepet[id]; }, 0);
  }

  function tutarToplam() {
    return Object.keys(sepet).reduce(function (t, id) { return t + sepet[id] * URUNLER[id].fiyat; }, 0);
  }

  function $(sec) { return document.querySelector(sec); }

  function duyur(metin) {
    var bolge = $("[data-cart-live]");
    if (bolge) { bolge.textContent = ""; setTimeout(function () { bolge.textContent = metin; }, 50); }
  }

  function rozet(zipla) {
    var adet = adetToplam();
    var r = $("[data-cart-count]");
    var dugme = $(".cart-button");
    if (!r) return;
    r.textContent = adet > 99 ? "99+" : String(adet);
    r.hidden = adet === 0;
    if (dugme) dugme.setAttribute("aria-label", adet ? "Sepet, " + adet + " ürün" : "Sepet, boş");
    if (zipla && adet) {
      r.classList.remove("is-bump");
      void r.offsetWidth;
      r.classList.add("is-bump");
    }
  }

  function satir(id) {
    var u = URUNLER[id];
    var adet = sepet[id];
    return '<li class="cart-item">' +
      '<img src="assets/img/urunler/' + id + '-600.webp" alt="" width="64" height="64" loading="lazy">' +
      '<div class="cart-item-body">' +
        '<p class="cart-item-name">' + u.ad + '</p>' +
        '<p class="spec mb-2">' + u.birim + ' · ' + tl(u.fiyat) + '</p>' +
        '<div class="cart-item-row">' +
          '<div class="qty" role="group" aria-label="' + u.ad + ' adedi">' +
            '<button type="button" data-dec="' + id + '" aria-label="Bir azalt">−</button>' +
            '<span aria-live="polite">' + adet + '</span>' +
            '<button type="button" data-inc="' + id + '" aria-label="Bir artır">+</button>' +
          '</div>' +
          '<strong class="cart-item-total">' + tl(adet * u.fiyat) + '</strong>' +
        '</div>' +
        '<button class="cart-remove" type="button" data-remove="' + id + '">Kaldır</button>' +
      '</div>' +
    '</li>';
  }

  function ciz() {
    var ids = Object.keys(sepet);
    var bos = $("[data-cart-empty]");
    var dolu = $("[data-cart-full]");
    if (!bos || !dolu) return;
    bos.hidden = ids.length > 0;
    dolu.hidden = ids.length === 0;
    $("[data-cart-list]").innerHTML = ids.map(satir).join("");
    $("[data-cart-total]").textContent = tl(tutarToplam());
  }

  function guncelle(zipla) {
    kaydet();
    rozet(zipla);
    ciz();
  }

  /* Liste yeniden çizilince klavye odağı aynı düğmede kalsın; ürün silindiyse panele dönsün. */
  function odakla(sec) {
    var el = $(sec) || $("#sepet .btn-close");
    if (el) el.focus();
  }

  function formuGoster() {
    var form = $("[data-cart-form]");
    var gonderildi = $("[data-cart-sent]");
    if (form) form.hidden = false;
    if (gonderildi) gonderildi.hidden = true;
  }

  document.addEventListener("click", function (e) {
    var hedef = e.target.closest("[data-add],[data-inc],[data-dec],[data-remove],[data-cart-clear]");
    if (!hedef) return;

    if (hedef.hasAttribute("data-add")) {
      var id = hedef.getAttribute("data-add");
      sepet[id] = (sepet[id] || 0) + 1;
      formuGoster();
      guncelle(true);
      duyur(URUNLER[id].ad + " sepete eklendi");
      hedef.textContent = "Eklendi";
      hedef.classList.add("is-added");
      clearTimeout(hedef._sure);
      hedef._sure = setTimeout(function () {
        hedef.textContent = "Sepete ekle";
        hedef.classList.remove("is-added");
      }, 1200);
    } else if (hedef.hasAttribute("data-inc")) {
      var i = hedef.getAttribute("data-inc");
      sepet[i] += 1;
      guncelle(false);
      odakla('[data-inc="' + i + '"]');
    } else if (hedef.hasAttribute("data-dec")) {
      var d = hedef.getAttribute("data-dec");
      sepet[d] -= 1;
      if (sepet[d] < 1) delete sepet[d];
      guncelle(false);
      odakla('[data-dec="' + d + '"]');
    } else if (hedef.hasAttribute("data-remove")) {
      var r = hedef.getAttribute("data-remove");
      delete sepet[r];
      guncelle(false);
      odakla("#sepet .btn-close");
      duyur(URUNLER[r].ad + " sepetten çıkarıldı");
    } else {
      sepet = {};
      formuGoster();
      guncelle(false);
      odakla("#sepet .btn-close");
      duyur("Sepet boşaltıldı");
    }
  });

  document.addEventListener("submit", function (e) {
    var form = e.target.closest("[data-cart-form]");
    if (!form) return;
    e.preventDefault();
    var v = new FormData(form);
    var satirlar = Object.keys(sepet).map(function (id) {
      var u = URUNLER[id];
      return "- " + u.ad + " | " + sepet[id] + " x " + u.birim + " | " + tl(sepet[id] * u.fiyat);
    });
    var govde = [
      "Merhaba, aşağıdaki ürünleri sipariş etmek istiyorum.",
      "",
      satirlar.join("\n"),
      "",
      "Ara toplam: " + tl(tutarToplam()),
      "",
      "Ad soyad: " + v.get("ad"),
      "Telefon: " + v.get("telefon"),
      "Teslimat adresi: " + v.get("adres"),
      v.get("not") ? "Not: " + v.get("not") : ""
    ].join("\n").trim();
    window.location.href = "mailto:" + EPOSTA +
      "?subject=" + encodeURIComponent("Sipariş: " + v.get("ad")) +
      "&body=" + encodeURIComponent(govde);
    form.hidden = true;
    $("[data-cart-sent]").hidden = false;
  });

  /* Başka sekmede değişirse rozeti ve listeyi eşitle. */
  window.addEventListener("storage", function (e) {
    if (e.key === ANAHTAR) { sepet = oku(); rozet(false); ciz(); }
  });

  /* Sayfa önceden hazırlandıysa ya da geri tuşuyla önbellekten geldiyse
     arada sepet değişmiş olabilir; gösterilmeden önce yeniden oku. */
  function yenile() { sepet = oku(); rozet(false); ciz(); }
  document.addEventListener("prerenderingchange", yenile);
  window.addEventListener("pageshow", function (e) { if (e.persisted) yenile(); });

  rozet(false);
  ciz();
})();
