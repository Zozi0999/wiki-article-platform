(function () {
  "use strict";

  /* ============================================================
     Utilities
     ============================================================ */
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) +
      " " + d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  }

  function sanitizeUrl(url, allowData) {
    if (!url) return "#";
    const trimmed = url.trim();
    if (/^(https?:|mailto:)/i.test(trimmed)) return trimmed;
    if (allowData && /^data:image\//i.test(trimmed)) return trimmed;
    if (/^[#/]/.test(trimmed)) return trimmed;
    return "#";
  }

  function excerpt(text, len) {
    const plain = text.replace(/[#*`_>[\]!()-]/g, " ").replace(/\s+/g, " ").trim();
    return plain.length > len ? plain.slice(0, len).trim() + "…" : plain;
  }

  /* ============================================================
     Minimal Markdown renderer (safe subset)
     Supports: # ## ### headings, **bold**, *italic*, [text](url),
     ![alt](src), - list items, blank-line separated paragraphs.
     Input is HTML-escaped before any tag is introduced.
     ============================================================ */
  function renderMarkdown(md) {
    if (!md) return "";
    const escaped = escapeHtml(md);
    const lines = escaped.split(/\r?\n/);
    let html = "";
    let listBuffer = [];
    let paraBuffer = [];

    function inline(line) {
      line = line.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (m, alt, src) => {
        const safeSrc = sanitizeUrl(src, true);
        return `<img src="${safeSrc}" alt="${escapeHtml(alt)}">`;
      });
      line = line.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, text, href) => {
        const safeHref = sanitizeUrl(href, false);
        return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${text}</a>`;
      });
      line = line.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      line = line.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");
      return line;
    }

    function flushList() {
      if (listBuffer.length) {
        html += "<ul>" + listBuffer.map(li => `<li>${inline(li)}</li>`).join("") + "</ul>";
        listBuffer = [];
      }
    }
    function flushPara() {
      if (paraBuffer.length) {
        html += `<p>${paraBuffer.map(inline).join(" ")}</p>`;
        paraBuffer = [];
      }
    }

    for (const raw of lines) {
      const line = raw.trim();
      if (line === "") { flushList(); flushPara(); continue; }
      const h = line.match(/^(#{1,3})\s+(.*)/);
      if (h) {
        flushList(); flushPara();
        const level = h[1].length + 1; // start at h2 inside article body
        html += `<h${level}>${inline(h[2])}</h${level}>`;
        continue;
      }
      const li = line.match(/^[-*]\s+(.*)/);
      if (li) {
        flushPara();
        listBuffer.push(li[1]);
        continue;
      }
      flushList();
      paraBuffer.push(line);
    }
    flushList(); flushPara();
    return html;
  }

  /* ============================================================
     Storage layer
     ============================================================ */
  const LS_ARTICLES = "ensiklo_articles";
  const LS_CHANGES = "ensiklo_recent_changes";
  const LS_THEME = "ensiklo_theme";
  const LS_SEEDED = "ensiklo_seeded_v1";

  const Store = {
    getArticles() {
      try { return JSON.parse(localStorage.getItem(LS_ARTICLES)) || []; }
      catch (e) { return []; }
    },
    saveArticles(list) {
      localStorage.setItem(LS_ARTICLES, JSON.stringify(list));
    },
    getArticle(id) {
      return this.getArticles().find(a => a.id === id);
    },
    addArticle(article) {
      const list = this.getArticles();
      list.unshift(article);
      this.saveArticles(list);
      this.logChange("created", article.title, article.id);
    },
    deleteArticle(id) {
      const list = this.getArticles();
      const found = list.find(a => a.id === id);
      this.saveArticles(list.filter(a => a.id !== id));
      if (found) this.logChange("deleted", found.title, id);
    },
    getChanges() {
      try { return JSON.parse(localStorage.getItem(LS_CHANGES)) || []; }
      catch (e) { return []; }
    },
    logChange(type, title, articleId) {
      const list = this.getChanges();
      list.unshift({ id: uid(), type, title, articleId, at: new Date().toISOString() });
      localStorage.setItem(LS_CHANGES, JSON.stringify(list.slice(0, 100)));
    }
  };

  const CATEGORIES = ["Sains", "Sejarah", "Teknologi", "Budaya", "Geografi"];

  function seedIfEmpty() {
    if (localStorage.getItem(LS_SEEDED)) return;
    localStorage.setItem(LS_SEEDED, "1");
    if (Store.getArticles().length) return;

    const now = Date.now();
    const seeds = [
      {
        title: "Terumbu Kaca Aurora",
        category: "Sains",
        featured: true,
        image: "",
        summary: "Formasi terumbu fiktif yang dikisahkan tumbuh dari mineral silika bercahaya di perairan dalam, dijadikan contoh studi ekosistem laut buatan.",
        content:
`Terumbu Kaca Aurora adalah struktur bawah laut rekaan yang sering dipakai sebagai studi kasus dalam materi edukasi oseanografi fiktif.

## Pembentukan

Terumbu ini digambarkan terbentuk dari endapan silika yang mengeras selama ratusan tahun, membentuk struktur tembus cahaya.

- Tumbuh di kedalaman 40-120 meter (skenario fiktif)
- Menjadi tempat berlindung bagi biota rekaan "ikan lentera kaca"
- Dipakai sebagai contoh ilustrasi dalam bahan ajar

## Signifikansi

Kisah ini dipakai untuk menjelaskan konsep simbiosis dan pembentukan mineral kepada pelajar secara naratif dan menarik.`
      },
      {
        title: "Perjanjian Tanjung Rembulan",
        category: "Sejarah",
        featured: false,
        image: "",
        summary: "Sebuah perjanjian fiktif antara dua kerajaan rekaan yang dijadikan contoh studi kasus diplomasi dalam materi sejarah alternatif.",
        content:
`Perjanjian Tanjung Rembulan adalah kesepakatan fiktif yang digunakan dalam simulasi kelas sejarah untuk menggambarkan dinamika diplomasi pra-modern.

## Latar Belakang

Dalam skenario ini, dua kerajaan rekaan "Wilamurti" dan "Sagara Dwipa" mengakhiri konflik dagang melalui perundingan di sebuah tanjung.

- Menetapkan jalur dagang bersama
- Membentuk dewan penengah lintas wilayah
- Menjadi rujukan simulasi permainan peran diplomasi

## Dampak dalam Narasi

Perjanjian ini kerap dipakai sebagai bahan diskusi tentang bagaimana perjanjian damai fiktif dapat dianalisis dengan kerangka sejarah nyata.`
      },
      {
        title: "Bahasa Pemrograman Selaras",
        category: "Teknologi",
        featured: false,
        image: "",
        summary: "Bahasa pemrograman contoh (fiktif) yang dirancang untuk mengilustrasikan konsep concurrency dalam materi pembelajaran.",
        content:
`Selaras adalah bahasa pemrograman contoh yang dipakai dalam materi ini untuk menggambarkan pendekatan concurrency modern secara sederhana.

## Fitur Rekaan

- Model "untai selaras" untuk menjalankan tugas paralel
- Sintaks ringkas terinspirasi bahasa modern
- Digunakan hanya sebagai ilustrasi konsep, bukan produk nyata

## Contoh Konsep

\`\`\`
untai hitung() { kirim(1 + 1) }
\`\`\`

Konsep ini membantu menjelaskan bagaimana runtime bahasa modern menjadwalkan tugas ringan.`
      },
      {
        title: "Festival Lentera Kabut",
        category: "Budaya",
        featured: false,
        image: "",
        summary: "Tradisi perayaan rekaan yang diadakan warga desa fiktif Ranu Kabut setiap musim kabut turun, sebagai materi contoh artikel budaya.",
        content:
`Festival Lentera Kabut adalah tradisi rekaan yang diceritakan berlangsung di desa fiktif "Ranu Kabut" setiap kabut musiman turun.

## Rangkaian Acara

- Pelepasan lentera kertas ke danau
- Pertunjukan musik gamelan rekaan
- Pasar malam dengan kuliner khas fiktif

## Makna Simbolis

Dalam narasi ini, festival melambangkan harapan warga menyambut musim tanam berikutnya.`
      },
      {
        title: "Dataran Tinggi Nirwala",
        category: "Geografi",
        featured: false,
        image: "",
        summary: "Wilayah dataran tinggi fiktif yang dipakai sebagai contoh dalam pembahasan geografi bentang alam dan iklim mikro.",
        content:
`Dataran Tinggi Nirwala adalah kawasan geografis fiktif yang digunakan untuk menjelaskan konsep iklim mikro pegunungan.

## Karakteristik

- Ketinggian rekaan 1.800-2.400 mdpl
- Suhu rata-rata sejuk sepanjang tahun (skenario)
- Menjadi contoh ilustrasi zonasi vegetasi

## Penggunaan dalam Materi

Wilayah ini sering dipakai sebagai studi kasus how-to dalam pembelajaran pemetaan bentang alam.`
      }
    ];

    seeds.forEach((s, i) => {
      const article = {
        id: uid(),
        title: s.title,
        category: s.category,
        featured: !!s.featured,
        image: s.image || "",
        imageCaption: s.featured ? "Ilustrasi placeholder untuk artikel pilihan." : "",
        summary: s.summary,
        content: s.content,
        createdAt: new Date(now - i * 3600_000).toISOString(),
      };
      Store.addArticle(article);
    });
  }

  const DYK_FACTS = [
    "…bahwa kertas daur ulang pertama kali dipopulerkan sebagai solusi hemat biaya di percetakan kecil?",
    "…bahwa istilah \"kabut mikro\" dipakai peneliti fiktif untuk menggambarkan kelembapan lokal di lembah tertutup?",
    "…bahwa permainan papan tertua dalam arsip rekaan platform ini diperkirakan dimainkan lebih dari 30 generasi?",
    "…bahwa satu koloni lebah dapat mengunjungi ribuan bunga hanya dalam satu hari?",
    "…bahwa artikel pertama di platform ini diunggah sebagai contoh format, bukan fakta sejarah nyata?"
  ];

  const NEWS_ITEMS = [
    { date: "24 Juli 2026", text: "Tim kurator platform menambahkan lima artikel contoh baru ke dalam arsip." },
    { date: "20 Juli 2026", text: "Fitur pencarian artikel diperbarui agar mendukung pencarian ringkasan." },
    { date: "15 Juli 2026", text: "Mode gelap resmi tersedia untuk seluruh halaman platform." }
  ];

  const ONTHISDAY_ITEMS = [
    "2019 — Diperkenalkannya format ringkas artikel contoh pada platform edukasi rekaan.",
    "2005 — Sebuah komunitas penulis daring fiktif merayakan artikel ke-1000 mereka.",
    "1998 — Dalam narasi platform ini, sebuah desa rekaan mencatat festival tahunan pertamanya."
  ];

  /* ============================================================
     Router
     ============================================================ */
  function parseHash() {
    let hash = location.hash.replace(/^#/, "");
    if (!hash) hash = "/";
    const [path, queryStr] = hash.split("?");
    const query = {};
    if (queryStr) {
      queryStr.split("&").forEach(pair => {
        const [k, v] = pair.split("=");
        query[decodeURIComponent(k)] = decodeURIComponent(v || "");
      });
    }
    return { path, query };
  }

  function navigate(hash) {
    location.hash = hash;
  }

  function router() {
    const { path, query } = parseHash();
    closeSidebar();
    const app = $("#app");

    if (path === "/" ) return renderHome(app);
    if (path === "/articles") return renderArticles(app, query);
    if (path.startsWith("/article/")) return renderArticleDetail(app, path.split("/")[2]);
    if (path === "/upload") return renderUpload(app);
    if (path === "/random") return renderRandom();
    if (path === "/about") return renderAbout(app);
    if (path === "/help") return renderHelp(app);
    if (path === "/recent-changes") return renderRecentChanges(app);
    if (path === "/search") return renderSearch(app, query);

    app.innerHTML = `<div class="empty-state"><h2>404</h2><p>Halaman tidak ditemukan.</p><a href="#/">Kembali ke beranda</a></div>`;
  }

  /* ============================================================
     Page renderers
     ============================================================ */
  function renderHome(app) {
    const articles = Store.getArticles();
    const featured = articles.find(a => a.featured) || articles[0];
    const dyk = DYK_FACTS.slice(0, 4);
    const onThisDay = ONTHISDAY_ITEMS;

    app.innerHTML = `
      <div class="mp-grid">
        <section class="mp-box featured">
          <h2>Artikel Pilihan Hari Ini</h2>
          ${featured ? `
            ${featured.image ? `
              <figure class="featured-figure">
                <img src="${escapeHtml(featured.image)}" alt="${escapeHtml(featured.title)}">
                <figcaption>${escapeHtml(featured.imageCaption || featured.title)}</figcaption>
              </figure>` : ""}
            <p><strong><a href="#/article/${featured.id}">${escapeHtml(featured.title)}</a></strong> — ${escapeHtml(featured.summary)}</p>
            <a class="read-more" href="#/article/${featured.id}">Baca selengkapnya »</a>
          ` : `<p class="empty-state">Belum ada artikel. <a href="#/upload">Unggah artikel pertama Anda.</a></p>`}
        </section>

        <section class="mp-box dyk">
          <h2>Tahukah Anda…</h2>
          <ul>${dyk.map(f => `<li>${escapeHtml(f)}</li>`).join("")}</ul>
        </section>

        <section class="mp-box news">
          <h2>Berita Terkini</h2>
          <ul>${NEWS_ITEMS.map(n => `<li><strong>${n.date}</strong> — ${escapeHtml(n.text)}</li>`).join("")}</ul>
        </section>

        <section class="mp-box onthisday">
          <h2>Pada Hari Ini</h2>
          <ul>${onThisDay.map(o => `<li>${escapeHtml(o)}</li>`).join("")}</ul>
        </section>
      </div>
    `;
  }

  function categoryFilterBar(active, baseHash) {
    const cats = ["Semua", ...CATEGORIES];
    return `<div class="category-filter">${cats.map(c => {
      const isActive = (c === "Semua" && !active) || c === active;
      const href = c === "Semua" ? baseHash : `${baseHash}?cat=${encodeURIComponent(c)}`;
      return `<button class="${isActive ? "active" : ""}" data-href="${href}">${escapeHtml(c)}</button>`;
    }).join("")}</div>`;
  }

  function renderArticles(app, query) {
    let articles = Store.getArticles();
    const activeCat = query.cat || "";
    if (activeCat) articles = articles.filter(a => a.category === activeCat);
    articles.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    app.innerHTML = `
      <div class="page-header"><h1>Daftar Isi</h1></div>
      ${categoryFilterBar(activeCat, "#/articles")}
      ${articles.length ? `
        <ul class="article-list">
          ${articles.map(a => `
            <li>
              <span class="tag">${escapeHtml(a.category)}</span>
              <h3><a href="#/article/${a.id}">${escapeHtml(a.title)}</a></h3>
              <div class="article-meta">Diunggah ${formatDate(a.createdAt)}</div>
              <p class="article-excerpt">${escapeHtml(excerpt(a.summary || a.content, 160))}</p>
            </li>
          `).join("")}
        </ul>
      ` : `<div class="empty-state">Tidak ada artikel pada kategori ini.</div>`}
    `;
    wireCategoryFilter(app);
  }

  function wireCategoryFilter(app) {
    $$(".category-filter button", app).forEach(btn => {
      btn.addEventListener("click", () => navigate(btn.dataset.href));
    });
  }

  function renderArticleDetail(app, id) {
    const article = Store.getArticle(id);
    if (!article) {
      app.innerHTML = `<div class="empty-state"><h2>Artikel tidak ditemukan</h2><a href="#/articles">Kembali ke daftar isi</a></div>`;
      return;
    }
    app.innerHTML = `
      <article class="article-detail">
        <span class="tag">${escapeHtml(article.category)}</span>
        <h1>${escapeHtml(article.title)}</h1>
        <div class="article-meta">Diunggah ${formatDate(article.createdAt)}</div>
        <div class="article-body">
          ${article.image ? `
            <figure class="float-right">
              <img src="${escapeHtml(article.image)}" alt="${escapeHtml(article.title)}">
              ${article.imageCaption ? `<figcaption>${escapeHtml(article.imageCaption)}</figcaption>` : ""}
            </figure>` : ""}
          ${renderMarkdown(article.content)}
        </div>
        <div class="article-actions">
          <a class="btn" href="#/articles">« Daftar Isi</a>
          <button class="btn danger" id="delete-article-btn">Hapus Artikel</button>
        </div>
      </article>
    `;
    $("#delete-article-btn", app).addEventListener("click", () => {
      if (confirm(`Hapus artikel "${article.title}"? Tindakan ini tidak bisa dibatalkan.`)) {
        Store.deleteArticle(article.id);
        navigate("/articles");
      }
    });
  }

  function renderRandom() {
    const articles = Store.getArticles();
    if (!articles.length) { navigate("/articles"); return; }
    const pick = articles[Math.floor(Math.random() * articles.length)];
    navigate(`/article/${pick.id}`);
  }

  function renderUpload(app) {
    app.innerHTML = `
      <div class="page-header"><h1>Unggah Artikel</h1></div>
      <form id="upload-form" class="upload-form">
        <div class="form-group">
          <label for="f-title">Judul Artikel</label>
          <input type="text" id="f-title" required maxlength="120" placeholder="Judul artikel Anda">
        </div>

        <div class="form-group">
          <label for="f-category">Kategori</label>
          <select id="f-category" required>
            ${CATEGORIES.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
          </select>
        </div>

        <div class="form-group">
          <label for="f-summary">Ringkasan Singkat</label>
          <input type="text" id="f-summary" maxlength="220" placeholder="Ringkasan 1-2 kalimat untuk daftar isi & artikel pilihan">
        </div>

        <div class="form-group">
          <label>Konten (Markdown didukung: # judul, **tebal**, *miring*, - daftar, [tautan](url), ![gambar](url))</label>
          <div class="editor-toolbar">
            <button type="button" data-wrap="**|**">Tebal</button>
            <button type="button" data-wrap="*|*">Miring</button>
            <button type="button" data-line="## ">Judul H2</button>
            <button type="button" data-line="### ">Judul H3</button>
            <button type="button" data-line="- ">Daftar</button>
            <button type="button" data-insert="[teks tautan](https://)">Tautan</button>
            <button type="button" data-insert="![keterangan](https://)">Gambar (URL)</button>
            <button type="button" id="toggle-preview-btn">Pratinjau</button>
          </div>
          <textarea id="f-content" required placeholder="Tulis konten artikel di sini…"></textarea>
          <div id="preview-pane" class="preview-pane hidden"></div>
        </div>

        <div class="form-group">
          <label for="f-image">Gambar Pendukung (opsional)</label>
          <input type="file" id="f-image" accept="image/*">
          <div class="form-hint">Gambar disimpan secara lokal di peramban Anda (base64). Ukuran besar dapat memenuhi kapasitas localStorage.</div>
          <div id="image-preview" class="image-preview hidden"><img id="image-preview-img" alt=""></div>
        </div>

        <div class="form-group">
          <label for="f-caption">Keterangan Gambar (opsional)</label>
          <input type="text" id="f-caption" maxlength="140" placeholder="Contoh: Ilustrasi konsep, bukan foto asli">
        </div>

        <div class="form-group checkbox-row">
          <input type="checkbox" id="f-featured">
          <label for="f-featured" style="margin:0;">Jadikan "Artikel Pilihan Hari Ini" di beranda</label>
        </div>

        <div class="form-actions">
          <button type="submit" class="btn primary">Unggah Artikel</button>
          <a class="btn" href="#/">Batal</a>
        </div>
      </form>
    `;
    wireUploadForm(app);
  }

  function wireUploadForm(app) {
    const form = $("#upload-form", app);
    const textarea = $("#f-content", app);
    const previewPane = $("#preview-pane", app);
    const previewBtn = $("#toggle-preview-btn", app);
    const imageInput = $("#f-image", app);
    const imagePreviewWrap = $("#image-preview", app);
    const imagePreviewImg = $("#image-preview-img", app);
    let imageDataUrl = "";

    $$(".editor-toolbar button[data-wrap]", app).forEach(btn => {
      btn.addEventListener("click", () => {
        const [before, after] = btn.dataset.wrap.split("|");
        wrapSelection(textarea, before, after);
      });
    });
    $$(".editor-toolbar button[data-line]", app).forEach(btn => {
      btn.addEventListener("click", () => prefixLine(textarea, btn.dataset.line));
    });
    $$(".editor-toolbar button[data-insert]", app).forEach(btn => {
      btn.addEventListener("click", () => insertAtCursor(textarea, btn.dataset.insert));
    });

    previewBtn.addEventListener("click", () => {
      const showing = !previewPane.classList.contains("hidden");
      if (showing) {
        previewPane.classList.add("hidden");
        previewBtn.textContent = "Pratinjau";
      } else {
        previewPane.innerHTML = renderMarkdown(textarea.value) || "<p><em>(kosong)</em></p>";
        previewPane.classList.remove("hidden");
        previewBtn.textContent = "Sembunyikan Pratinjau";
      }
    });

    imageInput.addEventListener("change", () => {
      const file = imageInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        imageDataUrl = reader.result;
        imagePreviewImg.src = imageDataUrl;
        imagePreviewWrap.classList.remove("hidden");
      };
      reader.readAsDataURL(file);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = $("#f-title", app).value.trim();
      const content = textarea.value.trim();
      if (!title || !content) return;

      const article = {
        id: uid(),
        title,
        category: $("#f-category", app).value,
        summary: $("#f-summary", app).value.trim() || excerpt(content, 160),
        content,
        image: imageDataUrl,
        imageCaption: $("#f-caption", app).value.trim(),
        featured: $("#f-featured", app).checked,
        createdAt: new Date().toISOString(),
      };

      if (article.featured) {
        const all = Store.getArticles().map(a => ({ ...a, featured: false }));
        Store.saveArticles(all);
      }
      Store.addArticle(article);
      navigate(`/article/${article.id}`);
    });
  }

  function wrapSelection(textarea, before, after) {
    const { selectionStart: s, selectionEnd: eIdx, value } = textarea;
    const selected = value.slice(s, eIdx) || "teks";
    textarea.value = value.slice(0, s) + before + selected + after + value.slice(eIdx);
    textarea.focus();
    textarea.selectionStart = s + before.length;
    textarea.selectionEnd = s + before.length + selected.length;
  }
  function prefixLine(textarea, prefix) {
    const { selectionStart: s, value } = textarea;
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    textarea.value = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = s + prefix.length;
  }
  function insertAtCursor(textarea, text) {
    const { selectionStart: s, selectionEnd: eIdx, value } = textarea;
    textarea.value = value.slice(0, s) + text + value.slice(eIdx);
    textarea.focus();
    textarea.selectionStart = textarea.selectionEnd = s + text.length;
  }

  function renderAbout(app) {
    app.innerHTML = `
      <div class="page-header"><h1>Tentang Ensiklo</h1></div>
      <div class="article-body">
        <p>Ensiklo adalah proyek demo platform penerbitan artikel dengan tampilan terinspirasi gaya ensiklopedia daring, dibuat sebagai contoh implementasi front-end.</p>
        <p>Seluruh konten pada situs ini bersifat placeholder/fiktif dan dibuat khusus untuk keperluan demonstrasi antarmuka, bukan sumber informasi faktual.</p>
        <h2>Tujuan</h2>
        <ul>
          <li>Menampilkan pola tata letak kotak informasi (mp-box) pada halaman beranda</li>
          <li>Menyediakan alur unggah artikel dengan editor teks ringan</li>
          <li>Mendemonstrasikan pencarian, kategori, dan mode gelap/terang</li>
        </ul>
      </div>
    `;
  }

  function renderHelp(app) {
    app.innerHTML = `
      <div class="page-header"><h1>Bantuan</h1></div>
      <div class="article-body">
        <h2>Mengunggah Artikel</h2>
        <p>Buka menu <strong>Unggah Artikel</strong>, isi judul, kategori, ringkasan, dan konten. Konten mendukung format Markdown ringan:</p>
        <ul>
          <li><code>## Judul</code> untuk sub-judul</li>
          <li><code>**tebal**</code> dan <code>*miring*</code> untuk penekanan teks</li>
          <li><code>- item</code> untuk daftar berpoin</li>
          <li><code>[teks](url)</code> untuk tautan, <code>![alt](url)</code> untuk gambar</li>
        </ul>
        <h2>Pencarian</h2>
        <p>Gunakan kolom pencarian di header untuk mencari berdasarkan judul atau isi artikel.</p>
        <h2>Penyimpanan Data</h2>
        <p>Semua data disimpan secara lokal di peramban (localStorage) — tidak dikirim ke server manapun. Menghapus data peramban akan menghapus seluruh artikel.</p>
      </div>
    `;
  }

  function renderRecentChanges(app) {
    const changes = Store.getChanges();
    app.innerHTML = `
      <div class="page-header"><h1>Perubahan Terbaru</h1></div>
      ${changes.length ? `
        <ul class="recent-list">
          ${changes.map(c => `
            <li>
              <span class="recent-badge ${c.type}">${c.type === "created" ? "Dibuat" : "Dihapus"}</span>
              ${c.articleId && c.type === "created" ? `<a href="#/article/${c.articleId}">${escapeHtml(c.title)}</a>` : escapeHtml(c.title)}
              <span class="article-meta"> — ${formatDate(c.at)}</span>
            </li>
          `).join("")}
        </ul>
      ` : `<div class="empty-state">Belum ada aktivitas.</div>`}
    `;
  }

  function renderSearch(app, query) {
    const q = (query.q || "").toLowerCase().trim();
    const results = q
      ? Store.getArticles().filter(a =>
          a.title.toLowerCase().includes(q) ||
          (a.summary || "").toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q))
      : [];
    app.innerHTML = `
      <div class="page-header"><h1>Hasil Pencarian: "${escapeHtml(query.q || "")}"</h1></div>
      ${results.length ? `
        <ul class="article-list">
          ${results.map(a => `
            <li>
              <span class="tag">${escapeHtml(a.category)}</span>
              <h3><a href="#/article/${a.id}">${escapeHtml(a.title)}</a></h3>
              <p class="article-excerpt">${escapeHtml(excerpt(a.summary || a.content, 160))}</p>
            </li>
          `).join("")}
        </ul>
      ` : `<div class="empty-state">Tidak ada artikel yang cocok dengan pencarian Anda.</div>`}
    `;
  }

  /* ============================================================
     Header: sidebar toggle, theme toggle, search
     ============================================================ */
  function openSidebar() {
    $("#sidebar").classList.add("open");
    $("#sidebar-overlay").classList.remove("hidden");
  }
  function closeSidebar() {
    $("#sidebar").classList.remove("open");
    $("#sidebar-overlay").classList.add("hidden");
  }

  function initTheme() {
    const saved = localStorage.getItem(LS_THEME);
    if (saved) document.documentElement.setAttribute("data-theme", saved);
    $("#theme-toggle").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") ||
        (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem(LS_THEME, next);
    });
  }

  function initSearch() {
    const input = $("#search-input");
    const suggest = $("#search-suggest");
    const btn = $("#search-btn");

    function runSearch() {
      const q = input.value.trim();
      suggest.classList.add("hidden");
      navigate(`/search?q=${encodeURIComponent(q)}`);
    }

    input.addEventListener("input", () => {
      const q = input.value.toLowerCase().trim();
      if (!q) { suggest.classList.add("hidden"); return; }
      const matches = Store.getArticles()
        .filter(a => a.title.toLowerCase().includes(q))
        .slice(0, 6);
      if (!matches.length) { suggest.classList.add("hidden"); return; }
      suggest.innerHTML = matches.map(a => `<a href="#/article/${a.id}">${escapeHtml(a.title)}</a>`).join("");
      suggest.classList.remove("hidden");
    });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") runSearch(); });
    btn.addEventListener("click", runSearch);
    document.addEventListener("click", (e) => {
      if (!suggest.contains(e.target) && e.target !== input) suggest.classList.add("hidden");
    });
    suggest.addEventListener("click", () => suggest.classList.add("hidden"));
  }

  function initSidebar() {
    $("#hamburger-btn").addEventListener("click", () => {
      $("#sidebar").classList.contains("open") ? closeSidebar() : openSidebar();
    });
    $("#sidebar-overlay").addEventListener("click", closeSidebar);
    $$("#sidebar a").forEach(a => a.addEventListener("click", closeSidebar));
  }

  /* ============================================================
     Init
     ============================================================ */
  document.addEventListener("DOMContentLoaded", () => {
    seedIfEmpty();
    initTheme();
    initSearch();
    initSidebar();
    window.addEventListener("hashchange", router);
    router();
  });
})();
