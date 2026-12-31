# Fluvon — витрина сайта

Живая страница: [https://sv43.github.io/](https://sv43.github.io/).

Исходники лежат в публичном репозитории [SV43/SV43.github.io](https://github.com/SV43/SV43.github.io). GitHub Pages собирается с ветки `main`, папка `/` (корень).

Сборки Fluvon живут в публичном репозитории [SV43/Fluvon-Player](https://github.com/SV43/Fluvon-Player). Приватный `FluvonPlayer` на сайт не ссылается.

## Что лежит в корне

- `index.html` — страница для зрителя: Кинотеатр, LIVE ТВ, плеер и скачивание
- `css/` — стили витрины и просмотра кадров
- `js/` — увеличение картинок и ссылки на последний релиз
- `assets/` — иконки и настоящие скриншоты приложения
- `_preview/` — макеты согласования, на живой странице не используются

Платформы на витрине: Android, Android TV, Windows, macOS.

## Локальный просмотр

Из этой папки:

```bash
python -m http.server 8766
```

Откройте [http://127.0.0.1:8766/](http://127.0.0.1:8766/).

Кнопки скачивания читают последний релиз через `https://api.github.com/repos/SV43/Fluvon-Player/releases/latest`. Если GitHub API недоступен, ссылки ведут на [страницу последнего релиза](https://github.com/SV43/Fluvon-Player/releases/latest).

## Публикация

Страница уже на GitHub Pages: ветка `main`, корень репозитория. Каталог `_preview/` в `.gitignore` и на живой сайт не попадает. После пуша в `main` GitHub обновляет [https://sv43.github.io/](https://sv43.github.io/).
