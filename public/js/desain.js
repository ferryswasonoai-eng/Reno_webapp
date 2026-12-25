// Halaman usulan desain per calon pelanggan: desain.html?id=<id>. Data: api/designs.json
const STAGES = [
  { key: "sketch", title: "1. Sketsa Awal", empty: "Sketsa belum diunggah." },
  { key: "proposed", title: "2. Usulan Desain 3D", empty: "Usulan 3D sedang disiapkan." },
  { key: "final", title: "3. Desain Final", empty: "Menunggu persetujuan usulan desain." },
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function loadDesain() {
  const main = document.getElementById("desain");
  const id = new URLSearchParams(location.search).get("id");
  const [designs, company] = await Promise.all(
    ["/api/designs.json", "/api/company.json"].map((u) => fetch(u).then((r) => r.json()))
  );
  const d = designs.find((x) => x.id === id);
  if (!d) {
    main.innerHTML = `<h2>Desain tidak ditemukan</h2><p>Buka link yang dikirim tim Renov BSI.</p>`;
    return;
  }

  const stages = STAGES.map((s) => {
    const images = d[s.key] || [];
    const body = images.length
      ? images.map((img) => `
          <figure style="margin:0 0 16px; max-width:760px;">
            <img src="images/desain/${esc(d.id)}/${esc(img.src)}" alt="${esc(img.caption)}"
                 style="display:block; width:100%; border:1px solid var(--line); border-radius:var(--radius);" />
            <figcaption style="font-size:12px; color:var(--muted); margin-top:6px;">${esc(img.caption)}</figcaption>
          </figure>`).join("")
      : `<p style="color:var(--muted); font-size:13px;">${s.empty}</p>`;
    return `<section class="section"><div class="section-head"><h2>${s.title}</h2></div>${body}</section>`;
  }).join("");

  const message = (action) => buildWaLink(company.whatsapp, `Halo Renov BSI, ${action} untuk desain "${d.title}" (${d.id}).`);

  main.innerHTML = `
    <div class="section-head"><div>
      <h2>${esc(d.title)}</h2>
      ${d.note ? `<p class="subtitle">${esc(d.note)}</p>` : ""}
    </div></div>
    ${stages}
    <p style="font-size:12px; color:var(--muted);">Gambar 3D adalah ilustrasi desain, bukan foto proyek. Ukuran, material, dan biaya dipastikan setelah survei lokasi.</p>
    <p style="display:flex; gap:12px; flex-wrap:wrap;">
      <a class="btn-outline" style="padding:10px 18px; border-radius:var(--radius);" target="_blank" rel="noopener" href="${message("saya minta revisi")}">Minta Revisi</a>
      ${d.proposed.length ? `<a class="btn-wa" style="padding:10px 18px; border-radius:var(--radius); color:#fff;" target="_blank" rel="noopener" href="${message("saya setuju dengan usulan")}">Setujui via WhatsApp</a>` : ""}
    </p>`;
}

document.addEventListener("DOMContentLoaded", loadDesain);
