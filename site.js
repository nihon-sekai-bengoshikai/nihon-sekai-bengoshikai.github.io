"use strict";
{
  const $ = id => document.getElementById(id);
  const E = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const one = document.documentElement.dataset.form === "single";
  const files = { top: "index.html", nihon: "nihon.html", links: "links.html", sekai: "sekai.html", wlinks: "world-links.html", sns: "sns.html", about: "about.html" };
  // ページと行き先（会のidや国の番号）からリンクを作る。1ファイル版では # だけで行き来する
  const to = (p, x) => one ? `#${p}${x == null ? "" : "-" + x}` : files[p] + (x == null ? "" : "#" + x);
  const ext = (u, t) => u ? `<a href="${E(u)}" rel="noopener">${t}</a>` : t;
  // リンクの文字に会名を含めるよう求める会では、題名の前に会名を置く
  const crown = (k, t) => k.冠 && !t.includes(k.名) ? `${k.名} ${t}` : t;
  const N = window.D_NIHON, S = window.D_SEKAI, C = window.D_SNS;
  const fold = s => s.normalize("NFKC").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
  const press = (box, f) => box.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    box.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); f(b.dataset.v);
  });
  const chips = (box, list, now) => box.innerHTML = list.map(([v, t, n]) => `<button type="button" data-v="${E(v)}" aria-pressed="${v === now}">${E(t)}${n == null ? "" : `<small>${n}</small>`}</button>`).join("");
  const day = s => { const [y, m, d] = s.split("-").map(Number); return { y, m, d, w: "日月火水木金土"[new Date(y, m - 1, d).getDay()] }; };
  const jday = s => { const a = day(s); return `${a.y}年${a.m}月${a.d}日`; };

  // ---- 日本の部品 ----
  const level = n => n >= 10 ? "l3" : n >= 4 ? "l2" : n >= 1 ? "l1" : "l0";
  const seen = k => k.状 === "観測中" || k.状 === "一部のみ";
  // 日本の地図。各会の四角の左、上、幅、高さは 地図/日本地図.json で決める
  const M = N?.図, pc = (v, all) => (v / all * 100).toFixed(2) + "%";
  const box = ([x, y, w, h]) => `left:${pc(x + M.隙 / 2, M.幅)};top:${pc(y + M.隙 / 2, M.高さ)};width:${pc(w - M.隙, M.幅)};height:${pc(h - M.隙, M.高さ)}`;
  const tiles = (tag, attr) => `<svg class="shade" viewBox="0 0 ${M.幅} ${M.高さ}" aria-hidden="true"><path d="${M.影}"/></svg>` + N.会.map((k, i) => {
    if (!k.位) return "";
    const on = seen(k), t = `${k.名}、${!on ? k.状 : k.最近 == null ? "一覧に掲載日がなく、件数は不明" : `最近30日に${k.最近}件`}`;
    return `<${tag} ${attr(k, i)} class="${on ? level(k.最近) : k.状 === "取得できず" ? "off ng" : "off"}${k.分 === "単位会" && k.字.length > 2 ? " n3" : ""}" style="${box(k.位)}" title="${E(t)}" aria-label="${E(t)}">${E(k.字)}${on ? `<b>${k.最近 ?? "?"}</b>` : ""}</${tag}>`;
  }).join("") + `<span class="cap" style="left:${pc(M.見出し[0], M.幅)};top:${pc(M.見出し[1], M.高さ)}">日弁連と連合会</span>`;
  const NOLINK = "会がトップページ以外への直接のリンクを控えるよう求めているため、URLは掲載しない";
  const line = a => {
    const k = N.会[a[0]], no = k.情 && k.情.事情 === "直リンク禁止";
    return `<li class="k${a[1]}"><span class="kai">${E(k.分 === "日弁連" ? "日弁連" : k.名)}<small>${N.種[a[1]]}</small></span><span>${a[6] ? '<span class="new">新着</span>' : ""}${ext(a[5], E(crown(k, a[4])))}${no ? `<span class="why">${NOLINK}。会の${ext(k.url, "トップページ")}から参照されたい</span>` : ""}${a[3] === 3 ? `<span class="why">日付はURLから読み取ったもの</span>` : ""}</span></li>`;
  };
  const feed = list => {
    const by = new Map();
    for (const a of list) by.has(a[2]) ? by.get(a[2]).push(a) : by.set(a[2], [a]);
    return [...by].map(([d, l]) => {
      if (!d) return `<div class="day"><time>日付なし</time><ul>${l.map(line).join("")}</ul></div>`;
      const x = day(d);
      return `<div class="day"><time datetime="${E(d)}">${x.m}月${x.d}日<small>${x.y}年 ${x.w}曜日${l.every(a => a[3] === 1) ? "に開催" : ""}</small></time><ul>${l.map(line).join("")}</ul></div>`;
    }).join("");
  };

  // ---- 世界の部品 ----
  const urls = c => c.全.concat(c.地).filter(b => b[2]).length;
  // 世界地図。拡大しても円と文字はほぼ同じ大きさのままなので、重なりがほどけ、隠れていた国名が出る
  const SPOTS = { ヨーロッパ: [84, 72, 236, 172], 中東: [225, 145, 292, 215], アフリカ: [55, 155, 270, 372], アジア: [255, 100, 530, 335], 中南米: [770, 180, 1000, 440], カリブ海: [868, 178, 948, 262], オセアニア: [440, 215, 720, 420] };
  const zoomMap = box => {
    const P = S.図, NS = "http://www.w3.org/2000/svg", MAX = 24;
    const all = S.国.map((c, i) => ({ i, name: c.名.replace("アメリカ合衆国", "アメリカ"), n: c.地.length + c.全.length, at: c.位, non: !urls(c), href: to("sekai", "c" + i), tip: `${c.名}：収録 ${c.地.length + c.全.length}` })).filter(o => o.at);
    all.push({ name: "日本", n: 53, at: P.日本, jp: true, href: to("nihon"), tip: "日本の動きへ" });
    all.sort((a, b) => b.n - a.n);
    box.innerHTML = `<div class="chips spots" role="group" aria-label="地図を拡大する地域"><button type="button" data-v="">全体</button>${Object.keys(SPOTS).map(k => `<button type="button" data-v="${k}">${k}</button>`).join("")}</div>
      <div class="zoom"><svg role="group" aria-label="国・地域ごとの収録数を円で示した世界地図"><g class="base"><path class="shape" d="${P.陸}"/><path class="land" d="${P.点}"/></g><g>${all.map(o => `<a href="${o.href}" aria-label="${E(o.tip)}"><title>${E(o.tip)}</title><circle class="hit"/><circle${o.jp ? ' class="jp"' : o.non ? ' class="non"' : ""}/></a>`).join("")}</g><g>${all.map(o => `<text>${E(o.name)}</text>`).join("")}</g></svg>
      <div class="zbtn"><button type="button" data-z="in" aria-label="地図を拡大">＋</button><button type="button" data-z="out" aria-label="地図を縮小">－</button></div></div>
      <p class="note">${matchMedia("(pointer:coarse)").matches ? "二本の指で広げると拡大し、拡大中は指で動かせる。" : "ホイールか「＋」で拡大し、ドラッグで動かせる。"}</p>`;
    const view = box.querySelector(".zoom"), svg = view.querySelector("svg"), base = svg.querySelector(".base");
    const as = [...svg.querySelectorAll("a")], ts = [...svg.querySelectorAll("text")];
    all.forEach((o, j) => { o.hit = as[j].children[1]; o.c = as[j].children[2]; o.t = ts[j]; o.r0 = o.jp ? 12.8 : Math.max(2.6, Math.sqrt(o.n) * 1.75); });
    let W = 0, H = 0, fit = 1, z = 1, cx = 500, cy = 240, queued = false;
    const clamp = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v));
    const draw = () => {
      queued = false; if (!W) return;
      const k = fit * z, hw = W / 2 / k, hh = H / 2 / k;
      cx = clamp(cx, hw, 1000 - hw); cy = clamp(cy, hh, 480 - hh);
      const X = x => (x - cx) * k + W / 2, Y = y => (y - cy) * k + H / 2;
      base.setAttribute("transform", `translate(${X(0).toFixed(2)} ${Y(0).toFixed(2)}) scale(${k.toFixed(4)})`);
      view.classList.toggle("near", z >= 1.8);
      view.style.touchAction = z > 1.01 ? "none" : "pan-y";
      const grow = Math.max(.62, Math.min(1.15, fit)) * Math.pow(z, .42), done = [];
      const size = W < 620 ? 12 : 13, few = 14 * Math.pow(z, 1.7) * (W < 620 ? .6 : 1);
      all.forEach((o, j) => {
        const x = X(o.at[0]), y = Y(o.at[1]), r = Math.max(2.4, Math.min(o.r0 * grow, 46)), seen = x > -r && x < W + r && y > -r && y < H + r;
        for (const c of [o.hit, o.c]) { c.setAttribute("cx", x.toFixed(1)); c.setAttribute("cy", y.toFixed(1)); }
        o.c.setAttribute("r", r.toFixed(1)); o.hit.setAttribute("r", Math.max(r, z > 2 ? 11 : r).toFixed(1));
        // 大きな円の名前は中に、小さな円の名前は横に置く。ほかの名前と重なるものは出さない
        const w = o.name.length * size + 6, side = r < w * .25, x0 = side ? x + r + 3 : x - w / 2, ok = seen && (o.jp || j < few) && x0 > -2 && x0 + w < W + 4 && y > 8 && y < H - 6 &&
          !done.some(q => x0 < q[1] && x0 + w > q[0] && Math.abs(y - q[2]) < size + 3);
        if (ok) { done.push([x0, x0 + w, y]); o.t.setAttribute("x", (x0 + (side ? 0 : 3)).toFixed(1)); o.t.setAttribute("y", (y + size * .36).toFixed(1)); }
        o.t.style.display = ok ? "" : "none";
      });
      view.querySelector('[data-z="in"]').disabled = z >= MAX; view.querySelector('[data-z="out"]').disabled = z <= 1;
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    // 画面上の点 (px, py) の下にある場所を動かさずに拡大縮小する
    const zoomAt = (nz, px = W / 2, py = H / 2) => {
      nz = Math.min(MAX, Math.max(1, nz)); const k = fit * z, m = fit * nz;
      cx += (px - W / 2) * (1 / k - 1 / m); cy += (py - H / 2) * (1 / k - 1 / m); z = nz; mark(null); ask();
    };
    const spots = box.querySelector(".spots");
    const mark = v => spots.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", v == null ? b.dataset.v === "" && z === 1 : b.dataset.v === v));
    let anim = 0;
    const fly = (nx, ny, nz) => {
      const a = [cx, cy, Math.log(z)], b = [nx, ny, Math.log(nz)], t0 = performance.now(), id = ++anim, len = matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 420;
      const step = t => { if (id !== anim) return; const u = len ? Math.min(1, Math.max(0, t - t0) / len) : 1, e = u * u * (3 - 2 * u); cx = a[0] + (b[0] - a[0]) * e; cy = a[1] + (b[1] - a[1]) * e; z = u === 1 ? nz : Math.exp(a[2] + (b[2] - a[2]) * e); draw(); if (u < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    spots.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const s = SPOTS[b.dataset.v]; mark(b.dataset.v);
      s ? fly((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, Math.min(MAX, Math.max(1, Math.min(W / (s[2] - s[0]), H / (s[3] - s[1])) / fit))) : fly(500, 240, 1);
    });
    view.querySelector(".zbtn").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { anim++; zoomAt(z * (b.dataset.z === "in" ? 1.7 : 1 / 1.7)); } });
    // ページを送っている途中で地図の上に来たときは、そのままページを送る
    let moved = 0; addEventListener("scroll", () => { moved = performance.now(); }, { passive: true });
    view.addEventListener("wheel", e => {
      if (!e.ctrlKey && (performance.now() - moved < 350 || e.deltaY > 0 && z <= 1)) return;
      e.preventDefault(); anim++;
      const r = view.getBoundingClientRect(), d = e.deltaY * (e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? 400 : 1);
      zoomAt(z * Math.exp(-Math.max(-160, Math.min(160, d)) * (e.ctrlKey ? .01 : .0026)), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    const fingers = new Map(); let far = 0, drag = false;
    view.addEventListener("pointerdown", e => { if (e.target.closest(".zbtn") || e.button) return; if (!fingers.size) { far = 0; drag = false; } anim++; fingers.set(e.pointerId, [e.clientX, e.clientY]); });
    addEventListener("pointermove", e => {
      const was = fingers.get(e.pointerId); if (!was) return;
      const others = [...fingers].filter(f => f[0] !== e.pointerId).map(f => f[1]), now = [e.clientX, e.clientY];
      far += Math.hypot(now[0] - was[0], now[1] - was[1]);
      if (others.length) {
        const o = others[0], r = view.getBoundingClientRect(), mid = p => [(p[0] + o[0]) / 2 - r.left, (p[1] + o[1]) / 2 - r.top], gap = p => Math.max(12, Math.hypot(p[0] - o[0], p[1] - o[1])), a = mid(was), b = mid(now);
        cx -= (b[0] - a[0]) / (fit * z); cy -= (b[1] - a[1]) / (fit * z); zoomAt(z * gap(now) / gap(was), b[0], b[1]); drag = true;
      } else if (z > 1 && (drag || far > 5)) { drag = true; cx -= (now[0] - was[0]) / (fit * z); cy -= (now[1] - was[1]) / (fit * z); mark(null); ask(); }
      fingers.set(e.pointerId, now); view.classList.toggle("drag", drag);
    });
    const up = e => { fingers.delete(e.pointerId); if (!fingers.size) view.classList.remove("drag"); };
    addEventListener("pointerup", up); addEventListener("pointercancel", up);
    view.addEventListener("dragstart", e => e.preventDefault());
    view.addEventListener("click", e => { if (drag) { e.preventDefault(); e.stopPropagation(); drag = false; } }, true);
    // 二本指の動きをページ全体の拡大に取られないようにする
    view.addEventListener("touchmove", e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
    svg.addEventListener("focusin", e => {
      const o = all[as.indexOf(e.target.closest("a"))]; if (!o || !e.target.matches(":focus-visible")) return;
      const k = fit * z; if (Math.abs(o.at[0] - cx) * k > W / 2 - 20 || Math.abs(o.at[1] - cy) * k > H / 2 - 20) { [cx, cy] = o.at; ask(); }
      svg.scrollLeft = svg.scrollTop = view.scrollLeft = view.scrollTop = 0;
    });
    new ResizeObserver(() => { const w = view.clientWidth, h = view.clientHeight; if (!w || w === W && h === H) return; W = w; H = h; fit = Math.min(W / 1000, H / 480); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); draw(); }).observe(view);
    mark("");
  };
  const worldNums = () => {
    const all = S.国.flatMap(c => c.全.concat(c.地)), loc = S.国.flatMap(c => c.地).filter(b => S.状態[b[3]] !== "推定").length;
    return `<span><b>${S.数}</b>国・地域</span><span><b>${loc.toLocaleString()}</b>州や県などの会</span><span><b>${all.filter(b => b[2]).length.toLocaleString()}</b>公式サイトのURL</span>`;
  };
  const mean = { 確認済: ["確認済み", "サイトを開き、その会のものと確かめた"], ほぼ確認: ["ほぼ確認", "別の手段で本文を読んで確かめた"], 名簿掲載: ["名簿に掲載", "全国の会などの名簿にあるURL。開いての確認はこれから"],
    要再確認: ["再確認が必要", "応答はあるが、閲覧の拒否や障害で中身を確かめられなかった"], 接続できず: ["接続できず", "URLは分かっているが、確認した日には開けなかった。国外からの接続を制限している可能性もあり、サイトがないという意味ではない"], URL不明: ["URL不明", "会の存在は資料で確かめたが、サイトは見つかっていない"],
    推定: ["推定", "国の制度から会があるはずと考えた。名称も存在も確認が必要"], 別サイト化: ["別サイトに変化", "以前のアドレスが無関係なサイトに変わったため、リンクしない"], 全国の会なし: ["全国の会なし", "全国規模の会を確認できなかった"], 未確認: ["未確認", "会の有無をまだ確かめていない"] };

  const init = {
    top() {
      const on = N.会.filter(seen).length, st = N.記事.filter(a => a[1] === 0).length;
      $("top-nums").innerHTML = `<span><b>${on}<small style="font-size:.5em"> / ${N.会.length}</small></b>観測中の会${on < N.会.length ? `<br><a href="${to("nihon", "state")}">残る${N.会.length - on}会の理由</a>` : ""}</span><span><b>${N.記事.length.toLocaleString()}</b>収録した発表</span><span><b>${st.toLocaleString()}</b>うち声明・意見書など</span>`;
      $("top-map").innerHTML = tiles("a", k => `href="${to("nihon", k.id)}"`) + `<ul class="key tiles-key"><li>最近30日の発表件数</li>${[["l3", "10件以上"], ["l2", "4～9件"], ["l1", "1～3件"], ["l0", "0件"], ...(N.会.some(k => k.状 === "準備中") ? [["off", "まだ取得していない会"]] : []), ["off ng", "取得できなかった会"]].map(([c, t]) => `<li><i class="${c}"></i>${t}</li>`).join("")}</ul>`;
      $("top-map-note").textContent = `${N.時刻} 時点。会を押すと、その会の発表へ移る。「?」は、一覧に掲載日がなく数えられない会。`;
      $("top-feed").innerHTML = feed(N.記事.filter(a => a[2] && a[2] <= N.基準日 && a[3] === 0).slice(0, 9));
      $("top-world-nums").innerHTML = worldNums();
      zoomMap($("top-world"));
    },

    nihon() {
      const st = { q: "", k: "", s: "", n: 60 }, sel = $("nihon-kai");
      $("nihon-time").textContent = `最終の取得は${N.時刻}（日本時間）。懲戒に関する記事は載せていない。`;
      const groups = [...new Set(N.会.map(k => k.域))];
      sel.innerHTML = `<option value="">すべての会</option>` + groups.map(g => `<optgroup label="${E(g)}">${N.会.filter(k => k.域 === g).map(k => `<option value="${k.id}">${E(k.名)}${seen(k) ? "" : `（${k.状}）`}</option>`).join("")}</optgroup>`).join("");
      $("nihon-map").innerHTML = tiles("button", k => `type="button" data-id="${k.id}"`);
      chips($("nihon-kind"), [["", "すべて"], ...N.種.map((t, i) => [String(i), t])], "");
      const draw = () => {
        const q = fold(st.q).split(/\s+/).filter(Boolean), k = N.会.find(k => k.id === st.k);
        const hit = N.記事.filter(a => (!st.k || N.会[a[0]].id === st.k) && (st.s === "" || a[1] === +st.s) && q.every(w => fold(a[4] + N.会[a[0]].名).includes(w)));
        const soon = hit.filter(a => a[3] === 1 && a[2] > N.基準日).reverse(), past = hit.filter(a => !(a[3] === 1 && a[2] > N.基準日));
        $("nihon-soon").innerHTML = soon.length ? `<h3>これから開かれる行事</h3><div class="feed">${feed(soon)}</div>` : "";
        $("nihon-feed").innerHTML = past.length ? feed(past.slice(0, st.n)) : `<p>${k && !seen(k) ? `${E(k.名)}は${k.状 === "準備中" ? "まだ取得を始めていない" : "自動で取得できていない"}。${ext(k.url, E(k.名) + "のサイト")}で確かめてほしい。` : "条件に合う発表はない。"}</p>`;
        $("nihon-count").textContent = `${k ? k.名 + "、" : ""}${hit.length.toLocaleString()}件`;
        $("nihon-more").hidden = past.length <= st.n;
        $("nihon-map").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.id === st.k));
        sel.value = st.k;
      };
      const pick = id => { st.k = id; st.n = 60; draw(); };
      $("nihon-q").oninput = e => { st.q = e.target.value; st.n = 60; draw(); };
      sel.onchange = () => pick(sel.value);
      $("nihon-map").onclick = e => { const b = e.target.closest("button"); if (b) pick(st.k === b.dataset.id ? "" : b.dataset.id); };
      press($("nihon-kind"), v => { st.s = v; st.n = 60; draw(); });
      $("nihon-more").onclick = () => { st.n += 100; draw(); };
      draw();

      // テーマと時期
      const sei = N.記事.filter(a => a[1] === 0), of = t => sei.filter(a => t.語.some(w => a[4].normalize("NFKC").includes(w)));
      const end = new Date(N.基準日), beg = new Date(end); beg.setMonth(beg.getMonth() - 24);
      const pos = d => (new Date(d) - beg) / (end - beg) * 100, from = beg.toISOString().slice(0, 10);
      const themes = N.テーマ.map(t => ({ ...t, l: of(t).filter(a => a[2] >= from), un: of(t).filter(a => !a[2]).length })).filter(t => t.l.length).sort((a, b) => b.l.length - a.l.length);
      const theme = v => {
        const t = themes[+v]; if (!t) return;
        const ks = N.会.map((k, i) => ({ k, i })).filter(o => seen(o.k));
        let ax = "";
        for (let y = beg.getFullYear(), m = 0; y <= end.getFullYear(); m += 6) { if (m > 6) { m = 0; y++; } const d = `${y}-${m ? "07" : "01"}-01`, p = pos(d); if (p >= 0 && p < 94) ax += `<span style="left:${p}%">${y}年${m + 1}月</span>`; if (y >= end.getFullYear() && m) break; }
        const has = ks.filter(o => t.l.some(a => a[0] === o.i)), none = ks.filter(o => !has.includes(o));
        $("theme-chart").innerHTML = has.map(({ k, i }) => {
          const p = k.声明の始まり ? Math.max(0, pos(k.声明の始まり)) : 100;
          return `<div class="r"><span class="n">${E(k.字 === "一弁" ? "第一東京" : k.字 === "二弁" ? "第二東京" : k.字)}</span><div class="t">${p > 1 ? `<i style="width:${Math.min(100, p)}%" title="取得した一覧に載っていない期間"></i>` : ""}${t.l.filter(a => a[0] === i).map(a => a[5] ? `<a href="${E(a[5])}" style="left:${pos(a[2])}%" title="${E(k.名 + " " + jday(a[2]) + " " + a[4])}" aria-label="${E(k.名 + " " + jday(a[2]) + " " + a[4])}"></a>` : `<span style="left:${pos(a[2])}%" title="${E(jday(a[2]) + " " + a[4])}"></span>`).join("")}</div></div>`;
        }).join("") + `<div class="r"><span></span><div class="x">${ax}</div></div>` +
          `<ul class="items">${t.l.slice(0, 12).map(a => `<li><b>${E(N.会[a[0]].名)}</b>${jday(a[2])}<br>${ext(a[5], E(crown(N.会[a[0]], a[4])))}</li>`).join("")}</ul>`;
        $("theme-note").textContent = `最近2年分。斜線は、取得した一覧に載っていない期間で、声明がなかったという意味ではない。取得中の${ks.length}会のうち、${none.length}会の一覧には、この期間に該当する題名がなかった。${t.un ? `日付の載っていない声明${t.un}件は、図に入れていない。` : ""}題名に${t.語.map(w => `「${w}」`).join("")}のどれかを含むものを集めた。${t.l.length > 12 ? `下の題名は新しい12件。` : ""}`;
      };
      chips($("theme-chips"), themes.map((t, i) => [String(i), t.名, t.l.length]), "0");
      press($("theme-chips"), theme); theme(0);

      // 見えている会、見えていない会
      const why = { 自動取得禁止: "会の方針により自動取得をしていない", 技術的な遮断: "自動取得ができなかった", 一覧を読み取れない: "一覧のページはあるが、機械では読み取れなかった", 一覧が見当たらない: "サイト内に声明の一覧を確認できなかった", 直リンク禁止: NOLINK };
      const reason = k => {
        const j = k.情;
        if (j) return why[j.事情] + "。" + (j.事情 === "技術的な遮断" ? `${j.説明 ? E(j.説明) + "。" : ""}会の方針によるものかは不明。` : "") + (j.人が閲覧した日 ? `${jday(j.人が閲覧した日)}に人が閲覧して確認。` : "") + (j.方針のページ ? ext(j.方針のページ, "会の方針") + "、" : "") + `${jday(j.確認日)}確認`;
        return k.訳 ? `最後の取得で一部または全部が読めなかった（${E(k.訳)}）。会の方針によるものかは不明` : "";
      };
      const cnt = {}; N.会.forEach(k => cnt[k.状] = (cnt[k.状] || 0) + 1);
      const un = N.会.filter(k => !seen(k));
      $("state-list").innerHTML = `<p class="nums">${["観測中", "一部のみ", "取得できず", "準備中"].filter(s => cnt[s]).map(s => `<span><b>${cnt[s]}</b>${s}</span>`).join("")}</p>` +
        (un.length ? `<h3>取得できていない${un.length}会とその理由</h3><ul class="unseen">${un.map(k => `<li>${ext(k.url, E(k.名))}<p>${reason(k) || "まだ取得を始めていない"}</p></li>`).join("")}</ul><h3>すべての会</h3>` : "") + `<div class="blocks">` + groups.map(g => `<div><h3>${E(g)}</h3><ul>${N.会.filter(k => k.域 === g).map(k => `<li><span class="${k.状 === "観測中" ? "ok" : k.状 === "準備中" ? "" : "ng"}">${k.状}</span>${ext(k.url, E(k.名))}${seen(k) && reason(k) ? `<p>${reason(k)}</p>` : ""}</li>`).join("")}</ul></div>`).join("") + "</div>";

      return x => { if (x === "state") $("nihon-state").scrollIntoView({ block: "start", behavior: "instant" }); else if (N.会.some(k => k.id === x)) { pick(x); $("nihon-count").scrollIntoView({ block: "center", behavior: "instant" }); } };
    },

    sekai() {
      const st = { q: "", a: "", w: "" };
      $("sekai-nums").innerHTML = worldNums();
      zoomMap($("sekai-map"));
      const areas = [...new Set(S.国.map(c => c.域))];
      chips($("sekai-area"), [["", "全地域"], ...areas.map(a => [a, a, S.国.filter(c => c.域 === a).length])], "");
      const used = new Set(S.国.flatMap(c => c.全.concat(c.地)).map(b => b[3]));
      $("sekai-legend").innerHTML = S.状態.map((s, i) => used.has(i) ? `<li title="${E(mean[s][1])}"><i class="mk m${i}"></i>${mean[s][0]}</li>` : "").join("");
      const bar = (b, local) => {
        const own = b[0] || b[1], name = local && b[4] && !own.includes(b[4]) ? `${own}（${b[4]}）` : own, s = mean[S.状態[b[3]]][0];
        return `<div class="bar"><i class="mk m${b[3]}" title="${s}"></i><span>${ext(b[2], E(name || s))}${b[0] && b[1] ? `<small>${E(b[1])}</small>` : ""}${[3, 4, 5, 7, 8, 9].includes(b[3]) && (!local || b[3] !== 5) && name && !name.startsWith("（") ? `<small>${s}</small>` : ""}</span></div>`;
      };
      const key = S.国.map(c => ({ me: fold([c.名, ...c.全.flatMap(b => [b[0], b[1]])].join(" ")), lo: c.地.map(b => fold(b[0] + " " + b[1] + " " + b[4])) }));
      const locals = l => `<div class="locals">${l.map(b => bar(b, true)).join("")}</div>`;
      const draw = () => {
        const q = fold(st.q).split(/\s+/).filter(Boolean); let nc = 0, nl = 0, html = "";
        for (const a of areas) {
          if (st.a && a !== st.a) continue;
          let part = "";
          S.国.forEach((c, i) => {
            if (c.域 !== a) return;
            const nat = c.全.some(b => b[2]);
            if (st.w === "chi" && !c.地.length || st.w === "url" && !nat || st.w === "non" && urls(c)) return;
            const me = q.every(w => key[i].me.includes(w)), lo = q.length && !me ? c.地.filter((b, j) => q.every(w => (key[i].lo[j] + " " + key[i].me).includes(w))) : c.地;
            if (!me && !lo.length) return;
            nc++; nl += lo.length;
            const some = q.length && !me, sum = some ? `一致した地方の会 ${lo.length}` : `地方の会 ${c.地.length}${c.総 > c.地.length ? `（全${c.総}のうち）` : ""}`;
            part += `<article class="land-row" id="c${i}"><h3>${E(c.名)}</h3><div>${c.全.length ? c.全.map(b => bar(b)).join("") : ""}${c.仕 ? `<p class="sys">${E(c.仕)}${c.簿 ? `。${ext(c.簿, "名簿")}` : ""}</p>` : ""}${c.地.length ? `<details data-i="${i}"${some ? " open" : ""}><summary>${sum}</summary>${some ? locals(lo) : ""}</details>` : ""}</div></article>`;
          });
          if (part) html += `<section><h2>${E(a)}</h2>${part}</section>`;
        }
        $("sekai-list").innerHTML = html || "<p>条件に合う会はない。別の表記でも試してほしい。</p>";
        $("sekai-count").textContent = `${nc === S.国.length ? S.数 : nc}の国・地域、地方の会 ${nl.toLocaleString()}（推定を含む）`;
      };
      const fill = d => { if (d.open && !d.querySelector(".locals")) d.insertAdjacentHTML("beforeend", locals(S.国[+d.dataset.i].地)); };
      $("sekai-list").addEventListener("toggle", e => { if (e.target.matches("details")) fill(e.target); }, true);
      let timer; $("sekai-q").oninput = e => { clearTimeout(timer); timer = setTimeout(() => { st.q = e.target.value; draw(); }, 120); };
      $("sekai-show").onchange = e => { st.w = e.target.value; draw(); };
      press($("sekai-area"), v => { st.a = v; draw(); });
      draw();
      return x => {
        if (!/^c\d+$/.test(x)) return;
        if (!$(x)) { Object.assign(st, { q: "", a: "", w: "" }); $("sekai-q").value = $("sekai-show").value = ""; $("sekai-area").querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", !i)); draw(); }
        const el = $(x); if (!el) return;
        document.querySelectorAll(".land-row.hit").forEach(h => h.classList.remove("hit")); el.classList.add("hit");
        const d = el.querySelector("details"); if (d) { d.open = true; fill(d); }
        el.scrollIntoView({ block: "start", behavior: "instant" });
      };
    },

    sns() {
      const has = C.会.filter(k => k.キ.有 === "あり"), call = C.会.filter(k => k.キ.有 === "募集中"), bar = C.会.filter(k => k.分 === "単位会"), fed = C.会.filter(k => k.分 === "連合会");
      const top = has.filter(k => k.分 !== "単位会"), own = has.filter(k => k.分 === "単位会"), sn = l => l.filter(k => k.S.length).length;
      $("sns-lead").textContent = `全国${bar.length}の弁護士会のうち、キャラクターを確認できたのは${own.length}会、公式SNSは${sn(bar)}会。日弁連にも${top.map(k => `「${k.キ.名}」`).join("")}がいる。連合会は${fed.length}のうち${sn(fed)}つにSNSを確認した。`;
      $("sns-time").textContent = `${jday(C.調査日)}${C.追加調査日 ? `（日弁連と連合会は${jday(C.追加調査日)}）` : ""}に調べた結果。見つからないことは、存在しないことを意味しない。`;
      const links = l => `<div class="links">${l.filter(x => x[1]).map(x => `<a href="${E(x[1])}" title="${E(x[2])}">${E(x[0])}</a>`).join("")}</div>`;
      const uniq = l => { const n = {}; return l.map(x => { n[x[0]] = (n[x[0]] || 0) + 1; return [x[0] + (n[x[0]] > 1 ? n[x[0]] : ""), x[1], x[2]]; }); };
      const card = k => `<article id="ch-${k.id}"><p class="of">${E(k.名)}</p><h3>${E(k.キ.名 || "名前は確認中")}</h3>${k.キ.元 || k.キ.年 ? `<p class="mo">${E([k.キ.元, k.キ.年 && k.キ.年 + "年から"].filter(Boolean).join("、"))}</p>` : ""}<p>${E(k.キ.文)}${k.キ.確 === "要確認" ? "（要確認）" : ""}</p>${links(uniq(k.キ.リ).map(l => l[1].startsWith(k.url) ? [crown(k, l[0]), l[1], l[2]] : l))}${k.禁 ? `<p class="mo">紹介のページは会のサイトにある。${ext(k.url, "トップページ")}から参照されたい。</p>` : ""}</article>`;
      $("chara-top").innerHTML = top.map(card).join("");
      $("chara").innerHTML = own.map(card).join("");
      $("chara-note").innerHTML = call.map(k => `${E(k.名)}は公募中。${k.キ.リ.map(l => ext(l[1], E(crown(k, l[2])))).join("、")}`).join("<br>");
      $("chara-world").innerHTML = C.海外.map(k => `<article><p class="of">${E(k.国)}、${E(k.会)}</p><h3>${E(k.名)}</h3><p>${E(k.紹介)}</p>${links(k.リンク.map(l => [l[0], l[1], ""]))}</article>`).join("");
      const media = {}; C.会.forEach(k => new Set(k.S.map(s => s[0])).forEach(m => media[m] = (media[m] || 0) + 1));
      chips($("sns-media"), [["", "すべて"], ...Object.entries(media).sort((a, b) => b[1] - a[1]).map(([m, n]) => [m, m, n])], "");
      const path = { 動画経由: "会のサイトからは動画を経てたどれる", たどれない: "会のサイトからのリンクは見つからず", 未確認: "会のサイトからたどれるかは未確認" };
      const draw = m => {
        for (const k of C.会) k.群 = k.分 === "単位会" ? k.域 : "日弁連と連合会";
        const g = [...new Set(C.会.map(k => k.群))];
        $("sns-list").innerHTML = g.map(a => { const l = C.会.filter(k => k.群 === a && (!m || k.S.some(s => s[0] === m))); return l.length ? `<div><h3>${E(a)}</h3><ul>${l.map(k => `<li>${ext(k.url, E(k.名))}<div>${k.S.filter(s => !m || s[0] === m).map(s => `<span>${ext(s[1], E(s[0]))}${s[3] ? `<small>「${E(s[3])}」</small>` : ""}${s[4] ? `<small>（${E(s[4])}）</small>` : ""}</span>`).join("") || "<small>見つからず</small>"}${path[k.道] ? `<small>${path[k.道]}</small>` : ""}</div></li>`).join("")}</ul></div>` : ""; }).join("");
      };
      press($("sns-media"), draw); draw("");
      return x => { const el = $(x); if (el) el.scrollIntoView({ block: "center", behavior: "instant" }); };
    },

    links() {}, wlinks() {},  // 組み立て.py が中身まで書き出す

    about() {
      $("about-states").innerHTML = S.状態.map((s, i) => `<dt><i class="mk m${i}"></i>${mean[s][0]}</dt><dd>${mean[s][1]}。</dd>`).join("");
    }
  };

  const ready = {}, pages = [...document.querySelectorAll("main")];
  const go = first => {
    let p = pages[0].dataset.page, x = decodeURIComponent(location.hash.slice(1));
    if (one) {
      const m = x.match(/^([a-z]+)(?:-(.+))?$/);
      if (x === "honbun") return;
      p = m && files[m[1]] ? m[1] : "top"; x = m && files[m[1]] ? m[2] || "" : "";
      pages.forEach(e => e.hidden = e.dataset.page !== p);
      document.querySelectorAll("[data-nav]").forEach(a => a.dataset.nav === p ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
      if (!first && !x) scrollTo({ top: 0, behavior: "instant" });
    }
    if (!(p in ready)) ready[p] = init[p]() || (() => {});
    if (x) ready[p](x);
  };
  // 誤りの知らせには、見ていたページのURLを添える
  document.addEventListener("click", e => {
    const l = e.target.closest?.("a[data-report]"); if (!l) return;
    const u = new URL(l.href); u.searchParams.set("page", location.href.split("?")[0]); l.href = u;
  }, true);
  addEventListener("hashchange", () => go(false));
  go(true);
}
