/* 프로그램 데이터 읽기: config.js의 DATA_SOURCE에 따라 JSON 파일 또는 구글 시트(CSV)를 읽어
   같은 모양으로 정리한다. index.html과 print.html이 함께 쓴다. */
(function () {
  "use strict";
  var C = window.EXHIBIT_CONFIG || {};
  var WD = "일월화수목금토";
  var COLORS = ["blue", "green", "orange", "pink", "purple", "teal", "yellow"];

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function normDate(s) {
    s = String(s || "").trim();
    var m = s.match(/^(\d{4})[-./]\s*(\d{1,2})[-./]\s*(\d{1,2})/);
    if (m) return m[1] + "-" + pad(+m[2]) + "-" + pad(+m[3]);
    m = s.match(/(\d{1,2})\s*[./월\-]\s*(\d{1,2})/);
    if (m) return (C.YEAR || new Date().getFullYear()) + "-" + pad(+m[1]) + "-" + pad(+m[2]);
    return "";
  }

  function fmtDate(iso) {
    var p = iso.split("-").map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    return p[1] + "." + p[2] + "(" + WD[d.getDay()] + ")";
  }

  function normGrades(g) {
    if (Array.isArray(g)) g = g.join(",");
    g = String(g == null ? "" : g);
    if (/전\s*학년|전체/.test(g)) return [1, 2, 3];
    var out = [];
    var r = g.match(/([1-3])\s*[~\-–]\s*([1-3])/);
    if (r) for (var i = +r[1]; i <= +r[2]; i++) out.push(i);
    (g.match(/[1-3]/g) || []).forEach(function (n) { if (out.indexOf(+n) < 0) out.push(+n); });
    return out.sort();
  }

  /* 구글 드라이브 공유 링크 → 이미지로 바로 보이는 주소 */
  function photoUrl(u) {
    u = String(u || "").trim();
    var m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/) ||
            u.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?(?:.*&)?id=([\w-]+)/);
    if (m) return "https://lh3.googleusercontent.com/d/" + m[1] + "=w1600";
    return u;
  }

  function splitMulti(v) {
    if (Array.isArray(v)) return v;
    return String(v == null ? "" : v).split(/\r?\n|\|/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function slug(s, i) { return "p" + (i + 1); }

  function normalize(list) {
    var seen = {};
    var out = [];
    list.forEach(function (p, i) {
      if (!p || !String(p.title || "").trim()) return;
      if (p.hidden === true || /^(o|y|yes|true|예|숨김|1)$/i.test(String(p.hidden || "").trim())) return;
      var id = String(p.id || "").trim().replace(/\s+/g, "-") || slug(p.title, i);
      while (seen[id]) id += "-2";
      seen[id] = 1;
      var dates = splitMulti(Array.isArray(p.dates) ? p.dates : String(p.dates || p.date || "").replace(/,/g, "|"))
        .map(normDate).filter(Boolean).sort();
      var caps = splitMulti(p.captions || []);
      var photos = splitMulti(p.photos || []).map(function (ph, k) {
        if (typeof ph === "string") ph = { url: ph, caption: caps[k] || "" };
        var url = photoUrl(ph.url);
        return url ? { url: url, caption: String(ph.caption || "").trim(), video: ph.video === true } : null;
      }).filter(Boolean);
      var color = String(p.color || "").trim();
      if (COLORS.indexOf(color) < 0) color = COLORS[i % COLORS.length];
      out.push({
        id: id,
        title: String(p.title).trim(),
        dates: dates,
        dateText: dates.map(fmtDate).join(" · "),
        org: String(p.org || "").trim(),
        grades: normGrades(p.grades),
        icon: String(p.icon || "").trim() || "✨",
        color: color,
        description: String(p.description || "").trim(),
        photos: photos,
        quotes: splitMulti(p.quotes || []),
        survey: String(p.survey || "").trim()
      });
    });
    out.sort(function (a, b) {
      return (a.dates[0] || "9999").localeCompare(b.dates[0] || "9999");
    });
    return out;
  }

  /* CSV 읽기 (따옴표·줄바꿈 포함 칸 처리) */
  function parseCSV(text) {
    var rows = [], row = [], cell = "", q = false;
    text = text.replace(/^﻿/, "");
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  var HEAD = {
    "아이디": "id", "id": "id", "주소이름": "id",
    "날짜": "dates", "일자": "dates",
    "프로그램명": "title", "프로그램": "title", "제목": "title",
    "운영기관": "org", "기관": "org", "강사": "org",
    "대상학년": "grades", "학년": "grades", "대상": "grades",
    "아이콘": "icon", "색": "color", "색상": "color",
    "설명": "description", "소개": "description",
    "사진": "photos", "사진주소": "photos", "사진설명": "captions",
    "소감": "quotes", "학생소감": "quotes",
    "설문": "survey", "설문프로그램": "survey",
    "숨김": "hidden"
  };

  function rowsToPrograms(rows) {
    if (!rows.length) return [];
    var keys = rows[0].map(function (h) { return HEAD[String(h).replace(/\s+/g, "").toLowerCase()] || HEAD[String(h).replace(/\s+/g, "")] || null; });
    return rows.slice(1).map(function (r) {
      var o = {};
      keys.forEach(function (k, i) { if (k) o[k] = r[i] || ""; });
      return o;
    });
  }

  window.loadPrograms = function () {
    var useSheet = C.DATA_SOURCE === "sheet" && C.SHEET_CSV_URL;
    var url = useSheet ? C.SHEET_CSV_URL : (C.JSON_URL || "data/programs.json");
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("데이터를 불러오지 못했습니다 (" + r.status + ")");
      return useSheet ? r.text() : r.json();
    }).then(function (data) {
      var list = useSheet ? rowsToPrograms(parseCSV(data)) : (data.programs || data);
      return normalize(list);
    });
  };

  /* 학생 만족도(별점 평균): config.js의 RATINGS_CSV(구글 시트 '웹에 게시' CSV)를 읽어
     { 설문 프로그램 이름(정규화) : { avg, n } } 으로 돌려준다. 주소가 비었거나 실패하면 빈 객체. */
  function ratingKey(s) {
    return String(s == null ? "" : s).replace(/[‐-―−-]/g, "-").replace(/\s+/g, " ").trim().toLowerCase();
  }

  window.loadRatings = function () {
    var url = String(C.RATINGS_CSV || "").trim();
    if (!url) return Promise.resolve({});
    url += (url.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now();
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (text) {
      var rows = parseCSV(text);
      var head = (rows[0] || []).map(function (h) { return String(h).replace(/\s+/g, ""); });
      var iName = head.indexOf("프로그램"), iAvg = head.indexOf("평균"), iN = head.indexOf("응답수");
      /* 학부모·교사 설문 결과(D·E열). 게시 CSV가 늦게 갱신되어 열이 아직 없으면 -1 → parent: null(표시 안 함) */
      var iPAvg = head.indexOf("학부모교사평균"), iPN = head.indexOf("학부모교사응답수");
      if (iName < 0) iName = 0;
      if (iAvg < 0) iAvg = 1;
      if (iN < 0) iN = 2;
      function pair(r, ia, inn) {
        var avg = parseFloat(String(r[ia] || "").replace(",", "."));
        var n = parseInt(String(r[inn] || "").replace(/[^\d]/g, ""), 10) || 0;
        return { avg: isFinite(avg) && n > 0 ? Math.max(0, Math.min(5, avg)) : null, n: n };
      }
      var out = {};
      rows.slice(1).forEach(function (r) {
        var key = ratingKey(r[iName]);
        if (!key) return;
        var o = pair(r, iAvg, iN);
        o.parent = iPAvg >= 0 && iPN >= 0 ? pair(r, iPAvg, iPN) : null;
        out[key] = o;
      });
      return out;
    }).catch(function () { return {}; });
  };

  window.EXHIBIT_UTIL = { fmtDate: fmtDate, ratingKey: ratingKey };
})();
