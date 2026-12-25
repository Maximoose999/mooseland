(function () {
  var APP_ID = "6b2dafa22609efae29119015";
  var API = "https://base44.app/api/apps/" + APP_ID + "/entities/BlogEntry?limit=200";

  var list = document.querySelector("[data-entries]");
  if (!list) return;

  var section = list.getAttribute("data-section");
  var variant = section === "politics" ? "stone" : "parchment";
  var reader = null;

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var MONTHS_LONG = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  function dateParts(value) {
    if (!value) return null;
    var iso = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!iso) return null;
    return { year: Number(iso[1]), month: Number(iso[2]), day: Number(iso[3]) };
  }

  function shortDate(value) {
    var d = dateParts(value);
    return d ? MONTHS[d.month - 1] + " " + d.day + ", " + d.year : "";
  }

  function longDate(value) {
    var d = dateParts(value);
    return d ? MONTHS_LONG[d.month - 1] + " " + d.day + ", " + d.year : "";
  }

  function mine(items) {
    return items
      .filter(function (entry) {
        return entry && entry.section === section;
      })
      .sort(function (a, b) {
        return (a.order || 0) - (b.order || 0);
      });
  }

  function openReader(entry) {
    if (!reader) {
      reader = document.createElement("dialog");
      reader.className = "reader";
      reader.innerHTML =
        '<button type="button" class="reader__close" aria-label="Close">&#10005;</button>' +
        '<p class="reader__section"></p>' +
        '<h2 class="reader__title"></h2>' +
        '<p class="reader__date"></p>' +
        '<div class="reader__body"></div>';
      reader.querySelector(".reader__close").addEventListener("click", function () {
        reader.close();
      });
      reader.addEventListener("click", function (event) {
        if (event.target === reader) reader.close();
      });
      document.body.appendChild(reader);
    }

    reader.querySelector(".reader__section").textContent = section;
    reader.querySelector(".reader__title").textContent = entry.title || "";
    reader.querySelector(".reader__date").textContent = longDate(entry.created_date);
    reader.querySelector(".reader__body").textContent = entry.body || "";
    reader.showModal();
  }

  function card(entry) {
    var wrap = document.createElement("div");
    wrap.className = "entry-wrap";

    var button = document.createElement("button");
    button.type = "button";
    button.className = "entry entry--" + variant;
    button.addEventListener("click", function () {
      openReader(entry);
    });

    var head = document.createElement("div");
    head.className = "entry__head";

    var title = document.createElement("h2");
    title.className = "entry__title";
    title.textContent = entry.title || "";

    var date = document.createElement("span");
    date.className = "entry__date";
    date.textContent = shortDate(entry.created_date);

    head.appendChild(title);
    head.appendChild(date);
    button.appendChild(head);

    if (entry.body) {
      var excerpt = document.createElement("p");
      excerpt.className = "entry__excerpt";
      excerpt.textContent = entry.body;
      button.appendChild(excerpt);
    }

    wrap.appendChild(button);
    return wrap;
  }

  function render(items) {
    var entries = mine(items);
    list.innerHTML = "";
    if (!entries.length) {
      var empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "Nothing here yet.";
      list.appendChild(empty);
      return;
    }
    entries.forEach(function (entry, index) {
      var node = card(entry);
      node.style.animationDelay = Math.min(index, 6) * 0.06 + "s";
      list.appendChild(node);
    });
  }

  function readSnapshot() {
    return fetch("entries.json", { cache: "no-store" })
      .then(function (response) {
        return response.ok ? response.json() : [];
      })
      .catch(function () {
        return [];
      });
  }

  fetch(API, { headers: { accept: "application/json" } })
    .then(function (response) {
      if (!response.ok) throw new Error("unavailable");
      return response.json();
    })
    .then(function (payload) {
      var items = Array.isArray(payload) ? payload : (payload.items || payload.data || []);
      if (!items.length) throw new Error("empty");
      return items;
    })
    .catch(readSnapshot)
    .then(render)
    .catch(function () {
      render([]);
    });
})();