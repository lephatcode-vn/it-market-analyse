"use strict";
const DU = HINH.du_lieu;
const L608 = tin.map(t => t.luong), L537 = m537.map(t => t.luong);

// vùng rê chuột cho từng hàng của biểu đồ cột ngang
function phuHang(h, ds, tip, ai = 0) {
  const t = h.truc(ai);
  ds.forEach((k, i) => vung(h, t.trai, t.y(i - .4), t.phai - t.trai, t.y(i + .4) - t.y(i - .4), tip(k, i)));
}
function phuCot(h, ds, tip, ai = 0) {
  const t = h.truc(ai);
  ds.forEach((k, i) => vung(h, t.x(i - .4), t.tren, t.x(i + .4) - t.x(i - .4), t.duoi - t.tren, tip(k, i)));
}
// tooltip cho điểm gần chuột nhất trên biểu đồ tán xạ
function phuDiem(h, diem, tip) {
  const t = h.truc();
  const vong = el("circle", { r: 9, class: "vong", visibility: "hidden" });
  const nen = vung(h, t.trai, t.tren, t.phai - t.trai, t.duoi - t.tren, e => {
    const [px, py] = h.diem(e);
    let gan = -1, kc = 900;
    diem.forEach(([x, y], i) => {
      const d = (t.x(x) - px) ** 2 + (t.y(y) - py) ** 2;
      if (d < kc) { kc = d; gan = i; }
    });
    if (gan < 0) { vong.setAttribute("visibility", "hidden"); return ""; }
    vong.setAttribute("cx", t.x(diem[gan][0]));
    vong.setAttribute("cy", t.y(diem[gan][1]));
    vong.setAttribute("visibility", "visible");
    return tip(gan);
  });
  nen.addEventListener("pointerleave", () => vong.setAttribute("visibility", "hidden"));
  h.svg.append(vong);
}
function phuHist(h, a, soBin) {
  const t = h.truc(), lo = Math.min(...a), hi = Math.max(...a), rong = (hi - lo) / soBin, dem = Array(soBin).fill(0);
  for (const v of a) dem[Math.min(Math.floor((v - lo) / rong), soBin - 1)]++;
  dem.forEach((n, i) => {
    const x0 = lo + i * rong;
    vung(h, t.x(x0), t.tren, t.x(x0 + rong) - t.x(x0), t.duoi - t.tren, `${so(x0, 1)} đến ${so(x0 + rong, 1)} triệu\n${so(n)} tin`);
  });
}
const thongKe = (ten, a) => { const d = moTa(a); return `${ten}: ${a.length} tin\nTrung vị ${so(d.median, 1)}, trung bình ${so(d.mean, 1)}\nQ1 đến Q3: ${so(d.q1, 1)} đến ${so(d.q3, 1)} triệu`; };
const nhom = (khoa, g) => m537.filter(m => m[khoa] === g).map(m => m.luong);

/* chương 1 */

const SITE = Object.keys(DL.nguon);
$("so_trang").textContent = SITE.length;
phuHang(hinh("h02", "02"), SITE, s => `${s}: ${so(DL.nguon[s])} tin (${so(DL.nguon[s] / DL.kq.ch1.so_tin * 100, 1)}%)`);

/* chương 2 */

const TT = DL.kq.ch2.trang_thai;
const BUOC = ["", "Trống", "Thỏa thuận", "Đăng nhập để xem", "USD", "Một cận", "Lỗi nhập", "Có khoảng lương"];
const LY_DO_TT = {
  "Trống": "Trang không có trường lương.", "Thỏa thuận": "Chỉ ghi chữ, không có con số.",
  "Đăng nhập để xem": "Trang bắt đăng nhập mới hiện lương.", "USD": "Lương USD, không quy đổi.",
  "Một cận": "Chỉ có một cận như \"Tới 30 triệu\".", "Lỗi nhập": "Số quá nhỏ hoặc không thành khoảng.",
  "Có khoảng lương": "Đọc được min và max, tính được salary_mid.",
};
const h04 = hinh("h04", "04_0");
phuCot(h04, BUOC, k => k ? `${k}: ${so(TT[k])} tin\n${LY_DO_TT[k]}` : `Tất cả: ${so(DL.kq.ch1.so_tin)} tin`);

