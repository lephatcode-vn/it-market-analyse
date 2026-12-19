"use strict";
// số phiên bản ?v=... ghi trong HTML, sửa giao diện hay hình thì tăng lên để trình duyệt tải bản mới
const BAN = new URL(document.currentScript.src).search;
const $ = id => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";

// cùng bảng màu với src/plots.py
const XANH = "#257de0", CAM = "#f47230", NGOC = "#00b894", XANH_NHAT = "#9dc8f7", XAM = "#c4c4c4", CHU = "#191919", PHU = "#666666";
const DON_VI = "Lương (triệu VND / tháng)";

const so = (x, le = 0) => Number(x).toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le });
const soP = p => p < 1e-3 ? p.toExponential(1).replace(".", ",") : so(p, 3);
const { ma, cot: C, kq, mo_hinh: MH } = DL;

const tin = C.salary_mid.map((luong, i) => ({
  luong, nam: C.exp_years[i], vao: C.vao[i] === 1,
  site: ma.site[C.site[i]], cap: ma.seniority_category[C.seniority_category[i]],
  nghe: ma.title_category[C.title_category[i]], noi: ma.location_category[C.location_category[i]],
  salary_mid: luong, exp_years: C.exp_years[i], n_tech: C.n_tech[i], n_keywords: C.n_keywords[i], tech_confidence: C.tech_confidence[i],
}));
const m537 = tin.filter(t => t.vao);
const CAP_BAC = ["Intern", "Fresher / Entry-level", "Junior", "Mid-level", "Senior", "Lead / Principal", "Manager", "Director / Executive"];
const NOI = ["Ha Noi", "Ho Chi Minh", "Da Nang", "Other"];

const tong = a => a.reduce((s, v) => s + v, 0);
const tb = a => tong(a) / a.length;
const xep = a => [...a].sort((x, y) => x - y);
// nội suy tuyến tính, giống mặc định của numpy và pandas
function phanVi(sx, q) {
  const p = (sx.length - 1) * q, d = Math.floor(p);
  return sx[d] + (sx[Math.min(d + 1, sx.length - 1)] - sx[d]) * (p - d);
}
function moTa(a) {
  const n = a.length, m = tb(a), sx = xep(a);
  const m2 = tong(a.map(v => (v - m) ** 2)), m3 = tong(a.map(v => (v - m) ** 3)), sd = Math.sqrt(m2 / (n - 1));
  // skew có hiệu chỉnh như pandas
  const skew = (m3 / n) / (m2 / n) ** 1.5 * Math.sqrt(n * (n - 1)) / (n - 2);
  return { n, mean: m, median: phanVi(sx, .5), std: sd, skew, min: sx[0], max: sx[n - 1], q1: phanVi(sx, .25), q3: phanVi(sx, .75) };
}
function hop(a, k = 1.5) {
  const sx = xep(a), q1 = phanVi(sx, .25), q3 = phanVi(sx, .75), tren = q3 + k * (q3 - q1);
  return { q1, q3, tren, ngoai: sx.filter(v => v > tren).length };
}
function pearson(x, y) {
  const mx = tb(x), my = tb(y);
  let sxy = 0, sxx = 0, syy = 0;
  x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) ** 2; syy += (y[i] - my) ** 2; });
  return sxy / Math.sqrt(sxx * syy);
}

function el(tag, a = {}, cha) {
  const e = document.createElementNS(NS, tag);
  for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]);
  cha?.append(e);
  return e;
}
function chu(cha, x, y, s, a = {}) {
  const e = el("text", { x, y, ...a }, cha);
  String(s).split("\n").forEach((d, i) => { const t = el("tspan", { x, dy: i ? "1.2em" : null }, e); t.textContent = d; });
  return e;
}
const goi = (e, tip) => { e._tip = tip; return e; };

