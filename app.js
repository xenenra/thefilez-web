'use strict';

const KATEGORILER = {
  simulasyon: ['Simülasyon', 'Simülasyonlar'],
  arastirma: ['Araştırma', 'Araştırmalar'],
  'ders-notu': ['Ders notu', 'Ders Notları'],
  kaynak: ['Kaynak', 'Kaynaklar']
};

const $ = (id) => document.getElementById(id);
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kucuk = (s) => String(s).toLocaleLowerCase('tr');
const katAdi = (k) => KATEGORILER[k]?.[0] ?? k;
const tarihYaz = (t) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
const dosyaBilgi = (p) => [p.tur, p.boyut].filter(Boolean).join(' · ');

let projeler = [];
let aktifKategori = 'tumu';

// Harici linkler yeni sekmede açılır, yerel dosyalar doğrudan indirilir
function indirButonu(p) {
  const harici = /^https?:\/\//i.test(p.link);
  const ek = harici ? 'target="_blank" rel="noopener"' : 'download';
  return `<a class="btn primary" href="${esc(p.link)}" ${ek}>İndir</a>`;
}

function kartlariCiz() {
  const kelimeler = kucuk($('arama').value).split(/\s+/).filter(Boolean);
  const liste = projeler.filter((p) => {
    if (aktifKategori !== 'tumu' && p.kategori !== aktifKategori) return false;
    const metin = kucuk([p.baslik, p.ozet, p.aciklama, ...(p.etiketler || [])].join(' '));
    return kelimeler.every((k) => metin.includes(k));
  });

  $('grid').innerHTML = liste.map((p) => `
    <article class="card" data-kat="${esc(p.kategori)}">
      <div class="meta">
        <strong>${esc(katAdi(p.kategori))}</strong>
        <time datetime="${esc(p.tarih)}">${tarihYaz(p.tarih)}</time>
      </div>
      <h3>${esc(p.baslik)}</h3>
      <p>${esc(p.ozet)}</p>
      <ul class="tags">${(p.etiketler || []).map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
      <span class="file">${esc(dosyaBilgi(p))}</span>
      <div class="actions">
        ${indirButonu(p)}
        <button class="btn" type="button" data-id="${esc(p.id)}">Detaylar</button>
      </div>
    </article>`).join('');

  $('durum').textContent = liste.length
    ? `${liste.length} içerik gösteriliyor`
    : 'Eşleşen içerik yok. Aramayı kısalt ya da "Tümü" filtresini seç.';
}

function filtreleriCiz() {
  const secenekler = [['tumu', 'Tümü'], ...Object.entries(KATEGORILER).map(([k, v]) => [k, v[1]])];
  $('filtreler').innerHTML = secenekler.map(([k, ad]) =>
    `<button type="button" class="btn" data-kat-sec="${k}" aria-pressed="${k === aktifKategori}">${ad}</button>`).join('');
}

function istatistikCiz() {
  const satirlar = [['Toplam içerik', projeler.length],
    ...Object.entries(KATEGORILER).map(([k, v]) => [v[1], projeler.filter((p) => p.kategori === k).length])];
  $('istatistik').innerHTML = satirlar.map(([ad, n]) => `<div><dt>${ad}</dt><dd>${n}</dd></div>`).join('');
}

function detayAc(p) {
  $('modalIcerik').innerHTML = `
    <div class="meta"><strong>${esc(katAdi(p.kategori))}</strong><span>${tarihYaz(p.tarih)}</span></div>
    <h2 id="modalBaslik">${esc(p.baslik)}</h2>
    <p>${esc(p.aciklama)}</p>
    ${p.denklem ? '<div class="equation" id="denklem"></div>' : ''}
    <p class="file">Sürüm: ${esc(p.surum || '-')} | Dosya: ${esc(dosyaBilgi(p))}</p>
    <div class="actions">
      ${indirButonu(p)}
      <button type="button" class="btn" data-kapat>Kapat</button>
    </div>`;

  if (p.denklem) {
    const kutu = $('denklem');
    if (window.katex) katex.render(p.denklem, kutu, { displayMode: true, throwOnError: false });
    else kutu.textContent = p.denklem;
  }
  $('modal').showModal();
}

function temaYaz() {
  const koyu = document.documentElement.dataset.theme === 'dark';
  $('temaBtn').textContent = koyu ? 'Açık tema' : 'Koyu tema';
}

function osiloskop() {
  const tuval = $('osiloskop');
  const c = tuval.getContext('2d');
  const hareketsiz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let faz = 0;
  (function ciz() {
    c.clearRect(0, 0, 360, 360);
    const renk = c.createLinearGradient(0, 0, 360, 360);
    renk.addColorStop(0, '#a283ff');
    renk.addColorStop(1, '#32d9c8');
    c.strokeStyle = renk;
    c.lineWidth = 2.5;
    c.beginPath();
    for (let t = 0; t <= Math.PI * 2 + 0.02; t += 0.01) {
      c.lineTo(180 + 160 * Math.sin(3 * t + faz), 180 + 160 * Math.sin(2 * t));
    }
    c.stroke();
    faz += 0.006;
    if (!hareketsiz) requestAnimationFrame(ciz);
  })();
}

$('arama').addEventListener('input', kartlariCiz);

$('filtreler').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-kat-sec]');
  if (!btn) return;
  aktifKategori = btn.dataset.katSec;
  filtreleriCiz();
  kartlariCiz();
});

$('grid').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-id]');
  if (btn) detayAc(projeler.find((p) => String(p.id) === btn.dataset.id));
});

// ESC <dialog> tarafından kendiliğinden işlenir
$('modal').addEventListener('click', (e) => {
  if (e.target === $('modal') || e.target.closest('[data-kapat]')) $('modal').close();
});

$('temaBtn').addEventListener('click', () => {
  const kok = document.documentElement;
  kok.dataset.theme = kok.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('tema', kok.dataset.theme); } catch (e) { /* depolama kapalı */ }
  temaYaz();
});

async function baslat() {
  temaYaz();
  $('yil').textContent = new Date().getFullYear();
  osiloskop();
  try {
    const yanit = await fetch('projeler.json', { cache: 'no-cache' });
    if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);
    projeler = (await yanit.json()).sort((a, b) => b.tarih.localeCompare(a.tarih));
    filtreleriCiz();
    istatistikCiz();
    kartlariCiz();
  } catch (hata) {
    console.error(hata);
    $('durum').textContent = 'Arşiv yüklenemedi. projeler.json dosyasının ana dizinde ve geçerli JSON olduğunu kontrol et.';
  }
}

baslat();