// cùng quy tắc với parse_salary và trang_thai_luong trong src/clean.py
function docLuong(s) {
  const t = s.trim(), thuong = t.toLowerCase();
  if (!t) return ["Trống"];
  if (/\$|usd/i.test(t)) return ["USD"];
  if (/sign in|login|đăng nhập/.test(thuong)) return ["Đăng nhập để xem"];
  let ds = (t.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
  if (!ds.length) return ["Thỏa thuận"];
  if (thuong.includes("/năm")) ds = ds.map(x => x / 12);
  if (/^(tới|từ|trên)/.test(thuong)) return ["Một cận"];
  if (Math.max(...ds) < .5) return ["Lỗi nhập"];
  if (ds.length !== 2) return ["Lỗi nhập"];
  return ["Có khoảng lương", ds[0], ds[1], (ds[0] + ds[1]) / 2];
}
// cùng quy tắc với parse_exp và add_exp
function docKn(s, thang) {
  if (s === "Dưới 1 năm" || s === "Không yêu cầu") return 0;
  const m = s?.match(/^(?:Trên )?(\d+) năm$/);
  if (m) return +m[1];
  return thang == null ? null : thang / 12;
}
const sl = x => x.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const raLuong = s => { const [k, a, b, g] = docLuong(s); return k === "Có khoảng lương" ? `${sl(a)} / ${sl(b)} / ${sl(g)}` : `bỏ (${k.toLowerCase()})`; };
function bangTruocSau(id, dau, dong) {
  const b = $(id), h = b.createTHead().insertRow();
  for (const s of dau) h.append(Object.assign(document.createElement("th"), { textContent: s, scope: "col" }));
  const than = b.createTBody();
  for (const [a, c] of dong) {
    const r = than.insertRow();
    r.insertCell().textContent = a;
    const o = r.insertCell();
    o.textContent = c;
    if (c.startsWith("bỏ")) o.className = "bo";
  }
}
bangTruocSau("bang_luong", ["Chuỗi gốc", "min / max / mid (triệu)"],
  ["15 - 25 triệu", "200tr-500tr ₫/năm", "Tới 30 triệu", "Thỏa thuận"].map(s => [s, raLuong(s)]));
bangTruocSau("bang_kn", ["Chữ hoặc số tháng", "exp_years"],
  [["Không yêu cầu"], ["Dưới 1 năm"], ["Trên 5 năm"], [null, 36]].map(([s, th]) => [s ?? `${th} tháng`, sl(docKn(s, th))]));
function docO() {
  const s = $("o_luong").value;
  $("kq_luong").textContent = s.trim() ? `${raLuong(s)}, xem cột xanh ở hình trên` : "";
  h04.doi(`04_${s.trim() ? BUOC.indexOf(docLuong(s)[0]) : 0}`);
}
$("o_luong").oninput = docO;
hinh("h05c", "05c");
phuHang(hinh("h05", "05"), Object.keys(DL.kq.ch2.bin_luong), k => `${k}: ${DL.kq.ch2.bin_luong[k]} tin`);

/* chương 3 */

phuDiem(hinh("h09", "09"), m537.map((m, i) => [m.nam + DU.jx[i], m.luong]), i => {
  const m = m537[i];
  return `${so(m.luong, 1)} triệu, ${m.nam} năm\n${m.cap}\n${m.nghe}, ${m.noi}`;
});
const BIEN = ["salary_mid", "exp_years", "n_tech", "n_keywords", "tech_confidence"];
const R = BIEN.map(a => BIEN.map(b => pearson(m537.map(t => t[a]), m537.map(t => t[b]))));
const h13 = hinh("h13", "13"), t13 = h13.truc();
BIEN.forEach((a, i) => BIEN.forEach((b, j) => vung(h13, t13.x(j), t13.y(i), t13.x(j + 1) - t13.x(j), t13.y(i + 1) - t13.y(i), `${a} và ${b}\nr = ${so(R[i][j], 3)}`)));
phuCot(hinh("h10", "10"), CAP_BAC, g => thongKe(g, nhom("cap", g)));
phuCot(hinh("h11", "11"), DU.thu_tu.noi, g => thongKe(g, nhom("noi", g)));
phuHang(hinh("h12", "12"), DU.thu_tu.nghe, g => thongKe(g, nhom("nghe", g)));
{
  const tb0 = DL.kq.ch4.tb_kinh_nghiem, med = g => moTa(g).median;
  const noi = DU.thu_tu.noi.map(g => [g, med(nhom("noi", g))]).sort((a, b) => b[1] - a[1]);
  const nghe = DU.thu_tu.nghe.map(g => [g, moTa(nhom("nghe", g)).mean]).sort((a, b) => b[1] - a[1]);
  const y = [
    ["Mỗi năm đều tăng", `${so(tb0[0], 1)} triệu ở 0 năm, ${so(tb0[5], 1)} triệu ở 5 năm`],
    ["Cấp bậc tách lương rõ", `trung vị Intern ${so(med(nhom("cap", "Intern")), 1)}, Senior ${so(med(nhom("cap", "Senior")), 1)} triệu`],
    ["Hà Nội cao nhất", `trung vị ${so(noi[0][1], 1)} triệu, TP.HCM ${so(med(nhom("noi", "Ho Chi Minh")), 1)} triệu`],
    ["DevOps dẫn đầu nhóm nghề", `trung bình ${so(nghe[0][1], 1)} triệu`],
  ];
  console.assert(noi[0][0] === "Ha Noi" && nghe[0][0].startsWith("DevOps"), "câu nhận xét không còn khớp dữ liệu");
  $("nhan_xet").replaceChildren(...y.flatMap(([a, b]) => [Object.assign(document.createElement("dt"), { textContent: a }), Object.assign(document.createElement("dd"), { textContent: b })]));
}

/* chương 4 */

phuHist(hinh("h06t", "06t"), L608, 60);
phuHist(hinh("h06s", "06s"), L537, 20);
const h07 = hinh("h07", "07"), q = hop(L608);
for (const i of [0, 1]) {
  const t = h07.truc(i);
  vung(h07, t.x(q.q1), t.y(-.25), t.x(q.q3) - t.x(q.q1), t.y(.25) - t.y(-.25), `Q1 = ${so(q.q1, 1)}, Q3 = ${so(q.q3, 1)}\nIQR = ${so(q.q3 - q.q1, 1)}\nNgưỡng = ${so(q.tren, 2)}, có ${q.ngoai} tin vượt`);
}
hinh("h07b", "07b");
{
  const c4 = DL.kq.ch4, c2 = DL.kq.ch2, tong = DL.kq.ch1.so_tin;
  const tip = [
    `${so(tong)} tin ban đầu`, `${so(tong - c2.co_salary_mid)} tin không có khoảng lương dùng được`,
    `${c2.co_salary_mid} tin có salary_mid`, `${c4.so_bo} tin trên ngưỡng IQR`,
    `${c4.thieu_exp} tin không đọc được kinh nghiệm`, `${c4.so_tin} tin vào mô hình`,
  ];
  phuCot(hinh("h14", "14"), tip, s => s);
}

/* chương 5 */

const PR = DL.kq.ch5.pearson;
phuHang(hinh("h15b", "15b"), DU.pearson, c => `${c}\nr = ${so(PR[c].r, 3)}, p = ${soP(PR[c].p)}\n${Math.abs(PR[c].r) >= .5 && PR[c].p < .05 ? "Giữ" : "Bỏ: |r| dưới 0,5"}`);
const AN = DL.kq.ch5.anova, GIU = ["seniority_category", "location_category", "title_category"];
phuHang(hinh("h16", "16"), DU.anova, c => `${c}\nF = ${so(AN[c].F, 2)}, p = ${soP(AN[c].p)}\n${GIU.includes(c) ? "Giữ" : "Bỏ"}`);

/* chương 6 */

phuDiem(hinh("h17", "17"), m537.map((m, i) => [m.nam + DU.jx[i], m.luong]), i => {
  const m = m537[i], doan = DL.kq.ch6.b0 + DL.kq.ch6.b1 * m.nam;
  return `${so(m.luong, 1)} triệu, ${m.nam} năm\nCông thức đoán ${so(doan, 1)}, lệch ${so(m.luong - doan, 1)}`;
});
const tenHeSo = c => c === "exp_years" ? "Thêm 1 năm kinh nghiệm" : c.split("=")[1];
phuHang(hinh("h19", "19"), DU.he_so, c => {
  const goc = c.startsWith("seniority") ? "Junior" : c.startsWith("title") ? "Infrastructure / IT Support" : c.startsWith("location") ? "Ha Noi" : null;
  return `${tenHeSo(c)}${goc ? ` so với ${goc}` : ""}: ${so(DL.kq.ch6.he_so[c], 2)} triệu`;
});
hinh("h21", "21");
{
  const h = hinh("h26", "26"), d = DL.kq.ch6.diem;
  for (const ai of [0, 1]) phuHang(h, DU.mo_hinh_6, m => `${m}\nR² = ${so(d[m].R2, 3)}\nMSE = ${so(d[m].MSE, 1)}`, ai);
}

/* chương 7 */

{
  const d = DL.kq.ch7.diem_thi;
  phuHang(hinh("h27", "27"), DU.mo_hinh_thi, m => `${m}\nR² tập học ${so(d[m]["R2 train"], 3)}\nR² tập thi ${so(d[m]["R2 test"], 3)}`);
  const h = hinh("h29", "29"), tc = DU.thi_cuoi;
  for (const ai of [0, 1]) phuHang(h, Object.keys(tc), m => `${m}\nR² = ${so(tc[m].R2, 3)}\nMSE = ${so(tc[m].MSE, 1)}`, ai);
  const h22 = hinh("h22", "22"), t = h22.truc();
  for (const [a, r] of Object.entries(DL.kq.ch7.diem_alpha)) vung(h22, t.x(+a) - 18, t.y(r) - 18, 36, 36, `α = ${so(+a, 3)}\nR² trung bình 5 phần trên train = ${so(r, 3)}`);
  phuDiem(hinh("h28", "28"), DU.ridge_thi, i => `Dự đoán ${so(DU.ridge_thi[i][0], 1)}, thật ${so(DU.ridge_thi[i][1], 1)} triệu`);
}

/* kết luận */

const BT = DL.kq.ch7.bang_tra;
const h25 = hinh("h25", "25"), t25 = h25.truc();
for (let n = 0; n <= 5; n++) {
  const b = BT[n];
  vung(h25, t25.x(n) - 18, t25.y(b["trung bình thật"]) - 18, 36, 36, `${n} năm: ${b["số tin"]} tin\nTrung bình thật ${so(b["trung bình thật"], 1)}, công thức ${so(b["công thức"], 1)}\n80% tin từ ${so(b["thấp (P10)"], 1)} đến ${so(b["cao (P90)"], 1)}`);
}
const g25 = el("g", { class: "du_doan" }, h25.svg), c25 = el("circle", { r: 15 }, g25), n25 = el("text", {}, g25);
let goiYTruoc = null;
function goiY() {
  const nam = +$("kn").value, cb = $("cap_bac").value, ng = $("nghe").value, nd = $("noi").value;
  const l = goiYLuong(nam, cb, ng, nd), n = m537.filter(t => t.nam === nam && t.cap === cb).length;
  $("kn_chu").textContent = `${nam} năm`;
  $("ghi_goi_y").textContent = n ? `Dữ liệu có ${n} tin ${cb} ${nam} năm.` : `Chưa có tin ${cb} ${nam} năm, con số này kém tin cậy.`;
  const tu = goiYTruoc ?? [nam, l];
  goiYTruoc = [nam, l];
  chay(tu, [nam, l], 450, ([x, v]) => {
    $("goi_y").textContent = so(v, 1);
    c25.setAttribute("cx", t25.x(x)); c25.setAttribute("cy", t25.y(v));
    const trai = x > 3.5;
    n25.setAttribute("x", t25.x(x) + (trai ? -24 : 24)); n25.setAttribute("y", t25.y(v) + 8);
    n25.setAttribute("text-anchor", trai ? "end" : "start");
    n25.textContent = `${so(v, 1)} triệu`;
  });
}
const dien = (id, ds, chon) => $(id).replaceChildren(...ds.map(k => new Option(k, k, k === chon, k === chon)));
dien("cap_bac", CAP_BAC, "Junior");
dien("nghe", Object.keys(MH.he_so_nhom.title_category).sort(), "Backend");
dien("noi", NOI, "Ha Noi");
for (const id of ["kn", "cap_bac", "nghe", "noi"]) $(id)[id === "kn" ? "oninput" : "onchange"] = goiY;
goiY();

/* mục lục */

const chuong = [...document.querySelectorAll(".chuong")];
$("muc_luc").replaceChildren(...chuong.map((c, i) => {
  const li = document.createElement("li"), a = document.createElement("a"), s = document.createElement("span");
  a.href = `#${c.id}`;
  s.className = "so";
  s.textContent = i < 7 ? i + 1 : "";
  a.append(s, c.dataset.ten);
  li.append(a);
  return li;
}));
const theoDoi = () => {
  let dang = -1;
  chuong.forEach((c, i) => { if (c.getBoundingClientRect().top < innerHeight * .35) dang = i; });
  document.querySelectorAll("#muc_luc a").forEach((a, i) => {
    const la = i === dang;
    if (la && a.getAttribute("aria-current") !== "step") a.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (la) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
    a.classList.toggle("qua", i < dang);
  });
};
addEventListener("scroll", theoDoi, { passive: true });
dienSo();
theoDoi();

/* thanh tỉ lệ trong ô số lớn */
$("tl_luong").firstChild.style.width = `${DL.kq.ch2.ti_le_khong_so * 100}%`;
$("tl_tin").firstChild.style.width = `${DL.kq.ch4.so_tin / DL.kq.ch1.so_tin * 100}%`;

/* đủ 25 cột của dữ liệu, cột tạo ra biến của mô hình xếp trước */
const COT_DUNG = ["salary", "experience_level", "experience_months", "seniority_category", "title_category", "location_category"];
$("ds_cot").replaceChildren(...[...DL.cot_goc].sort((a, b) => COT_DUNG.includes(b[0]) - COT_DUNG.includes(a[0])).map(([ten, nghia, thieu]) => {
  const li = document.createElement("li");
  li.classList.toggle("dung", COT_DUNG.includes(ten));
  for (const [the, chuoi] of [["b", ten.replaceAll("_", "_\u200b")], ["i", `${so(thieu)}%`], ["span", nghia]]) li.append(Object.assign(document.createElement(the), { textContent: chuoi }));
  return li;
}));
$("so_dung").textContent = COT_DUNG.length;
