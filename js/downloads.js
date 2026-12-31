(function () {
  var LATEST_PAGE = "https://github.com/SV43/Fluvon-Player/releases/latest";
  var API_URL = "https://api.github.com/repos/SV43/Fluvon-Player/releases/latest";

  var statusEl = document.getElementById("dl-status");
  var titleEl = document.querySelector("[data-download-title]");
  var versionNodes = document.querySelectorAll("[data-version-label]");
  var releasePage = document.querySelector("[data-release-page]");

  function cleanVersion(tag) {
    return String(tag || "").replace(/^v/i, "").trim();
  }

  function findAsset(assets, matchers) {
    var names = assets.map(function (asset) {
      return { name: asset.name || "", url: asset.browser_download_url || "" };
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
    var fileEl = document.querySelector('[data-dl-file="' + key + '"]');
    if (fileEl) {
      fileEl.hidden = false;
      fileEl.textContent = asset.name;
    }
  }

  function fallback(message) {
    document.querySelectorAll("[data-dl]").forEach(function (link) {
      link.href = LATEST_PAGE;
    });
    if (releasePage) releasePage.href = LATEST_PAGE;
    if (statusEl) statusEl.textContent = message;
  }

  fetch(API_URL, {
    headers: { Accept: "application/vnd.github+json" }
  })
    .then(function (response) {
      if (!response.ok) throw new Error("release");
      return response.json();
    })
    .then(function (release) {
      var assets = Array.isArray(release.assets) ? release.assets : [];
      var version = cleanVersion(release.tag_name || release.name);
      setVersion(version);
      Object.keys(picks).forEach(function (key) {
        applyLink(key, findAsset(assets, picks[key]));
      });
      if (release.html_url && releasePage) releasePage.href = release.html_url;
      if (statusEl) {
        statusEl.textContent = version
          ? "Последняя версия: " + version + ". Файлы скачиваются с публичной страницы релизов."
          : "Файлы скачиваются с публичной страницы последнего релиза.";
      }
    })
    .catch(function () {
      fallback("Не удалось загрузить список файлов. Кнопки ведут на страницу последнего релиза GitHub.");
    });
})();
