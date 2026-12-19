"use strict";

/* trục và khung theo kiểu setup_style() của src/plots.py */
function khung(id, { h = 300, l = 56, r = 20, t = 12, b = 44, rong = 620 } = {}) {
  const hop = $(id);
  hop.replaceChildren();
  const svg = el("svg", { viewBox: `0 0 ${rong} ${h}`, role: "img" }, hop);
  const g = el("g", { transform: `translate(${l},${t})` }, svg);
  return { svg, g, l, t, w: rong - l - r, h: h - t - b };
}
function thang(d0, d1, r0, r1) {
  return v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
}
function moc(a, b, n = 5) {
  const tho = (b - a) / n, mu = 10 ** Math.floor(Math.log10(tho));
  const buoc = [1, 2, 2.5, 5, 10].map(k => k * mu).find(k => k >= tho);
  const ra = [];
  for (let v = Math.ceil(a / buoc - 1e-9) * buoc; v <= b + 1e-9; v += buoc) ra.push(+v.toFixed(10));
  return ra;
}
function trucY(k, y, ds, nhan) {
  for (const v of ds) {
    el("line", { x1: 0, x2: k.w, y1: y(v), y2: y(v), class: "luoi" }, k.g);
    chu(k.g, -8, y(v) + 4, so(v), { class: "moc", "text-anchor": "end" });
  }
  el("line", { x1: 0, x2: 0, y1: 0, y2: k.h, class: "day" }, k.g);
  if (nhan) chu(k.g, 0, 0, nhan, { class: "nhan", "text-anchor": "middle", transform: `translate(${14 - k.l},${k.h / 2}) rotate(-90)` });
}
function trucX(k, x, ds, nhan, fmt = v => so(v), luoi = false) {
  for (const v of ds) {
    if (luoi) el("line", { x1: x(v), x2: x(v), y1: 0, y2: k.h, class: "luoi" }, k.g);
    chu(k.g, x(v), k.h + 17, fmt(v), { class: "moc", "text-anchor": "middle" });
  }
  el("line", { x1: 0, x2: k.w, y1: k.h, y2: k.h, class: "day" }, k.g);
  if (nhan) chu(k.g, k.w / 2, k.h + 38, nhan, { class: "nhan", "text-anchor": "middle" });
}

/* trạng thái lọc */

let tapDb = "537";
const loc = { cap: "", nghe: "", noi: "", nam: "" };
const goc = () => tapDb === "537" ? m537 : tin.filter(t => t.nam != null);
const khop = (t, bo) => Object.entries(loc).every(([k, v]) => k === bo || v === "" || String(t[k]) === v);
const loc1 = bo => goc().filter(t => khop(t, bo));
const trungVi = a => a.length ? phanVi(xep(a), .5) : NaN;

function datLoc(k, v) {
  loc[k] = loc[k] === v ? "" : v;
  $(`l_${k}`).value = loc[k];
  ve();
}

function the_(id, s) { $(id).textContent = s; }
function veKpi(a, tat) {
  const l = a.map(t => t.luong), lt = tat.map(t => t.luong), sx = xep(l);
  the_("k_n", so(a.length));
  the_("k_n_phu", `trên ${so(tat.length)} tin của tập đang xem`);
  if (!a.length) {
    for (const id of ["k_med", "k_dai", "k_tb"]) the_(id, "–");
    the_("k_med_phu", "Không có tin nào khớp. Bỏ bớt một bộ lọc.");
    the_("k_tb_phu", "");
    return;
  }
  const med = phanVi(sx, .5), medT = trungVi(lt), m = tb(l), mT = tb(lt);
  const lech = (v, w) => v === w ? "bằng toàn bộ" : `${v > w ? "cao" : "thấp"} hơn toàn bộ ${so(Math.abs(v - w), 1)} triệu`;
  the_("k_med", `${so(med, 1)} triệu`);
  the_("k_med_phu", lech(+med.toFixed(1), +medT.toFixed(1)));
  the_("k_dai", `${so(phanVi(sx, .1), 1)} đến ${so(phanVi(sx, .9), 1)}`);
  the_("k_tb", `${so(m, 1)} triệu`);
  the_("k_tb_phu", lech(+m.toFixed(1), +mT.toFixed(1)));
}

