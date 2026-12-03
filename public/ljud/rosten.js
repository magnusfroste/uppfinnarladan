/* Röst från Shipholm – bara mp3. Ingen talsyntes i webbläsaren.
 *
 * ljud/lines.js fyller window.__ROST = { "exakt mening": "filnamn" }.
 *
 *   window.__rost(text)        -> true om en inspelad replik spelades
 *   window.__rost(text, true)  -> samma (nu finns kvar för gamla anrop)
 *   window.__rostStopp()       -> stoppar pågående replik och tömmer kön (barnet lämnar skärmen,
 *                                 en stopp- eller ljud av-knapp)
 *   window.__rostFinns(text)   -> true om texten har en fil
 *   window.__rostSag(text)     -> text som bara finns när appen körs: läses av
 *                                 tjänsten (POST /speak, röst omni) och spelas.
 *                                 Saknas filen eller svarar tjänsten inte: tyst.
 *
 * Attributionen (window.__ROST_ATTRIBUTION) ska synas i appen – rösten omni
 * kräver det.
 *
 * Kö: ingen replik klipps någonsin av. Sägs något medan en replik hörs väntar
 * det tills repliken är slut; ett tryck medan något hörs blir näst på tur.
 * Högst 2 repliker väntar (den äldsta som väntar faller bort) och samma text
 * köas aldrig två gånger i rad. __rostStopp() stoppar och tömmer kön.
 */
(function () {
  var ROST = (window.__ROST = window.__ROST || {});
  var API = "https://api.shipholm.com/speak";
  var inne = null;
  var apiLjud = null;

  window.__ROST_ATTRIBUTION =
    "Voice: OmniVoice (k2-fsa, CC BY-NC). Built with Higgs Materials licensed from Boson AI USA, Inc., " +
    "Copyright Boson AI USA, Inc., All Rights Reserved and Meta Llama 3 licensed under the Meta Llama 3 " +
    "Community License, Copyright Meta Platforms, Inc., All Rights Reserved.";

  var inneText = null, ko = [], koVakt = null, tryckNu = null, serie = 0, laddar = false;

  function stopp() {
    ko = [];
    serie++;
    laddar = false;
    inneText = null;
    if (inne) {
      try { inne.pause(); } catch (e) {}
      try { inne.currentTime = 0; } catch (e) {}
      inne = null;
    }
    if (apiLjud) {
      try { URL.revokeObjectURL(apiLjud.src); } catch (e) {}
      try { apiLjud.pause(); } catch (e) {}
      apiLjud = null;
    }
  }
  window.__rostStopp = stopp;
  window.__rostFinns = function (text) { return !!(text && ROST[String(text).trim()]); };

  function kolla(text) { return ROST[String(text).trim()]; }
  function spelar() { return laddar || !!(inne && !inne.paused && !inne.ended); }
  window.__rostTalar = function () { return spelar() || ko.length > 0; };
  /* sägs repliken inifrån ett tryck (eller en tangent) just nu? då: det trycket */
  function franTryck() {
    var e = window.event;
    return e && e.isTrusted && /^(pointer|mouse|touch|key|click|dblclick)/.test(e.type) ? e : null;
  }
  function nyckel(x) { return typeof x === 'string' ? x : '\u00a7' + x.sag; }
  function nasta() {
    if (!ko.length || spelar()) return;
    starta(ko.shift());
  }
  /* reserv om 'ended' aldrig kommer (nekad, fel, avbruten) */
  function vakta() {
    if (koVakt) return;
    koVakt = setInterval(function () {
      if (!ko.length) { clearInterval(koVakt); koVakt = null; return; }
      nasta();
    }, 300);
  }
  function klar(a) {
    if (inne !== a) return;
    inne = null;
    inneText = null;
    nasta();
  }
  function koa(x) {
    var sista = ko.length ? nyckel(ko[ko.length - 1]) : inneText;
    if (sista !== nyckel(x)) { ko.push(x); if (ko.length > 2) ko.shift(); }
    vakta();
  }

  function starta(x) {
    if (typeof x !== 'string') { sagNu(x.sag, x.klar); return true; }
    var id = kolla(x);
    if (!id) return false;
    try {
      var a = new Audio('ljud/' + id + '.mp3');
      a.preload = 'auto';
      a.addEventListener('ended', function () { klar(a); });
      a.addEventListener('error', function () { klar(a); });
      inne = a;
      inneText = x;
      var p = a.play();
      if (p && p.catch) p.catch(function () { klar(a); /* tyst: ljud kräver ett tryck först */ });
      return true;
    } catch (e) {
      return false;
    }
  }

  window.__rost = function (text, nu) {
    if (!text || !kolla(text)) return false;
    text = String(text);
    var e = franTryck();
    if (e && e !== tryckNu) {
      tryckNu = e;
      /* barnets tryck: inget spelas -> direkt (Safari kräver det inifrån trycket) */
      if (!spelar()) { ko = []; return starta(text); }
      /* något spelas: låt det tala klart, det senaste trycket väntar näst på tur */
      ko = (inneText === text) ? [] : [text];
      vakta();
      return true;
    }
    if (spelar() || ko.length) { koa(text); return true; }
    return starta(text);
  };

  /* Text som inte går att spela in i förväg (namn, poäng, barnets egen text).
     klar() anropas när repliken är slut – eller direkt om tjänsten inte svarar,
     så att en uppläsning i tur och ordning aldrig fastnar. */
  window.__rostSag = function (text, klar) {
    var klart = typeof klar === "function" ? klar : function () {};
    if (!text) { klart(); return null; }
    if (spelar() || ko.length) { koa({ sag: String(text), klar: klart }); return Promise.resolve(true); }
    return sagNu(String(text), klart);
  };
  function sagNu(text, klart) {
    klart = klart || function () {};
    var min = ++serie;
    laddar = true;
    inneText = '\u00a7' + text;
    return fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text, voice: "omni" })
    })
      .then(function (r) {
        if (!r.ok) throw new Error("svar " + r.status);
        return r.blob();
      })
      .then(function (b) {
        if (min !== serie) { klart(); return false; }
        laddar = false;
        var a = new Audio(URL.createObjectURL(b));
        var slut = function () { try { URL.revokeObjectURL(a.src); } catch (e) {} klart(); klar(a); };
        a.addEventListener("ended", slut);
        a.addEventListener("error", slut);
        apiLjud = a;
        inne = a;
        var p = a.play();
        if (p && p.catch) p.catch(slut);
        return true;
      })
      .catch(function () {
        if (min === serie) { laddar = false; inneText = null; nasta(); }
        klart();
        return false;
      }); /* tyst – texten syns redan */
  }

  /* Ett tryck på sidan låser upp ljudet i iOS/Safari. */
  function ljudStart() {
    try {
      var första = Object.keys(ROST)[0];
      if (!första) return;
      var a = new Audio("ljud/" + ROST[första] + ".mp3");
      a.volume = 0;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
      setTimeout(function () { try { a.pause(); } catch (e) {} }, 60);
    } catch (e) {}
    window.removeEventListener("pointerdown", ljudStart);
  }
  window.addEventListener("pointerdown", ljudStart, { once: true });
})();
