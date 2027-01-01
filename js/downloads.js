(function () {
  var LATEST_PAGE = "https://github.com/SV43/Fluvon-Player/releases/latest";
  var API_URL = "https://api.github.com/repos/SV43/Fluvon-Player/releases/latest";
  var POLL_MS = 20000;

  var statusEl = document.getElementById("dl-status");
  var titleEl = document.querySelector("[data-download-title]");
  var versionNodes = document.querySelectorAll("[data-version-label]");
  var releasePage = document.querySelector("[data-release-page]");

  var counts = {};
  var files = [];
  var pollTimer = 0;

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

  function sumGroup(group) {
    return files.reduce(function (acc, file) {
      return platformOf(file.name) === group ? acc + (counts[file.name] || 0) : acc;
    }, 0);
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

  function renderCounts(bumpedGroup) {
    ["android", "tv", "windows", "macos"].forEach(function (group) {
      var node = document.querySelector('[data-count-platform="' + group + '"]');
      if (!node) return;
      node.hidden = false;
      node.textContent = downloadsWord(sumGroup(group));
      node.classList.toggle("is-bump", bumpedGroup === group);
    });
  }

  function renderCountsUnavailable() {
    document.querySelectorAll("[data-count-platform]").forEach(function (node) {
      node.hidden = false;
      node.textContent = "—";
      node.classList.remove("is-bump");
    });
  }

  function ingest(release, bumpedGroup) {
    var assets = Array.isArray(release.assets) ? release.assets : [];
    files = assets.map(function (asset) {
      return {
        name: asset.name || "",
        url: asset.browser_download_url || "",
        count: asset.download_count || 0
      };
    }).filter(function (file) { return file.name; });
    files.forEach(function (file) {
      counts[file.name] = Math.max(counts[file.name] || 0, file.count);
    });
    var version = cleanVersion(release.tag_name || release.name);
    setVersion(version);
    Object.keys(picks).forEach(function (key) {
      applyLink(key, findAsset(assets, picks[key]));
    });
    if (release.html_url && releasePage) releasePage.href = release.html_url;
    if (!files.length) {
      renderCountsUnavailable();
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
    renderCountsUnavailable();
    if (statusEl) statusEl.textContent = message;
  }

  function load(bumpedGroup) {
    return fetch(API_URL, {
      headers: { Accept: "application/vnd.github+json" }
    })
      .then(function (response) {
        if (!response.ok) throw new Error("release");
        return response.json();
      })
      .then(function (release) {
        ingest(release, bumpedGroup);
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
    counts[file.name] = (counts[file.name] || 0) + 1;
    renderCounts(platformOf(file.name));
    window.setTimeout(function () {
      load(platformOf(file.name)).catch(function () {});
    }, 1500);
  });

  load()
    .catch(function () {
      fallback("Не удалось загрузить список файлов. Кнопки ведут на страницу последнего релиза GitHub.");
    });

  pollTimer = window.setInterval(function () {
    load().catch(function () {});
  }, POLL_MS);

  window.addEventListener("beforeunload", function () {
    if (pollTimer) window.clearInterval(pollTimer);
  });
})();