function veHist(a, tat) {
  const tran = tapDb === "537" ? 54 : 80, buoc = 2, so_bin = tran / buoc;
  const dem = ds => {
    const d = Array(so_bin).fill(0);
    for (const t of ds) d[Math.min(Math.floor(t.luong / buoc), so_bin - 1)]++;
    return d;
  };
  const dT = dem(tat), dL = dem(a);
  const k = khung("d_hist", { h: 250, rong: 1180, l: 56 }), x = thang(0, tran, 0, k.w), y = thang(0, Math.max(...dT) * 1.08, k.h, 0);
  trucY(k, y, moc(0, Math.max(...dT)), "Số tin");
  trucX(k, x, moc(0, tran, 8), DON_VI, v => v === tran && tapDb === "608" ? `${v}+` : so(v));
  dT.forEach((n, i) => {
    const x0 = x(i * buoc) + 1, w = x((i + 1) * buoc) - x(i * buoc) - 2;
    el("rect", { x: x0, y: y(n), width: w, height: k.h - y(n), fill: "#e3e6ea" }, k.g);
    el("rect", { x: x0, y: y(dL[i]), width: w, height: k.h - y(dL[i]), fill: XANH }, k.g);
    const nhan = i === so_bin - 1 && tapDb === "608" ? `từ ${i * buoc} triệu trở lên` : `${i * buoc} đến ${(i + 1) * buoc} triệu`;
    goi(el("rect", { x: x0 - 1, y: 0, width: w + 2, height: k.h, class: "vung" }, k.g), `${nhan}\n${dL[i]} tin khớp, ${n} tin toàn bộ`);
  });
  const med = trungVi(a.map(t => t.luong));
  if (!isNaN(med)) {
    el("line", { x1: x(med), x2: x(med), y1: 0, y2: k.h, stroke: CHU, "stroke-width": 1.5, "stroke-dasharray": "6 4" }, k.g);
    chu(k.g, x(med) + 6, 12, `trung vị ${so(med, 1)}`, { class: "so" });
  }
}

function veNam(a) {
  const k = khung("d_nam", { h: 300 }), x = thang(-.5, 5.5, 0, k.w), y = thang(0, 56, k.h, 0);
  trucY(k, y, moc(0, 50), DON_VI);
  trucX(k, x, [0, 1, 2, 3, 4, 5], "Số năm kinh nghiệm");
  const B0 = kq.ch6.b0, B1 = kq.ch6.b1;
  el("line", { x1: x(0), x2: x(5), y1: y(B0), y2: y(B0 + 5 * B1), stroke: PHU, "stroke-width": 1.5, "stroke-dasharray": "6 4" }, k.g);
  const bang = [];
  for (let n = 0; n <= 5; n++) {
    const l = a.filter(t => t.nam === n).map(t => t.luong);
    bang.push([n, l]);
    if (!l.length) continue;
    const d = moTa(l), mo = l.length < 5;
    el("line", { x1: x(n), x2: x(n), y1: y(d.q1), y2: y(d.q3), stroke: mo ? XANH_NHAT : XANH, "stroke-width": 3, "stroke-linecap": "round" }, k.g);
    el("circle", { cx: x(n), cy: y(d.median), r: 6, fill: mo ? "#fff" : XANH, stroke: XANH, "stroke-width": 2 }, k.g);
    chu(k.g, x(n) + 10, y(d.median) + 4, `${so(d.median, 1)}`, { class: "so" });
    chu(k.g, x(n), k.h - 6, `n = ${l.length}`, { class: "moc nho", "text-anchor": "middle" });
    goi(el("rect", { x: x(n - .45), y: 0, width: x(1) - x(0.1), height: k.h, class: "vung" }, k.g),
      `${n} năm: ${l.length} tin${mo ? " (ít, chỉ tham khảo)" : ""}\nTrung vị ${so(d.median, 1)}, trung bình ${so(d.mean, 1)}\nQ1 đến Q3: ${so(d.q1, 1)} đến ${so(d.q3, 1)}\nCông thức: ${so(B0 + B1 * n, 1)}`);
  }
  veBang(bang);
}