// Ảnh matplotlib kèm một lớp SVG cùng kích thước điểm ảnh. Vị trí khung trục lấy từ hinh/khung.js.
function hinh(id, ten) {
  const hop = $(id);
  const img = document.createElement("img");
  img.alt = hop.dataset.alt ?? "";
  img.decoding = "async";
  const svg = el("svg", { class: "lop" });
  hop.replaceChildren(img, svg);
  const h = { img, svg, ten: null };
  const dat = t => {
    const kh = HINH.khung[t];
    h.ten = t;
    h.kh = kh;
    svg.setAttribute("viewBox", `0 0 ${kh.w} ${kh.h}`);
    img.width = kh.w;
    img.height = kh.h;
    // hình giãn theo ô, tối đa 85% cỡ thật để nét và chữ trong hình không quá to
    hop.style.maxWidth = `${Math.round(kh.w * .85)}px`;
  };
  h.doi = async t => {
    if (t === h.ten) return;
    const moi = new Image();
    moi.src = `hinh/${t}.webp${BAN}`;
    try { await moi.decode(); } catch { /* vẫn đổi để không kẹt */ }
    img.src = moi.src;
    dat(t);
  };
  dat(ten);
  img.src = `hinh/${ten}.webp${BAN}`;
  // đổi tọa độ dữ liệu sang điểm ảnh và ngược lại
  h.truc = (i = 0) => {
    const { o, x: [x0, x1], y: [y0, y1], log } = h.kh.truc[i], W = h.kh.w, H = h.kh.h;
    const fx = log ? Math.log10 : v => v;
    const px = v => (o[0] + (fx(v) - fx(x0)) / (fx(x1) - fx(x0)) * (o[2] - o[0])) * W;
    const py = v => (o[3] - (v - y0) / (y1 - y0) * (o[3] - o[1])) * H;
    px.nguoc = p => { const t = fx(x0) + (p / W - o[0]) / (o[2] - o[0]) * (fx(x1) - fx(x0)); return log ? 10 ** t : t; };
    py.nguoc = p => y0 + (o[3] - p / H) / (o[3] - o[1]) * (y1 - y0);
    return { x: px, y: py, trai: o[0] * W, phai: o[2] * W, tren: o[1] * H, duoi: o[3] * H };
  };
  h.diem = e => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [p.x, p.y];
  };
  h.xoa = () => svg.replaceChildren();
  return h;
}
const vung = (h, x, y, w, ht, tip, bam) => {
  // trục tung không đảo thì y(i + .4) nằm trên y(i - .4), chiều cao ra âm
  if (w < 0) { x += w; w = -w; }
  if (ht < 0) { y += ht; ht = -ht; }
  const r = el("rect", { x, y, width: Math.max(w, 1), height: Math.max(ht, 1), class: bam ? "vung bam" : "vung" }, h.svg);
  goi(r, tip);
  if (bam) r.addEventListener("click", bam);
  return r;
};

function nhomNut(id, ds, dang, bam) {
  const hop = $(id);
  const ve = () => hop.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(dang() === b.dataset.k)));
  hop.replaceChildren(...ds.map(([k, nhan, mau]) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.k = k;
    if (mau) { const c = document.createElement("span"); c.className = "cham"; c.style.background = mau; b.append(c); }
    b.append(nhan);
    b.onclick = () => { bam(k); ve(); };
    return b;
  }));
  ve();
  return ve;
}

// <span data-so="ch4.so_bo" data-le="2"> lấy số từ kết quả notebook, không gõ tay
function dienSo() {
  for (const e of document.querySelectorAll("[data-so]")) {
    let v = kq;
    for (const k of e.dataset.so.split(".")) v = v?.[k];
    if (v == null) { console.warn("thiếu số", e.dataset.so); continue; }
    if ("pt" in e.dataset) v *= 100;
    if ("am" in e.dataset) v = Math.abs(v);
    e.textContent = so(v, +(e.dataset.le ?? 0));
  }
}

const the = document.createElement("div");
the.className = "the_noi";
the.hidden = true;
the.setAttribute("role", "status");
document.body.append(the);
addEventListener("pointermove", e => {
  let n = e.target;
  while (n && !n._tip) n = n.parentNode;
  const noi = n && (typeof n._tip === "function" ? n._tip(e) : n._tip);
  if (!noi) { the.hidden = true; return; }
  the.textContent = noi;
  the.hidden = false;
  const w = the.offsetWidth, h = the.offsetHeight;
  the.style.left = `${Math.min(e.clientX + 14, innerWidth - w - 8)}px`;
  the.style.top = `${e.clientY - h - 12 < 8 ? e.clientY + 20 : e.clientY - h - 12}px`;
});
addEventListener("scroll", () => { the.hidden = true; }, { passive: true });

function chay(tu, toi, dai, buoc) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return buoc(toi);
  const bd = performance.now();
  const f = t => {
    const p = Math.min((t - bd) / dai, 1), e = 1 - (1 - p) ** 3;
    buoc(tu.map((v, i) => v + (toi[i] - v) * e));
    if (p < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

function goiYLuong(nam, cb, ng, nd) {
  const h = MH.he_so_nhom;
  return MH.he_so_chan + MH.he_so_kinh_nghiem * nam + h.seniority_category[cb] + h.title_category[ng] + h.location_category[nd];
}
