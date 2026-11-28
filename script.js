/* ==========================================================================
   Body Scent — script.js (ใช้ร่วมกันทุกหน้า)
   - product.html : #filter-bar, #product-list
   - order.html   : #orderForm, #customerName, #contact, #items, #total, #note
   - admin.html   : #ordersTable tbody
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Config
     ------------------------------------------------------------------------ */
  var PRODUCTS_URL = "products.json";

  var ORDER_ENDPOINT =
    "https://script.google.com/macros/s/AKfycbxJcmBm-4VRWVXRjaBTmZegHdttLI-Xes8ck7kaxT4MYEg8LZkzXPWxF3NgiVoPLHoBhQ/exec";

  var ORDERS_CSV_URL =
    "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ5imc-QpVkC6qeulNzhsDs2hwqmHciDBVPitAe5D3jOy8xrilhIuFZLYK6V8A7dEbNdoxRArx_zaVu/pub?gid=0&single=true&output=csv";

  var MOODS = [
    { key: "all", label: "ทั้งหมด" },
    { key: "fresh", label: "Fresh" },
    { key: "sweet", label: "Sweet" },
    { key: "confident", label: "Confident" },
    { key: "romance", label: "Romance" }
  ];

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function moodLabel(key) {
    for (var i = 0; i < MOODS.length; i++) {
      if (MOODS[i].key === key) return MOODS[i].label;
    }
    return key;
  }

  function formatPrice(value) {
    var n = Number(value);
    if (isNaN(n)) return String(value);
    return n.toLocaleString("th-TH") + " บาท";
  }

  /* ========================================================================
     1) หน้า product.html — การ์ดสินค้า + ปุ่มกรอง mood
     ======================================================================== */
  var allProducts = [];

  function getInitialMood() {
    var param = new URLSearchParams(window.location.search).get("mood");
    if (!param) return "all";
    param = param.toLowerCase();
    for (var i = 0; i < MOODS.length; i++) {
      if (MOODS[i].key === param) return param;
    }
    return "all";
  }

  function buildOrderUrl(product) {
    var itemName = product.name + (product.size ? " " + product.size : "");
    return (
      "order.html?item=" +
      encodeURIComponent(itemName) +
      "&price=" +
      encodeURIComponent(product.price)
    );
  }

  function buildCard(product) {
    var card = el("article", "product-card");
    card.setAttribute("data-mood", product.mood);

    var media = el("div", "product-card__media");
    var img = el("img");
    img.src = product.image;
    img.alt = product.name;
    img.loading = "lazy";
    media.appendChild(img);

    var mood = el("p", "product-card__mood");
    mood.appendChild(el("span", "mood-dot"));
    mood.appendChild(document.createTextNode(moodLabel(product.mood)));

    var name = el("h3", "product-card__name", product.name);

    var sizeText = product.size
      ? product.size
      : product.type === "rollon"
      ? "โรลออน"
      : "";
    var meta = el("p", "product-card__meta", sizeText);

    var desc = el("p", "product-card__desc", product.description || "");
    var price = el("p", "product-card__price", formatPrice(product.price));

    var btn = el("a", "btn btn--block", "สั่งซื้อ");
    btn.href = buildOrderUrl(product);

    card.appendChild(media);
    card.appendChild(mood);
    card.appendChild(name);
    card.appendChild(meta);
    card.appendChild(desc);
    card.appendChild(price);
    card.appendChild(btn);
    return card;
  }

  function renderProducts(moodKey) {
    var list = $("#product-list");
    if (!list) return;
    list.innerHTML = "";

    var items = allProducts.filter(function (p) {
      return moodKey === "all" || p.mood === moodKey;
    });

    if (items.length === 0) {
      list.appendChild(el("p", null, "ยังไม่มีสินค้าในหมวดนี้"));
      return;
    }

    var frag = document.createDocumentFragment();
    items.forEach(function (p) {
      frag.appendChild(buildCard(p));
    });
    list.appendChild(frag);
  }

  function setActiveFilter(moodKey) {
    var bar = $("#filter-bar");
    if (!bar) return;
    var buttons = bar.querySelectorAll(".filter-btn");
    buttons.forEach(function (b) {
      var active = b.getAttribute("data-mood") === moodKey;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function buildFilterBar(initialMood) {
    var bar = $("#filter-bar");
    if (!bar) return;
    bar.innerHTML = "";

    MOODS.forEach(function (m) {
      var b = el("button", "filter-btn", m.label);
      b.type = "button";
      b.setAttribute("data-mood", m.key);
      b.addEventListener("click", function () {
        setActiveFilter(m.key);
        renderProducts(m.key);

        // อัปเดต URL (ไม่รีโหลดหน้า) เพื่อให้แชร์ลิงก์ที่กรองแล้วได้
        var url = new URL(window.location.href);
        if (m.key === "all") url.searchParams.delete("mood");
        else url.searchParams.set("mood", m.key);
        history.replaceState(null, "", url);
      });
      bar.appendChild(b);
    });

    setActiveFilter(initialMood);
  }

  function initProductPage() {
    var list = $("#product-list");
    if (!list) return;

    var initialMood = getInitialMood();
    buildFilterBar(initialMood);

    fetch(PRODUCTS_URL)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        allProducts = data;
        renderProducts(initialMood);
      })
      .catch(function (err) {
        console.error(err);
        list.innerHTML = "";
        list.appendChild(
          el("p", null, "ไม่สามารถโหลดข้อมูลสินค้าได้ กรุณาลองใหม่อีกครั้ง")
        );
      });
  }

  /* ========================================================================
     2) หน้า order.html — เติมฟอร์มจาก URL + ส่งออเดอร์
     ======================================================================== */
  function initOrderPage() {
    var form = $("#orderForm");
    if (!form) return;

    // อ่านค่า item และ price จาก URL แล้วเติมลงฟอร์มทันที
    var params = new URLSearchParams(window.location.search);
    var item = params.get("item");
    var price = params.get("price");

    var itemsInput = $("#items");
    var totalInput = $("#total");

    if (itemsInput && item) itemsInput.value = item;
    if (totalInput && price) totalInput.value = price;

    form.addEventListener("submit", function (e) {
      e.preventDefault();

      var payload = {
        customerName: $("#customerName").value.trim(),
        contact: $("#contact").value.trim(),
        items: $("#items").value.trim(),
        total: $("#total").value.trim(),
        note: $("#note") ? $("#note").value.trim() : ""
      };

      var submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      fetch(ORDER_ENDPOINT, {
        method: "POST",
        body: JSON.stringify(payload)
      })
        .then(() => {
          window.location.href = "thankyou.html";
        })
        .catch((error) => {
          console.error(error);
          alert("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  /* ========================================================================
     3) หน้า admin.html — ตารางออเดอร์จาก Google Sheets (CSV)
     ======================================================================== */

  // Parser CSV เขียนเอง: รองรับเครื่องหมายคำพูด, "" (escape), คอมม่าและขึ้นบรรทัดใหม่ในช่อง, CRLF
  function parseCSV(text) {
    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;
    var i = 0;

    // ตัด BOM ถ้ามี
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);

    while (i < text.length) {
      var ch = text[i];

      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i += 2;
            continue;
          }
          inQuotes = false;
          i++;
          continue;
        }
        field += ch;
        i++;
        continue;
      }

      if (ch === '"') {
        inQuotes = true;
        i++;
      } else if (ch === ",") {
        row.push(field);
        field = "";
        i++;
      } else if (ch === "\r") {
        if (text[i + 1] === "\n") i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (ch === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else {
        field += ch;
        i++;
      }
    }

    // แถวสุดท้ายที่ไม่มี newline ปิดท้าย
    if (field !== "" || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    return rows;
  }

  function isEmptyRow(row) {
    return row.every(function (cell) {
      return String(cell).trim() === "";
    });
  }

  function initAdminPage() {
    var tbody = $("#ordersTable tbody");
    if (!tbody) return;

    var COLS = 6;

    function showMessage(text) {
      tbody.innerHTML = "";
      var tr = el("tr");
      var td = el("td", null, text);
      td.colSpan = COLS;
      td.style.textAlign = "center";
      tr.appendChild(td);
      tbody.appendChild(tr);
    }

    showMessage("กำลังโหลดข้อมูล...");

    fetch(ORDERS_CSV_URL)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then(function (text) {
        var rows = parseCSV(text).filter(function (r) {
          return !isEmptyRow(r);
        });

        // แถวแรกคือหัวตาราง
        rows.shift();

        if (rows.length === 0) {
          showMessage("ยังไม่มีออเดอร์");
          return;
        }

        // ชีตเพิ่มแถวใหม่ต่อท้ายเสมอ → กลับลำดับให้รายการล่าสุดขึ้นก่อน
        rows.reverse();

        tbody.innerHTML = "";
        var frag = document.createDocumentFragment();

        rows.forEach(function (r) {
          // คอลัมน์: วันเวลา, ชื่อลูกค้า, เบอร์โทร/Line, รายการสินค้า, จำนวนเงินรวม, หมายเหตุ
          var tr = el("tr");
          for (var c = 0; c < COLS; c++) {
            tr.appendChild(el("td", null, r[c] !== undefined ? r[c] : ""));
          }
          frag.appendChild(tr);
        });

        tbody.appendChild(frag);
      })
      .catch(function (err) {
        console.error(err);
        showMessage("ไม่สามารถโหลดข้อมูลออเดอร์ได้ กรุณาลองใหม่อีกครั้ง");
      });
  }

  /* ------------------------------------------------------------------------
     Init: ทำงานเฉพาะหน้าที่มี element นั้นๆ
     ------------------------------------------------------------------------ */
  function init() {
    initProductPage();
    initOrderPage();
    initAdminPage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