function veBang(bang) {
  const b = $("bang_db");
  b.querySelectorAll("thead, tbody").forEach(r => r.remove());
  const dau = b.createTHead().insertRow();
  for (const s of ["Số năm", "Số tin", "Trung vị", "Q1", "Q3", "Công thức"]) dau.append(Object.assign(document.createElement("th"), { textContent: s, scope: "col" }));
  const than = b.createTBody();
  for (const [n, l] of bang) {
    const r = than.insertRow(), d = l.length ? moTa(l) : null;
    r.append(Object.assign(document.createElement("th"), { textContent: `${n} năm`, scope: "row" }));
    for (const v of [so(l.length), d ? so(d.median, 1) : "–", d ? so(d.q1, 1) : "–", d ? so(d.q3, 1) : "–", so(kq.ch6.b0 + kq.ch6.b1 * n, 1)]) r.insertCell().textContent = v;
  }
}

// biểu đồ cột ngang cho một chiều lọc; tính trên các tin khớp mọi bộ lọc trừ chính chiều này
function veCot(id, khoa, ds, { xepTheo = false, rongNhan = 150 } = {}) {
  const a = loc1(khoa);
  let dong = ds.map(g => { const l = a.filter(t => t[khoa] === g).map(t => t.luong); return { g, n: l.length, med: trungVi(l), d: l.length ? moTa(l) : null }; });
  if (xepTheo) dong = dong.sort((p, q) => (isNaN(q.med) ? -1 : q.med) - (isNaN(p.med) ? -1 : p.med));
  const hb = 26, k = khung(id, { h: dong.length * hb + 44, l: rongNhan, r: 60, t: 6, b: 38 });
  const x = thang(0, 50, 0, k.w);
  trucX(k, x, moc(0, 50), "Trung vị lương (triệu / tháng)", so, true);
  dong.forEach(({ g, n, med, d }, i) => {
    const y0 = i * hb, chon = loc[khoa] === g, mo = loc[khoa] && !chon;
    const hang = el("g", { class: "hang", tabindex: 0, role: "button", "aria-pressed": String(chon), "aria-label": `${g}, ${n} tin` }, k.g);
    el("rect", { x: -rongNhan, y: y0, width: k.w + rongNhan + 60, height: hb, class: "nen_hang" }, hang);
    if (n) el("rect", { x: 0, y: y0 + 5, width: Math.max(x(Math.min(med, 50)), 2), height: hb - 10, rx: 2, fill: chon ? XANH : mo ? XANH_NHAT : n < 5 ? XAM : XANH }, hang);
    chu(hang, -8, y0 + hb / 2 + 4, g, { class: chon ? "moc dam" : "moc", "text-anchor": "end" });
    chu(hang, n ? x(Math.min(med, 50)) + 6 : 4, y0 + hb / 2 + 4, n ? `${so(med, 1)}  (${n})` : "0 tin", { class: "so nho" });
    goi(hang, n ? `${g}: ${n} tin${n < 5 ? " (ít, chỉ tham khảo)" : ""}\nTrung vị ${so(med, 1)}, trung bình ${so(d.mean, 1)}\nQ1 đến Q3: ${so(d.q1, 1)} đến ${so(d.q3, 1)}\n${chon ? "Bấm để bỏ lọc" : "Bấm để lọc"}` : `${g}: không có tin khớp`);
    const bam = () => datLoc(khoa, g);
    hang.addEventListener("click", bam);
    hang.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bam(); } });
  });
}

