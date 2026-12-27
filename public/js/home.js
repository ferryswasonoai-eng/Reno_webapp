async function loadPromos() {
  const res = await fetch("/api/promos.json");
  const promos = await res.json();
  document.getElementById("promo-strip").innerHTML = promos
    .map(
      (p) => `
    <a class="promo-card" href="${p.href}" ${p.href.startsWith("http") ? 'target="_blank" rel="noopener"' : ""} style="--tint:${p.bg}">
      <h4>${p.title}</h4>
      <p>${p.subtitle}</p>
      <span class="cta">${p.cta} &rarr;</span>
    </a>`
    )
    .join("");
}

function serviceCardHtml(s, index) {
  return `
  <a class="service-card" href="/estimasi.html?service=${s.id}">
    <div class="service-media">
      <span class="service-chip">${s.badge}</span>
      <img src="images/services/${s.image}" alt="${s.name}" />
    </div>
    <div class="service-body">
      <div class="service-num">0${index + 1}</div>
      <div class="name">${s.name}</div>
      <div class="desc">${s.desc}</div>
      <div class="price">Mulai dari <b>${formatRupiah(s.priceFrom)}</b></div>
    </div>
  </a>`;
}

async function loadServices() {
  const res = await fetch("/api/services.json");
  const services = await res.json();
  document.getElementById("service-grid").innerHTML = services.slice(0, 3).map(serviceCardHtml).join("");
  services.forEach((x) => document.getElementById("inquiry-service").add(new Option(x.name)));
}

function portfolioCardHtml(p) {
  return `
  <div class="portfolio-card" data-portfolio-id="${p.id}">
    <div class="portfolio-thumb">
      ${buildThumbnailHtml(p.media, p.title)}
      ${buildMediaBadge(p.media)}
    </div>
    <div class="portfolio-body">
      <span class="portfolio-cat">${p.category}</span>
      <div class="portfolio-title">${p.title}</div>
      ${p.location || p.duration ? `<div class="portfolio-meta">${[p.location ? "📍 " + p.location : "", p.duration ? "⏱️ " + p.duration : ""].filter(Boolean).join(" &middot; ")}</div>` : ""}
      <div class="portfolio-desc">${p.desc}</div>
      ${p.budget ? `<div class="portfolio-budget">Estimasi biaya: <b>${p.budget}</b></div>` : ""}
    </div>
  </div>`;
}

async function loadPortfolio() {
  const res = await fetch("/api/portfolio.json");
  const portfolio = await res.json();
  const preview = portfolio.slice(0, 3);
  document.getElementById("portfolio-grid").innerHTML = preview.map(portfolioCardHtml).join("");
  attachPortfolioLightbox("#portfolio-grid", preview);

  // Kalau link ?project=ID dibagikan dari homepage, tapi proyeknya tidak
  // termasuk 3 yang ditampilkan di sini, arahkan ke halaman Portofolio lengkap.
  const projectId = new URLSearchParams(window.location.search).get("project");
  if (projectId) {
    const item = preview.find((p) => p.id === projectId);
    if (item) {
      setTimeout(() => openPortfolioItemLightbox(item), 300);
    } else if (portfolio.some((p) => p.id === projectId)) {
      window.location.href = `/portofolio.html?project=${projectId}`;
    }
  }
}

function testiCardHtml(t) {
  return `
  <div class="testi-card">
    <div class="stars">★★★★★</div>
    <div class="text">"${t.text}"</div>
    <div class="name">${t.name}</div>
    <div class="loc">${t.location}</div>
  </div>`;
}

async function loadTestimonials() {
  const res = await fetch("/api/testimonials.json");
  const testimonials = await res.json();
  document.getElementById("testi-grid").innerHTML = testimonials.map(testiCardHtml).join("");
}

async function loadAreas() {
  const res = await fetch("/api/company.json");
  const c = await res.json();
  document.getElementById("home-areas").innerHTML = c.serviceAreas.map((a) => `<li>📍 ${a}</li>`).join("");
}

// Form tidak menyimpan data; isinya dibuka sebagai pesan WhatsApp.
function initInquiry() {
  document.getElementById("inquiry-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const text = `Halo Renov BSI, saya ${f.get("nama")} (${f.get("telp")}). Saya ingin konsultasi${f.get("layanan") ? " soal " + f.get("layanan") : ""}.`;
    window.open(buildWaLink("62811725511", text), "_blank", "noopener");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  loadAreas();
  initInquiry();
  loadPromos();
  loadServices();
  loadPortfolio();
  loadTestimonials();
});
