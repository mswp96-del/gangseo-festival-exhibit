(function () {
  "use strict";
  var C = window.EXHIBIT_CONFIG || {};
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  var programs = [];
  var grade = 0;
  var listScroll = 0;
  var ratings = null; /* 별점 평균. null이면 아직 못 받았거나 꺼짐/실패 → 화면에 표시 안 함 */

  /* 이 프로그램의 별점 { avg, n } 또는 null(표시 안 함) */
  function ratingOf(p) {
    if (!ratings || !p.survey) return null;
    return ratings[window.EXHIBIT_UTIL.ratingKey(p.survey)] || null;
  }

  function starsHTML(avg) {
    var s = "";
    for (var k = 0; k < 5; k++) {
      var f = Math.max(0, Math.min(1, avg - k));
      s += '<span class="st" style="--f:' + Math.round(f * 100) + '%">★</span>';
    }
    return '<span class="stars" aria-hidden="true">' + s + "</span>";
  }

  function ratingBodyHTML(r) {
    return r.n > 0 && r.avg != null
      ? '<div class="rating" role="img" aria-label="5점 만점에 ' + r.avg.toFixed(1) + "점, 응답 " + r.n + '명">' +
        starsHTML(r.avg) + '<span class="score"><b>' + r.avg.toFixed(1) + "</b> / 5</span>" +
        '<span class="resp">응답 ' + r.n + "명</span></div>"
      : '<div class="empty"><span class="ic" aria-hidden="true">⭐</span><span>아직 응답이 없어요</span></div>';
  }

  /* 설문 주소 (config.js). 비어 있으면 버튼을 숨긴다 */
  var SURVEY_S = String(C.SURVEY_STUDENT_URL || "").trim();
  var SURVEY_P = String(C.SURVEY_PARENT_URL || "").trim();

  /* 상세 화면의 "만족도 남기기" 버튼 (새 탭) */
  function surveyBtnHTML(url, label, note) {
    if (!url) return "";
    return '<a class="sbtn" href="' + esc(url) + '" target="_blank" rel="noopener">' +
      '<span class="sb-ic" aria-hidden="true">✍️</span><span class="sb-tx"><b>' + label + "</b>" +
      (note ? "<small>" + note + "</small>" : "") + '</span><span class="sb-go" aria-hidden="true">↗</span>' +
      '<span class="sr">(새 탭에서 열림)</span></a>';
  }

  /* 섹션 = 제목 + 별점(받아 온 값이 있을 때) + 설문 버튼(주소가 있을 때). 둘 다 없으면 섹션을 안 그린다 */
  function ratingSecHTML(p) {
    var r = ratingOf(p);
    var html = "";
    var sb = surveyBtnHTML(SURVEY_S, "학생 만족도 남기기", "학교 구글 계정 로그인");
    if (r || sb) html += '<section class="sec"><h2>학생 만족도</h2>' + (r ? ratingBodyHTML(r) : "") + sb + "</section>";
    /* 학부모·교사 별점은 시트에 열이 생긴 뒤에만(parent가 있을 때) 보인다. 응답 0이면 학생 쪽처럼 "아직 응답이 없어요" */
    var pr = r && r.parent;
    var pb = surveyBtnHTML(SURVEY_P, "학부모·교사 만족도 남기기", "");
    if (pr || pb) html += '<section class="sec"><h2>학부모·교사 만족도</h2>' + (pr ? ratingBodyHTML(pr) : "") + pb + "</section>";
    return html;
  }

  /* 목록 화면 소개 글 아래 작은 설문 버튼 */
  (function () {
    var box = $("#h-survey");
    if (!box || (!SURVEY_S && !SURVEY_P)) return;
    function a(url, t) { return url ? '<a class="hs" href="' + esc(url) + '" target="_blank" rel="noopener">' + t + ' <span aria-hidden="true">↗</span></a>' : ""; }
    box.innerHTML = '<span class="hs-lb">✍️ 구경하고 만족도 남기기</span>' + a(SURVEY_S, "학생") + a(SURVEY_P, "학부모·교사");
    box.hidden = false;
  })();

  /* 목록 카드의 작은 별점. 학생만 있으면 예전처럼 "★ 4.3 (12)",
     학부모·교사 응답도 있으면 "학생 ★4.3 (12) · 학부모·교사 ★4.5 (3)" */
  function cardRateHTML(r) {
    if (!r) return "";
    var hasS = r.n > 0 && r.avg != null;
    var hasP = !!(r.parent && r.parent.n > 0 && r.parent.avg != null);
    function one(label, x) {
      return '<span class="crate" aria-label="' + (label || "학생") + " 만족도 " + x.avg.toFixed(1) + "점, 응답 " + x.n + '명">' +
        (label ? '<span class="who">' + label + "</span> " : "") +
        '<span class="sy">★</span>' + (label ? "" : " ") + x.avg.toFixed(1) + " (" + x.n + ")</span>";
    }
    if (!hasP) return hasS ? one("", r) : "";
    return '<span class="crates">' + (hasS ? one("학생", r) : "") + one("학부모·교사", r.parent) + "</span>";
  }

  $("#k-school").textContent = C.SCHOOL || "";
  $("#k-fest").textContent = C.FESTIVAL || "";
  $("#k-date").textContent = C.FESTIVAL_DATE || "";
  $("#h-title").textContent = C.TITLE || "";
  if (C.SUBTITLE) { $("#h-sub").textContent = C.SUBTITLE; $("#h-sub").hidden = false; }
  $("#h-intro").textContent = C.INTRO || "";
  $("#f-school").textContent = (C.SCHOOL || "") + " 진로교육 · " + (C.FESTIVAL || "");

  function gradeText(g) {
    if (!g.length) return "";
    if (g.length === 3) return "전학년";
    return g.join("·") + "학년";
  }

  function thumbHTML(p) {
    var img = p.photos[0]
      ? '<img src="' + esc(p.photos[0].url) + '" alt="" loading="lazy" onerror="this.remove()">'
      : "";
    var pc = p.photos.length > 1 ? '<span class="pc">사진 ' + p.photos.length + "</span>" : "";
    return '<div class="thumb"><span class="ic" aria-hidden="true">' + esc(p.icon) + "</span>" + img + pc + "</div>";
  }

  function renderList() {
    var shown = programs.filter(function (p) { return !grade || p.grades.indexOf(grade) >= 0; });
    $("#count").textContent = (grade ? grade + "학년 대상 " : "모두 ") + shown.length + "개 프로그램" +
      (grade ? " · 대상 학년이 정해지지 않은 프로그램은 ‘전체’에서 볼 수 있어요" : "");
    $("#list").innerHTML = shown.map(function (p) {
      var gt = gradeText(p.grades);
      var rt = cardRateHTML(ratingOf(p));
      return '<li><button class="card c-' + p.color + '" data-id="' + esc(p.id) + '">' + thumbHTML(p) +
        '<div class="cbody"><span class="date">' + esc(p.dateText) + "</span>" +
        '<span class="ctitle">' + esc(p.title) + "</span>" +
        '<span class="meta">' + (gt ? '<span class="tag">' + gt + "</span>" : "") +
        (p.org ? "<span>" + esc(p.org) + "</span>" : "") + rt + "</span></div></button></li>";
    }).join("");
    document.querySelectorAll(".chip").forEach(function (b) {
      b.setAttribute("aria-pressed", String(+b.dataset.g === grade));
    });
  }

  function renderDetail(p) {
    var i = programs.indexOf(p);
    var prev = programs[i - 1], next = programs[i + 1];
    var gt = gradeText(p.grades);
    var gallery = p.photos.length
      ? '<div class="gallery">' + p.photos.map(function (ph, k) {
          return '<figure><button' + (ph.video ? ' class="vid"' : "") + ' data-k="' + k + '" aria-label="사진 ' + (k + 1) + ' 크게 보기"><img src="' + esc(ph.url) +
            '" alt="' + esc(ph.caption || p.title + " 활동 사진 " + (k + 1)) + '" loading="lazy"></button>' +
            (ph.caption ? "<figcaption>" + esc(ph.caption) + "</figcaption>" : "") + "</figure>";
        }).join("") + "</div>"
      : '<div class="empty"><span class="ic" aria-hidden="true">' + esc(p.icon) + "</span><span>활동 사진을 준비하고 있어요.</span></div>";

    var el = $("#detail");
    el.className = "c-" + p.color;
    el.innerHTML =
      '<button class="back" id="back">← 전체 프로그램</button>' +
      '<header class="hero"><span class="ic" aria-hidden="true">' + esc(p.icon) + "</span>" +
      "<h1>" + esc(p.title) + "</h1>" +
      '<div class="meta"><span><b>' + esc(p.dateText) + "</b></span>" +
      (p.org ? "<span>" + esc(p.org) + "</span>" : "") +
      "<span>대상 " + (gt || "추후 안내") + "</span></div></header>" +
      '<section class="sec"><h2>프로그램 소개</h2><p class="desc">' +
      esc(p.description || "프로그램 소개 글을 준비하고 있어요.") + "</p></section>" +
      '<section class="sec"><h2>활동 사진</h2>' + gallery + "</section>" +
      '<div id="rating-slot">' + ratingSecHTML(p) + "</div>" +
      '<nav class="pager" aria-label="다른 프로그램">' +
      (prev ? '<button data-id="' + esc(prev.id) + '"><small>‹ 이전 프로그램</small><span>' + esc(prev.title) + "</span></button>" : "<span></span>") +
      (next ? '<button class="nx" data-id="' + esc(next.id) + '"><small>다음 프로그램 ›</small><span>' + esc(next.title) + "</span></button>" : "<span></span>") +
      "</nav>";
    $("#back").onclick = function () {
      var d = history.state && history.state.depth;
      if (d > 0) history.go(-d);
      else go(null, true);
    };
    el.querySelectorAll(".pager button").forEach(function (b) {
      b.onclick = function () { go(b.dataset.id, false, true); };
    });
    el.querySelectorAll(".gallery button").forEach(function (b) {
      b.onclick = function () { openLB(p, +b.dataset.k); };
    });
    el.querySelectorAll(".gallery img").forEach(function (img) {
      img.onerror = function () { var f = img.closest("figure"); if (f) f.remove(); };
    });
    document.title = p.title + " · " + (C.FESTIVAL || "신연제");
  }

  function currentId() {
    var q = new URLSearchParams(location.search).get("p");
    if (q) return q;
    var h = decodeURIComponent(location.hash.replace(/^#/, ""));
    return h || null;
  }

  function show() {
    var id = currentId();
    var p = id && programs.filter(function (x) { return x.id === id; })[0];
    if (p) {
      $("#home").hidden = true;
      $("#detail").hidden = false;
      renderDetail(p);
      window.scrollTo(0, 0);
    } else {
      $("#detail").hidden = true;
      $("#home").hidden = false;
      document.title = (C.TITLE || "신연제 전시") + " · " + (C.SUBTITLE || C.FESTIVAL || "신연제");
      renderList();
      if (id) {
        $("#count").textContent = "찾는 프로그램이 없어 전체 목록을 보여 드려요. " + $("#count").textContent;
      }
      window.scrollTo(0, listScroll);
    }
  }

  function go(id, replace, fromList) {
    if (id && !$("#home").hidden) listScroll = window.scrollY;
    var url = location.pathname + (id ? "?p=" + encodeURIComponent(id) : "");
    var onHome = !$("#home").hidden;
    var depth = !id ? 0 : onHome ? 1 : ((history.state && history.state.depth) || 0) + (fromList ? 1 : 0);
    var st = { p: id, depth: depth };
    if (replace) history.replaceState(st, "", url); else history.pushState(st, "", url);
    show();
  }

  document.querySelectorAll(".chip").forEach(function (b) {
    b.onclick = function () { grade = +b.dataset.g; renderList(); };
  });
  $("#list").addEventListener("click", function (e) {
    var b = e.target.closest(".card");
    if (b) go(b.dataset.id, false, true);
  });
  window.addEventListener("popstate", show);

  /* 사진 크게 보기 */
  var lbP = null, lbK = 0;
  function openLB(p, k) { lbP = p; lbK = k; $("#lb").hidden = false; document.body.style.overflow = "hidden"; drawLB(); $("#lb-x").focus(); }
  function closeLB() { $("#lb").hidden = true; document.body.style.overflow = ""; $("#lb-vid").pause(); }
  function drawLB() {
    var ph = lbP.photos[lbK];
    var vd = $("#lb-vid");
    vd.pause();
    if (ph.video) {
      $("#lb-img").hidden = true; vd.hidden = false;
      vd.poster = ph.url; vd.src = ph.url.replace(/=w\d+$/, "") + "=dv";
    } else {
      vd.hidden = true; vd.removeAttribute("src"); vd.load();
      $("#lb-img").hidden = false; $("#lb-img").src = ph.url;
    }
    $("#lb-img").alt = ph.caption || lbP.title;
    $("#lb-cap").textContent = ph.caption || "";
    $("#lb-n").textContent = (lbK + 1) + " / " + lbP.photos.length;
    $("#lb-prev").disabled = lbK === 0;
    $("#lb-next").disabled = lbK === lbP.photos.length - 1;
  }
  $("#lb-x").onclick = closeLB;
  $("#lb-prev").onclick = function () { if (lbK > 0) { lbK--; drawLB(); } };
  $("#lb-next").onclick = function () { if (lbK < lbP.photos.length - 1) { lbK++; drawLB(); } };
  $("#lb").addEventListener("click", function (e) { if (e.target.classList.contains("stage")) closeLB(); });
  document.addEventListener("keydown", function (e) {
    if ($("#lb").hidden) return;
    if (e.key === "Escape") closeLB();
    if (e.key === "ArrowLeft") $("#lb-prev").click();
    if (e.key === "ArrowRight") $("#lb-next").click();
  });
  var tx = null;
  $("#lb").addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  $("#lb").addEventListener("touchend", function (e) {
    if (tx == null) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (dx > 50) $("#lb-prev").click(); else if (dx < -50) $("#lb-next").click();
  });

  /* 별점은 따로 받아 오고, 도착하면 지금 화면에만 끼워 넣는다 (실패하면 조용히 표시 안 함) */
  var ratingsReq = window.loadRatings ? window.loadRatings() : Promise.resolve({});

  window.loadPrograms().then(function (list) {
    programs = list;
    history.replaceState({ p: currentId(), depth: 0 }, "", location.href);
    show();
    ratingsReq.then(function (r) {
      if (!r || !Object.keys(r).length) return;
      ratings = r;
      if (!$("#home").hidden) { renderList(); return; }
      var id = currentId();
      var p = programs.filter(function (x) { return x.id === id; })[0];
      var slot = $("#rating-slot");
      if (p && slot) slot.innerHTML = ratingSecHTML(p);
    }).catch(function () {});
  }).catch(function (err) {
    $("#count").innerHTML = '<span class="notice" style="display:block">프로그램 정보를 불러오지 못했어요. 잠시 후 다시 열어 주세요.<br><small>' +
      esc(err.message) + "</small></span>";
  });
})();