function veMoHinh() {
  const ds = Object.entries(kq.ch7.so_sanh), hb = 26, k = khung("d_mh", { h: ds.length * hb + 44, l: 190, r: 120, t: 6, b: 38 });
  const x = thang(0, .7, 0, k.w);
  trucX(k, x, [0, .1, .2, .3, .4, .5, .6, .7], "R² trung bình 5 phần", v => so(v, 1), true);
  ds.forEach(([ten, d], i) => {
    const y0 = i * hb, chot = ten === "Đơn biến" || ten === "Ridge 23 cột";
    el("rect", { x: 0, y: y0 + 5, width: x(d.R2), height: hb - 10, rx: 2, fill: chot ? XANH : XAM }, k.g);
    chu(k.g, -8, y0 + hb / 2 + 4, ten, { class: "moc", "text-anchor": "end" });
    chu(k.g, x(d.R2) + 6, y0 + hb / 2 + 4, `${so(d.R2, 3)}, MAE ${so(d.MAE, 1)}`, { class: "so nho" });
    goi(el("rect", { x: -190, y: y0, width: k.w + 310, height: hb, class: "vung" }, k.g), `${ten}\nR² = ${so(d.R2, 3)} ± ${so(d.std, 3)}\nSai trung bình ${so(d.MAE, 2)} triệu mỗi tin`);
  });
}

function veGoiY() {
  const du = loc.cap && loc.nghe && loc.noi && loc.nam !== "";
  const o = $("g_so");
  if (!du) {
    const thieu = [["cap", "cấp bậc"], ["nghe", "nhóm nghề"], ["noi", "địa điểm"], ["nam", "số năm"]].filter(([k]) => loc[k] === "").map(([, s]) => s);
    o.textContent = "";
    the_("g_ghi", `Còn thiếu: ${thieu.join(", ")}.`);
    $("g_mau").hidden = false;
    return;
  }
  $("g_mau").hidden = true;
  const v = goiYLuong(+loc.nam, loc.cap, loc.nghe, loc.noi), b = document.createElement("b");
  b.textContent = so(v, 1);
  o.replaceChildren(b, " triệu / tháng");
  const n = m537.filter(t => khop(t, null)).length;
  the_("g_ghi", `${n ? `Có ${n} tin trong dữ liệu khớp đúng hồ sơ này.` : "Chưa có tin nào khớp đúng hồ sơ này, con số chỉ là ngoại suy từ mô hình."} Sai số trung bình của mô hình khoảng ${so(MH.mae, 1)} triệu.`);
}

function ve() {
  const a = loc1(null), tat = goc();
  veKpi(a, tat);
  veHist(a, tat);
  veNam(a);
  veCot("d_cap", "cap", CAP_BAC);
  veCot("d_nghe", "nghe", [...new Set(goc().map(t => t.nghe))].sort(), { xepTheo: true, rongNhan: 170 });
  veCot("d_noi", "noi", NOI);
  veGoiY();
  $("xoa_loc").disabled = Object.values(loc).every(v => v === "");
}

const chonDs = (id, ds, ten) => {
  $(id).replaceChildren(new Option(`Tất cả ${ten}`, ""), ...ds.map(([v, s]) => new Option(s, v)));
};
chonDs("l_cap", CAP_BAC.map(c => [c, c]), "cấp bậc");
chonDs("l_nghe", Object.keys(MH.he_so_nhom.title_category).sort().map(c => [c, c]), "nhóm nghề");
chonDs("l_noi", NOI.map(c => [c, c]), "địa điểm");
chonDs("l_nam", [0, 1, 2, 3, 4, 5].map(n => [String(n), `${n} năm`]), "số năm");
for (const k of Object.keys(loc)) $(`l_${k}`).onchange = e => { loc[k] = e.target.value; ve(); };
$("xoa_loc").onclick = () => { for (const k in loc) { loc[k] = ""; $(`l_${k}`).value = ""; } ve(); };
nhomNut("chon_tap_db", [["537", `${kq.ch4.so_tin} tin dùng cho mô hình`], ["608", "Gồm cả tin ngoại lệ"]], () => tapDb, v => {
  tapDb = v;
  ve();
});
$("g_mau").onclick = () => {
  Object.assign(loc, { cap: "Junior", nghe: "Backend", noi: "Ha Noi", nam: "1" });
  for (const k in loc) $(`l_${k}`).value = loc[k];
  ve();
};
veMoHinh();
ve();
