(() => {
  const Y = window.Yice;
  if (!Y) {
    document.getElementById("app").innerHTML = "<p>解读引擎未能加载。</p>";
    return;
  }

  const YAO_POS = ["初", "二", "三", "四", "五", "上"];
  const METHODS = [
    { id: "coin", label: "铜钱摇卦", desc: "三枚铜钱各抛六次，最经典" },
    { id: "yarrow", label: "蓍草大衍", desc: "大衍之数，仪式郑重" },
    { id: "meihua", label: "梅花易数", desc: "取三个数字即可成卦" },
    { id: "direct", label: "直接输入", desc: "已知六爻阴阳，直接填写" },
  ];
  const TEN = [
    ["一", "为什么中华文明能够源远流长？", "以象观势，以教化人，以包容成其大。", "文明不绝，因有可传承的精神结构：易经教人借象明势、辅助抉择；儒家凝聚认同、规范秩序。三者合力，使这个民族在万变中仍有根。"],
    ["二", "易经在中国传统文化中扮演什么角色？", "观象不观命，察势不察鬼神。", "《易经》以阴阳八卦、六十四卦描述变化之道，教人知进退、识时机。它是一面镜子：照局势，不代你签字。"],
    ["三", "为什么要用易经起卦？", "先问一事，再起卦观象。", "岔路口最难的是心绪纷乱。起卦把心念收成「清晰一问」：先静心，再观象。六爻既成，本卦变卦同现。"],
    ["四", "易经起卦是迷信吗？", "卦象是镜，照当下之势，非未来定数。", "迷信是无理由盲信。起卦是借象明理：先问清，再以卦照局。算命求定数，起卦求明势。"],
    ["五", "为什么说起卦能够做到准确？", "卦不答定数，而照当下之势。", "六十四卦是古人对世事万变的高度提炼。问题越准，象意越切。故非预言未来，而是照见当下。"],
    ["六", "越古老、越传统，是否越准确？", "三千年传续不绝，本身便是最长的验证。", "经典流传三千年，本身即经无数检验。铜钱重普及，蓍草重大衍，梅花重时空，直书重复盘。"],
    ["七", "起卦能提供什么帮助？", "不是替你选，而是帮你看清再选。", "厘清你在哪、阻滞何在、何时宜进何时宜守，并收束到可执行的一步。"],
    ["八", "易测创立者的初衷是什么？", "让三千年的智慧，用在今晚这一个抉择上。", "太多人在岔路口辗转难眠。易测把起卦以庄重的方式带给需要它的人：诚心问事，静观其象。"],
    ["九", "如何从迷茫中做出更正确的决策？", "清晰一问 → 笃定前行。", "问清：把模糊焦虑化成一事一问。观象：默念所问，成卦观象。笃行：读解读、可存档。"],
    ["十", "「让天下没有难做的决策」是什么意思？", "易测，让天下没有难做的决策。", "不是万事不用想，而是诚心问一事、静观其象，再难的抉择也能找到方向。"],
  ];

  const state = {
    view: "home",
    step: 1,
    category: "career",
    question: Y.QUESTIONS.career[0],
    custom: "",
    method: "coin",
    yao: [],
    meihua: { a: "", b: "", c: "" },
    direct: [null, null, null, null, null, null],
    detailId: null,
    learnOpen: null,
  };

  const app = document.getElementById("app");
  const menu = document.getElementById("menu");
  const menuBtn = document.getElementById("menu-btn");

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function effectiveQuestion() {
    return state.custom.trim() || state.question;
  }

  function catOf(id) {
    return Y.CATEGORIES.find((c) => c.id === id) || Y.CATEGORIES[0];
  }

  function relativeTime(ts) {
    const d = Date.now() - ts;
    if (d < 60_000) return "刚刚";
    if (d < 3_600_000) return `${Math.floor(d / 60_000)} 分钟前`;
    if (d < 86_400_000) return `${Math.floor(d / 3_600_000)} 小时前`;
    return new Date(ts).toLocaleString("zh-CN");
  }

  function yaoBars(list) {
    return `<div class="yao-stack">${list
      .map((y, i) => {
        const chg = y.changing ? " chg" : "";
        const bar =
          y.yang === 1
            ? `<div class="bar yang${chg}"></div>`
            : `<div class="bar yin${chg}"><i></i><i></i></div>`;
        return `<div class="yao-row"><span style="width:14px;font-size:10px;color:var(--muted)">${i + 1}</span>${bar}</div>`;
      })
      .join("")}</div>`;
  }

  function readHash() {
    const raw = (location.hash || "#/").replace(/^#/, "") || "/";
    const parts = raw.split("/").filter(Boolean);
    if (parts[0] === "divine") {
      state.view = "divine";
      if (state.step !== 3) state.step = state.step || 1;
      return;
    }
    if (parts[0] === "history" && parts[1]) {
      state.view = "detail";
      state.detailId = decodeURIComponent(parts[1]);
      return;
    }
    if (parts[0] === "history") {
      state.view = "history";
      return;
    }
    if (parts[0] === "learn") {
      state.view = "learn";
      return;
    }
    state.view = "home";
  }

  function go(to, id) {
    menu.classList.remove("open");
    if (to === "divine") {
      state.view = "divine";
      if (state.step === 3 && state.yao.length !== 6) state.step = 1;
      location.hash = "#/divine";
    } else if (to === "history") {
      state.view = "history";
      location.hash = "#/history";
    } else if (to === "detail") {
      state.view = "detail";
      state.detailId = id;
      location.hash = `#/history/${encodeURIComponent(id)}`;
    } else if (to === "learn") {
      state.view = "learn";
      location.hash = "#/learn";
    } else {
      state.view = "home";
      location.hash = "#/";
    }
    render();
  }

  function resetDivine() {
    state.step = 1;
    state.yao = [];
    state.meihua = { a: "", b: "", c: "" };
    state.direct = [null, null, null, null, null, null];
    state.category = "career";
    state.question = Y.QUESTIONS.career[0];
    state.custom = "";
    state.method = "coin";
  }

  function setMethod(id) {
    state.method = id;
    state.yao = [];
    state.meihua = { a: "", b: "", c: "" };
    state.direct = [null, null, null, null, null, null];
  }

  function tossOne() {
    if (state.yao.length >= 6) return;
    const next = state.method === "yarrow" ? Y.yarrowYao() : Y.tossCoins();
    state.yao = [...state.yao, next];
  }

  function fillMeihua(kind) {
    if (kind === "time") {
      const t = Y.meihuaFromDate(new Date());
      state.meihua = { a: String(t.a), b: String(t.b), c: String(t.c), hint: t.summary };
    } else {
      state.meihua = {
        a: String(Math.floor(Math.random() * 99) + 1),
        b: String(Math.floor(Math.random() * 99) + 1),
        c: String(Math.floor(Math.random() * 99) + 1),
        hint: "",
      };
    }
  }

  function submitMeihua() {
    const a = parseInt(state.meihua.a, 10);
    const b = parseInt(state.meihua.b, 10);
    const c = parseInt(state.meihua.c, 10);
    if (!a || !b || !c) return;
    state.yao = Y.meihuaToYao(a, b, c);
  }

  function submitDirect() {
    if (state.direct.some((n) => n == null)) return;
    state.yao = state.direct.map((n) => Y.yaoFromSum(n));
  }

  function builtReading(yaoList, category, question, method) {
    const bits = yaoList.map((y) => y.yang);
    const ben = Y.hexFromYao(bits);
    const changingIdx = yaoList.findIndex((y) => y.changing);
    const changingLine = changingIdx >= 0 ? changingIdx + 1 : 0;
    const changed = bits.map((y, i) => (yaoList[i].changing ? (y === 1 ? 0 : 1) : y));
    const hasChange = yaoList.some((y) => y.changing);
    const bian = hasChange ? Y.hexFromYao(changed) : null;
    const yao = yaoList.map((y) => ({ yang: y.yang, changing: y.changing, label: y.label }));
    const input = {
      category,
      question,
      benName: ben.name,
      bianName: bian?.name ?? null,
      changingLine,
      castMethod: method,
      yao,
    };
    const local = Y.interpretLocally(input);
    const facts = Y.extractInterpretFacts(input);
    return { ben, bian, changingLine, yao, local, facts, category, question, method };
  }

  function persistReading(reading) {
    const rec = {
      id: Y.generateRandomId(),
      createdAt: Date.now(),
      category: reading.category,
      question: reading.question,
      benName: reading.ben.name,
      benChar: reading.ben.char,
      bianName: reading.bian?.name,
      bianChar: reading.bian?.char,
      changingLine: reading.changingLine,
      yao: reading.yao,
      interpretation: reading.local.text,
      sections: reading.local.sections,
      facts: reading.facts || undefined,
      castMethod: reading.method,
    };
    Y.saveHistoryRecord(rec);
    return rec.id;
  }

  function sectionPlain(section) {
    if (section?.lines?.length) {
      return section.lines.map((l) => (l.label ? `${esc(l.label)}：${esc(l.text)}` : esc(l.text)));
    }
    const t = section?.analysis || section?.body || "";
    return t ? [esc(t)] : [];
  }

  function renderFacts(facts, category) {
    if (!facts) return "";
    const { benGua, changingLine, bianGua, meihua } = facts;
    const benPlain = Y.getGuaciPlainSummary(benGua.name, category);
    const benXiang = Y.getXiangPlainSummary(benGua.name);
    const yaoPlain = changingLine?.position
      ? Y.getYaoPlainSummary(benGua.name, changingLine.position, category)
      : null;
    const yaoXiang = changingLine?.position
      ? Y.getYaoXiangPlainSummary(changingLine.position, changingLine.yinyang, category)
      : null;
    const bianPlain = bianGua ? Y.getGuaciPlainSummary(bianGua.name, category) : null;
    const xiangShow =
      benXiang && benXiang !== benPlain
        ? benXiang
        : benXiang && benPlain
          ? "象意与卦辞同向，见上卦辞白话。"
          : benXiang;

    const classic = (label, text, plain) => {
      if (!text) return "";
      return `<div class="classic"><div class="lab">${esc(label)}</div><div class="txt">${esc(text)}</div>${
        plain ? `<div class="plain"><span class="kicker">白话</span>${esc(plain)}</div>` : ""
      }</div>`;
    };

    return `<section class="facts" aria-label="卦象原文">
      <div class="divider">卦象原文</div>
      <p class="hint">先读原文，再看白话。</p>
      <p class="kicker">① 本卦 · ${esc(benGua.name)} ${esc(benGua.char)}</p>
      <p class="hint">${esc(benGua.lower)}下${esc(benGua.upper)}上 · 下${esc(benGua.lowerWuxing)}上${esc(benGua.upperWuxing)}</p>
      ${classic("卦辞", benGua.guaci, benPlain)}
      ${classic("象曰", benGua.xiangci, xiangShow)}
      ${
        changingLine
          ? `<div class="block" style="margin-top:12px">
              <p class="kicker">② 动爻 · 第${YAO_POS[changingLine.position - 1]}爻${changingLine.yinyang ? " · " + changingLine.yinyang : ""}</p>
              ${classic("爻辞", changingLine.yaoci, yaoPlain)}
              ${classic("小象", changingLine.yaoxiang, yaoXiang)}
            </div>`
          : `<p class="hint">② 静卦 · 无动爻</p>`
      }
      ${
        bianGua
          ? `<p class="kicker" style="margin-top:12px">③ 变卦 · ${esc(bianGua.name)} ${esc(bianGua.char)}</p>
             ${classic("卦辞", bianGua.guaci, bianPlain)}`
          : ""
      }
      ${
        meihua
          ? `<p class="hint" style="margin-top:12px">梅花体用：体${esc(meihua.ti)} · 用${esc(meihua.yong)}（${esc(meihua.relation)}）· 互卦${esc(meihua.mutual)}</p>`
          : ""
      }
    </section>`;
  }

  function renderSections(sections, text) {
    const organized = Y.organizeInterpretSections(sections || []);
    if (!organized) {
      return `<div class="block">${esc(text || "")}</div>`;
    }
    const headline = organized.headline || organized.overview;
    const dims = organized.dimensions || [];
    const headlineText = headline ? sectionPlain(headline).join("") : "";
    const dimHtml = dims
      .map((d) => {
        const items = sectionPlain(d)
          .map((line) => `<li>${line}</li>`)
          .join("");
        return `<article class="dim block"><h3>${esc(d.title)}</h3><ul>${items}</ul></article>`;
      })
      .join("");
    const verdictLines = sectionPlain(organized.verdict);
    const timing = organized.timing ? sectionPlain(organized.timing).join("") : "";
    const action = organized.action ? sectionPlain(organized.action).join("") : "";
    return `
      ${headlineText ? `<div class="headline"><p class="kicker">一句话定性</p><p>${headlineText}</p></div>` : ""}
      ${dims.length ? `<div class="divider">分维解读</div>${dimHtml}` : ""}
      <div class="verdict block">
        <p class="kicker">断语</p>
        <p class="big">${verdictLines.join("<br/>")}</p>
        ${timing ? `<p class="hint" style="margin-top:10px">${timing}</p>` : ""}
        ${action ? `<p class="hint">${action}</p>` : ""}
      </div>`;
  }

  function renderReading(reading, opts = {}) {
    const cat = catOf(reading.category);
    return `
      <div class="hex-head">
        <div class="hex-pair">
          <div class="hex-one"><div class="hex-char">${esc(reading.ben.char)}</div><div class="hex-name">${esc(reading.ben.name)}卦</div></div>
          ${
            reading.bian
              ? `<div style="color:var(--muted)">→</div>
                 <div class="hex-one"><div class="hex-char">${esc(reading.bian.char)}</div><div class="hex-name">${esc(reading.bian.name)}卦（变）</div></div>`
              : ""
          }
        </div>
        <div style="text-align:right">
          <span class="tag">${esc(cat.label)}</span>
          <div class="hint" style="margin:8px 0 0">${reading.changingLine ? `第${YAO_POS[reading.changingLine - 1]}爻动` : "静卦"}</div>
          <div>${esc(reading.question)}</div>
        </div>
      </div>
      ${yaoBars(reading.yao)}
      ${renderFacts(reading.facts, reading.category)}
      <p class="kicker">本地解读</p>
      ${renderSections(reading.local.sections, reading.local.text)}
      <div class="actions">
        ${opts.again ? `<button class="btn-gold" type="button" data-act="again">再问一卦</button>` : ""}
        <a class="btn" href="#/history" data-act="go" data-to="history">查看卦档</a>
        ${opts.deleteId ? `<button class="btn-danger" type="button" data-act="delete" data-id="${esc(opts.deleteId)}">删除此卦</button>` : ""}
      </div>`;
  }

  function renderHome() {
    return `<div class="home">
      <div class="ritual">易 测</div>
      <h1>让天下没有难做的决策</h1>
      <button class="btn-gold home-cta" type="button" data-act="go" data-to="divine">开始问卜 →</button>
      <div class="home-foot">
        <a href="#/history" data-act="go" data-to="history">历史卦象</a>·
        <a href="#/learn" data-act="go" data-to="learn">十问入门</a>
      </div>
    </div>`;
  }

  function renderSteps() {
    const items = [
      [1, "问题"],
      [2, "起卦"],
      [3, "解读"],
    ];
    return `<div class="step-bar">${items
      .map(([n, label], i) => {
        const cls = state.step === n ? "active" : state.step > n ? "done" : "";
        const btn =
          state.step > n
            ? `<button type="button" data-act="step" data-n="${n}" style="all:unset;cursor:pointer;display:flex;align-items:center;gap:6px">${label}</button>`
            : label;
        return `${i ? '<div class="step-line"></div>' : ""}<div class="step-item ${cls}"><span class="step-dot">${n}</span>${btn}</div>`;
      })
      .join("")}</div>`;
  }

  function renderQuestion() {
    const qs = Y.QUESTIONS[state.category] || [];
    return `
      <h1 class="sr">问卜</h1>
      ${renderSteps()}
      <p class="hint">你想问的是哪方面的事？</p>
      <div class="cats">
        ${Y.CATEGORIES.map(
          (c) =>
            `<button class="chip${c.id === state.category ? " on" : ""}" type="button" data-act="cat" data-id="${c.id}">${esc(c.label)}</button>`,
        ).join("")}
      </div>
      <p class="hint" style="margin-top:16px">选一个接近你情况的问题，或自己描述</p>
      ${qs
        .map(
          (q) =>
            `<button class="q-btn${q === state.question && !state.custom ? " on" : ""}" type="button" data-act="q" data-q="${esc(q)}">${esc(q)}</button>`,
        )
        .join("")}
      <input class="input" id="custom-q" placeholder="或者用自己的话描述…" value="${esc(state.custom)}" />
      <div class="row-end"><button class="btn-ink" type="button" data-act="to-cast">下一步：起卦观象 →</button></div>`;
  }

  function renderCast() {
    const done = state.yao.length === 6;
    let body = "";
    if (state.method === "coin" || state.method === "yarrow") {
      body = `<div class="altar">
        <p class="hint">${state.method === "yarrow" ? "大衍五十 · 分二挂一" : "三钱六掷 · 诚心一投"}</p>
        <p>${done ? "卦成" : `已得 ${state.yao.length} / 6 爻`}</p>
        ${state.yao.length ? yaoBars(state.yao) : ""}
        ${
          done
            ? ""
            : `<button class="btn-ink" type="button" data-act="toss">${state.yao.length ? "再投一爻" : "敬投 · 初爻"}</button>`
        }
      </div>`;
    } else if (state.method === "meihua") {
      const ready = parseInt(state.meihua.a, 10) && parseInt(state.meihua.b, 10) && parseInt(state.meihua.c, 10);
      body = `<div class="altar" style="text-align:left">
        <p style="text-align:center;font-family:var(--font-serif)">梅花易数 · 以数起卦</p>
        <div class="meihua-grid">
          ${["下卦", "上卦", "动爻"]
            .map(
              (lab, i) =>
                `<div class="slot"><label>${lab}</label><input class="input" data-mh="${["a", "b", "c"][i]}" inputmode="numeric" value="${esc(state.meihua[["a", "b", "c"][i]])}" placeholder="—" /></div>`,
            )
            .join("")}
        </div>
        <div class="actions" style="margin-top:12px">
          <button class="btn" type="button" data-act="mh-time">以当下时辰</button>
          <button class="btn" type="button" data-act="mh-rand">随机起念</button>
          <button class="btn-ink" type="button" data-act="mh-go" ${ready ? "" : "disabled"}>观象成卦</button>
        </div>
        ${state.meihua.hint ? `<p class="hint">${esc(state.meihua.hint)}</p>` : ""}
        ${done ? yaoBars(state.yao) : ""}
      </div>`;
    } else {
      body = `<div class="altar" style="text-align:left">
        <p class="hint">每爻填 6 老阴、7 少阳、8 少阴、9 老阳</p>
        <div class="direct-grid">
          ${state.direct
            .map((n, i) => {
              const btns = [6, 7, 8, 9]
                .map(
                  (v) =>
                    `<button type="button" class="${n === v ? "on" : ""}" data-act="direct" data-i="${i}" data-v="${v}">${v}</button>`,
                )
                .join("");
              return `<div class="direct-row"><span>${YAO_POS[i]}爻</span><div class="num-btns">${btns}</div></div>`;
            })
            .join("")}
        </div>
        <div class="row-end"><button class="btn-ink" type="button" data-act="direct-go" ${
          state.direct.every((n) => n != null) ? "" : "disabled"
        }>落墨成卦</button></div>
        ${done ? yaoBars(state.yao) : ""}
      </div>`;
    }

    return `
      ${renderSteps()}
      <p class="hint">所问 · ${esc(effectiveQuestion())}</p>
      <p class="hint">问事既明，选一种起卦方式，默念所问而观象</p>
      <div class="methods">
        ${METHODS.map(
          (m) =>
            `<button class="method-card${m.id === state.method ? " on" : ""}" type="button" data-act="method" data-id="${m.id}"><b>${esc(m.label)}</b><span>${esc(m.desc)}</span></button>`,
        ).join("")}
      </div>
      ${body}
      ${done ? `<div class="row-end"><button class="btn-ink" type="button" data-act="to-result">下一步：观解读 →</button></div>` : ""}`;
  }

  function renderResult() {
    if (state.yao.length !== 6) {
      return `${renderSteps()}<div class="empty">六爻未齐，请先完成起卦。<div class="row-end"><button class="btn-gold" data-act="step" data-n="2">返回起卦</button></div></div>`;
    }
    const reading = builtReading(state.yao, state.category, effectiveQuestion(), state.method);
    if (reading.ben.name === "?") {
      return `${renderSteps()}<div class="empty">卦象未成，请返回重新起卦。</div>`;
    }
    if (!state._savedFor) {
      persistReading(reading);
      state._savedFor = reading.ben.name + reading.question + state.yao.map((y) => y.sum).join("");
    }
    return `${renderSteps()}${renderReading(reading, { again: true })}`;
  }

  function renderDivine() {
    const body = state.step === 1 ? renderQuestion() : state.step === 2 ? renderCast() : renderResult();
    return `<a class="back" href="#/" data-act="go" data-to="home">← 返回</a>${body}`;
  }

  function renderHistory() {
    const items = Y.loadHistory();
    if (!items.length) {
      return `<h1 style="font-family:var(--font-serif);font-size:18px">卦象档案</h1>
        <div class="empty">卦象档案尚空。每一次问卜都值得留存。</div>
        <div class="row-end"><a class="btn-gold" href="#/divine" data-act="go" data-to="divine">去起一卦</a></div>`;
    }
    return `<div style="display:flex;justify-content:space-between;align-items:baseline">
        <h1 style="font-family:var(--font-serif);font-size:18px;margin:0">卦象档案</h1>
        <span class="hint">${items.length} 条</span>
      </div>
      <div style="margin-top:16px">${items
        .map((h) => {
          const cat = catOf(h.category);
          return `<a class="hist-item" href="#/history/${encodeURIComponent(h.id)}" data-act="go" data-to="detail" data-id="${esc(h.id)}">
            <div class="hist-char">${esc(h.benChar || "—")}</div>
            <div style="flex:1;min-width:0">
              <div class="hist-q">${esc(h.question)}</div>
              <div class="hist-meta"><span class="tag">${esc(cat.label)}</span> ${esc(h.benName)}卦 · ${esc(relativeTime(h.createdAt))}</div>
            </div>
          </a>`;
        })
        .join("")}</div>`;
  }

  function renderDetail() {
    const rec = Y.resolveHistoryById(state.detailId);
    if (!rec) {
      return `<div class="empty">找不到记录。<div class="row-end"><a class="btn" href="#/history" data-act="go" data-to="history">返回历史</a></div></div>`;
    }
    const reading = {
      ben: { name: rec.benName, char: rec.benChar },
      bian: rec.bianName ? { name: rec.bianName, char: rec.bianChar } : null,
      changingLine: rec.changingLine,
      yao: rec.yao || [],
      local: { text: rec.interpretation, sections: rec.sections || [] },
      facts: rec.facts,
      category: rec.category,
      question: rec.question,
      method: rec.castMethod,
    };
    return `<a class="back" href="#/history" data-act="go" data-to="history">← 返回历史</a>${renderReading(reading, {
      again: true,
      deleteId: rec.id,
    })}`;
  }

  function renderLearn() {
    return `<h1 style="font-family:var(--font-serif);font-size:18px">十问入门</h1>
      <p class="hint">先把心收回来，再谈起卦。</p>
      ${TEN.map(
        ([num, q, quote, a], i) =>
          `<button class="learn-item${state.learnOpen === i ? " open" : ""}" type="button" data-act="learn" data-i="${i}">
            <div class="q">${num}　${esc(q)}</div>
            <div class="a">${esc(a)}<div class="quote">${esc(quote)}</div></div>
          </button>`,
      ).join("")}`;
  }

  function render() {
    const views = {
      home: renderHome,
      divine: renderDivine,
      history: renderHistory,
      detail: renderDetail,
      learn: renderLearn,
    };
    app.innerHTML = (views[state.view] || renderHome)();
    menuBtn.textContent =
      state.view === "divine" ? "菜单 · 起卦" : state.view === "history" || state.view === "detail" ? "菜单 · 历史" : state.view === "learn" ? "菜单 · 十问" : "菜单 · 首页";
    document.querySelectorAll(".menu-item").forEach((el) => {
      el.classList.toggle("is-active", el.getAttribute("data-to") === (state.view === "detail" ? "history" : state.view));
    });
    const custom = document.getElementById("custom-q");
    if (custom) {
      custom.addEventListener("input", () => {
        state.custom = custom.value;
      });
    }
    app.querySelectorAll("[data-mh]").forEach((el) => {
      el.addEventListener("input", () => {
        state.meihua[el.getAttribute("data-mh")] = el.value;
      });
    });
  }

  document.body.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act]");
    if (!t) {
      if (!e.target.closest("#menu")) menu.classList.remove("open");
      return;
    }
    const act = t.getAttribute("data-act");
    if (act === "menu") {
      menu.classList.toggle("open");
      return;
    }
    if (act === "go") {
      e.preventDefault();
      go(t.getAttribute("data-to"), t.getAttribute("data-id"));
      return;
    }
    if (act === "cat") {
      state.category = t.getAttribute("data-id");
      state.question = Y.QUESTIONS[state.category][0];
      state.custom = "";
      render();
      return;
    }
    if (act === "q") {
      state.question = t.getAttribute("data-q");
      state.custom = "";
      render();
      return;
    }
    if (act === "to-cast") {
      state.step = 2;
      render();
      return;
    }
    if (act === "step") {
      state.step = Number(t.getAttribute("data-n"));
      render();
      return;
    }
    if (act === "method") {
      setMethod(t.getAttribute("data-id"));
      render();
      return;
    }
    if (act === "toss") {
      tossOne();
      render();
      return;
    }
    if (act === "mh-time") {
      fillMeihua("time");
      render();
      return;
    }
    if (act === "mh-rand") {
      fillMeihua("rand");
      render();
      return;
    }
    if (act === "mh-go") {
      submitMeihua();
      render();
      return;
    }
    if (act === "direct") {
      const i = Number(t.getAttribute("data-i"));
      state.direct[i] = Number(t.getAttribute("data-v"));
      render();
      return;
    }
    if (act === "direct-go") {
      submitDirect();
      render();
      return;
    }
    if (act === "to-result") {
      state.step = 3;
      state._savedFor = null;
      render();
      return;
    }
    if (act === "again") {
      resetDivine();
      go("divine");
      return;
    }
    if (act === "delete") {
      if (confirm("删除这条卦象？删除后无法恢复。")) {
        Y.deleteHistoryRecord(t.getAttribute("data-id"));
        go("history");
      }
      return;
    }
    if (act === "learn") {
      const i = Number(t.getAttribute("data-i"));
      state.learnOpen = state.learnOpen === i ? null : i;
      render();
    }
  });

  window.addEventListener("hashchange", () => {
    readHash();
    render();
  });

  readHash();
  render();
})();
