(function () {
  var LATEST_PAGE = "https://github.com/SV43/Fluvon-Player/releases/latest";
  var LATEST_API = "https://api.github.com/repos/SV43/Fluvon-Player/releases/latest";
  var RELEASES_API = "https://api.github.com/repos/SV43/Fluvon-Player/releases";
  var PAGE_SIZE = 100;
  var POLL_MS = 20000;
  var GROUPS = ["android", "tv", "windows", "macos"];

  var statusEl = document.getElementById("dl-status");
  var titleEl = document.querySelector("[data-download-title]");
  var totalEl = document.querySelector("[data-count-total]");
  var versionNodes = document.querySelectorAll("[data-version-label]");
  var releasePage = document.querySelector("[data-release-page]");

  var counts = { android: 0, tv: 0, windows: 0, macos: 0 };
  var files = [];
  var hasGoodCounts = false;
  var pollTimer = 0;
  var jsonCache = {};

  function cleanVersion(tag) {
    return String(tag || "").replace(/^v/i, "").trim();
  }

  function plural(n, one, few, many) {
    var n10 = n % 10;
    var n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function downloadsWord(n) {
    return n + " " + plural(n, "скачивание", "скачивания", "скачиваний");
  }

  function findAsset(assets, matchers) {
    var names = assets.map(function (asset) {
      return {
        name: asset.name || "",
        url: asset.browser_download_url || asset.url || "",
        count: asset.download_count || asset.count || 0
      };
    });
    for (var i = 0; i < matchers.length; i += 1) {
      var found = names.find(matchers[i]);
      if (found && found.url) return found;
    }
    return null;
  }

  function universalApk(prefix) {
    return function (asset) {
      var name = asset.name.toLowerCase();
      return name.endsWith(prefix + ".apk") &&
        name.indexOf("-arm") === -1 &&
        name.indexOf("-x64") === -1 &&
        name.indexOf("-x86") === -1;
    };
  }

  var picks = {
    android: [universalApk("android-mobile")],
    tv: [universalApk("android-tv")],
    windows: [
      function (asset) { return /windows\.exe$/i.test(asset.name); },
      function (asset) { return /\.exe$/i.test(asset.name); }
    ],
    "windows-zip": [
      function (asset) { return /windows\.zip$/i.test(asset.name); }
    ],
    macos: [
      function (asset) { return /macos\.dmg$/i.test(asset.name); },
      function (asset) { return /\.dmg$/i.test(asset.name); }
    ],
    "macos-zip": [
      function (asset) { return /macos\.zip$/i.test(asset.name); }
    ]
  };

  function platformOf(name) {
    var n = String(name || "").toLowerCase();
    if (n.indexOf("android-tv") !== -1) return "tv";
    if (n.indexOf("android-mobile") !== -1) return "android";
    if (n.indexOf("windows") !== -1) return "windows";
    if (n.indexOf("macos") !== -1) return "macos";
    return "";
  }

  function emptyCounts() {
    return { android: 0, tv: 0, windows: 0, macos: 0 };
  }

  function totalOf(sums) {
    return GROUPS.reduce(function (acc, group) {
      return acc + (sums[group] || 0);
    }, 0);
  }

  function sumPublished(releases) {
    var sums = emptyCounts();
    (releases || []).forEach(function (release) {
      if (!release || release.draft) return;
      var assets = Array.isArray(release.assets) ? release.assets : [];
      assets.forEach(function (asset) {
        var group = platformOf(asset.name);
        if (!group) return;
        sums[group] += asset.download_count || 0;
      });
    });
    return sums;
  }

  function setVersion(version) {
    if (!version) return;
    versionNodes.forEach(function (node) {
      node.textContent = "Fluvon " + version;
    });
    if (titleEl) titleEl.textContent = "Скачать Fluvon " + version;
  }

  function applyLink(key, asset) {
    var link = document.querySelector('[data-dl="' + key + '"]');
    if (!link || !asset) return;
    link.href = asset.url;
  }

  function renderTotal() {
    if (!totalEl) return;
    totalEl.hidden = false;
    totalEl.textContent = "Скачиваний: " + totalOf(counts);
  }

  function renderCounts(bumpedGroup) {
    GROUPS.forEach(function (group) {
      var node = document.querySelector('[data-count-platform="' + group + '"]');
      if (!node) return;
      node.hidden = false;
      node.textContent = downloadsWord(counts[group] || 0);
      node.classList.toggle("is-bump", bumpedGroup === group);
    });
    renderTotal();
  }

  function renderCountsUnavailable() {
    document.querySelectorAll("[data-count-platform]").forEach(function (node) {
      node.hidden = false;
      node.textContent = "—";
      node.classList.remove("is-bump");
    });
    if (totalEl) {
      totalEl.hidden = false;
      totalEl.textContent = "Скачиваний: —";
    }
  }

  function ingest(release, releases, bumpedGroup) {
    var assets = Array.isArray(release.assets) ? release.assets : [];
    files = assets.map(function (asset) {
      return {
        name: asset.name || "",
        url: asset.browser_download_url || "",
        count: asset.download_count || 0
      };
    }).filter(function (file) { return file.name; });

    var sums = sumPublished(releases);
    GROUPS.forEach(function (group) {
      counts[group] = Math.max(counts[group] || 0, sums[group] || 0);
    });
    hasGoodCounts = true;

    var version = cleanVersion(release.tag_name || release.name);
    setVersion(version);
    Object.keys(picks).forEach(function (key) {
      applyLink(key, findAsset(assets, picks[key]));
    });
    if (release.html_url && releasePage) releasePage.href = release.html_url;
    if (!files.length) {
      renderCounts(bumpedGroup);
      if (statusEl) statusEl.textContent = "В последнем релизе пока нет файлов для скачивания.";
      return;
    }
    renderCounts(bumpedGroup);
    if (statusEl) {
      statusEl.textContent = version
        ? "Последняя версия: " + version + ". Файлы скачиваются с публичной страницы релизов."
        : "Файлы скачиваются с публичной страницы последнего релиза.";
    }
  }

  function fallback(message) {
    document.querySelectorAll("[data-dl]").forEach(function (link) {
      link.href = LATEST_PAGE;
    });
    if (releasePage) releasePage.href = LATEST_PAGE;
    if (hasGoodCounts) {
      renderCounts();
    } else {
      renderCountsUnavailable();
    }
    if (statusEl) statusEl.textContent = message;
  }

  function fetchJson(url) {
    var cached = jsonCache[url];
    var headers = { Accept: "application/vnd.github+json" };
    if (cached && cached.etag) headers["If-None-Match"] = cached.etag;
    return fetch(url, {
      headers: headers,
      cache: "no-store"
    }).then(function (response) {
      if (response.status === 304 && cached) return cached.data;
      if (!response.ok) throw new Error("release");
      var etag = response.headers.get("ETag");
      return response.json().then(function (data) {
        jsonCache[url] = { etag: etag, data: data };
        return data;
      });
    });
  }

  function fetchAllReleases() {
    var all = [];
    function next(page) {
      var url = RELEASES_API + "?per_page=" + PAGE_SIZE + "&page=" + page;
      return fetchJson(url).then(function (chunk) {
        if (!Array.isArray(chunk)) throw new Error("release");
        all = all.concat(chunk);
        if (chunk.length < PAGE_SIZE) return all;
        return next(page + 1);
      });
    }
    return next(1);
  }

  function load(bumpedGroup) {
    return Promise.all([
      fetchJson(LATEST_API),
      fetchAllReleases()
    ]).then(function (pair) {
      ingest(pair[0], pair[1], bumpedGroup);
    });
  }

  function fileFromLink(link) {
    var key = link.getAttribute("data-dl");
    if (!key) return null;
    return findAsset(files, picks[key] || []);
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest("[data-dl]");
    if (!link) return;
    var file = fileFromLink(link);
    if (!file) return;
    var group = platformOf(file.name);
    if (!group) return;
    counts[group] = (counts[group] || 0) + 1;
    renderCounts(group);
    window.setTimeout(function () {
      refresh(group);
    }, 1500);
  });

  function refresh(bumpedGroup) {
    return load(bumpedGroup).catch(function () {
      if (hasGoodCounts) {
        renderCounts();
        return;
      }
      fallback("Не удалось загрузить список файлов. Кнопки ведут на страницу последнего релиза GitHub.");
    });
  }

  refresh();

  pollTimer = window.setInterval(function () {
    if (document.hidden) return;
    refresh();
  }, POLL_MS);

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") refresh();
  });

  window.addEventListener("beforeunload", function () {
    if (pollTimer) window.clearInterval(pollTimer);
  });
})();
