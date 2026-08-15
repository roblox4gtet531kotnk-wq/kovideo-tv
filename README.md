# KoVideo TV 1.1.0

Видеосервис для старых Samsung TV с Firebase, отдельной HTML-публикацией, SVG-интерфейсом и обновлениями через GitHub.

## Возможности

- Samsung Tizen TV 2015–2018 и Samsung Orsay 2012–2014;
- главная, рекомендации, поиск и профили авторов;
- видеоплеер, история, лайки, комментарии и подписки;
- управление пультом;
- отдельный `publisher.html`;
- сильное сжатие видео в браузере через FFmpeg WebAssembly;
- автоматическая SVG-обложка;
- загрузка MP4 и SVG в Firebase Storage;
- публикация карточки в Realtime Database;
- временный режим без входа и регистрации;
- проверка обновлений через GitHub и переход на свежую GitHub Pages-версию.

В интерфейсе нет эмодзи: иконки и декоративные изображения выполнены в SVG.

## Текущий Firebase

```text
Realtime Database:
https://kovideo-default-rtdb.europe-west1.firebasedatabase.app

Предполагаемый Storage bucket:
kovideo.firebasestorage.app
```

Realtime Database уже доступна для публичного чтения и записи. Проверочная запись была успешно создана и удалена.

Storage пока отвечает `404 Not Found`. В Firebase Console необходимо открыть **Storage**, нажать **Get started** и завершить создание bucket. После создания проверьте его точное имя в настройках Firebase.

## Публичный режим без авторизации

Телевизионное приложение использует:

```js
authMode: "none"
```

Для каждого телевизора локально генерируется идентификатор устройства. Firebase Authentication не вызывается.

Правила для текущего прототипа находятся в:

```text
firebase/database.rules.json
firebase/storage.rules
```

Установить их можно через Firebase CLI:

```bash
cd firebase
firebase login
firebase use --add
firebase deploy --only database,storage
```

Публичный режим небезопасен. Любой человек, знающий URL Firebase, сможет изменять публикации и расходовать квоту Storage. Подробности находятся в `SECURITY_PUBLIC_MODE.md`.

## Публикация через отдельный HTML-файл

Запустите проект:

```bash
cd kovideo-tv
python3 -m http.server 8090 --bind 0.0.0.0
```

Откройте:

```text
http://localhost:8090/publisher.html
```

Вход, email, пароль и Web API Key не требуются.

Порядок публикации:

1. проверьте URL Realtime Database и имя Storage bucket;
2. нажмите **Проверить Firebase**;
3. создайте автора;
4. выберите исходное видео;
5. заполните название, категорию и описание;
6. нажмите **Сжать и опубликовать**.

Параметры сильного сжатия:

- MP4 H.264 Main;
- 1280×720;
- 25 кадров/с;
- CRF 31;
- максимальный видеобитрейт около 1,8 Мбит/с;
- AAC 80 Кбит/с;
- `faststart` для быстрого начала воспроизведения.

Модуль FFmpeg загружается с CDN при первом запуске. Большие видео требуют много оперативной памяти компьютера.

## GitHub и автоматические обновления

Проект подготовлен для публичного репозитория:

```text
https://github.com/roblox4gtet531kotnk-wq/kovideo-tv
```

Манифест обновлений:

```text
version.json
```

Телевизионное приложение проверяет:

```text
https://raw.githubusercontent.com/roblox4gtet531kotnk-wq/kovideo-tv/main/version.json
```

Если версия в манифесте новее локальной, приложение автоматически открывает свежую веб-версию:

```text
https://roblox4gtet531kotnk-wq.github.io/kovideo-tv/
```

Это обновляет HTML, CSS и JavaScript без ручной переустановки пакета. Для системных изменений `config.xml`, разрешений Tizen или нативной оболочки всё равно потребуется новый подписанный пакет.

### GitHub Actions

`.github/workflows/pages.yml`:

- публикует папку `app/` в GitHub Pages после push в `main`;
- обеспечивает веб-обновление телевизионного интерфейса.

`.github/workflows/release.yml`:

- запускается по тегу `v*`;
- проверяет ES5;
- собирает Tizen и Orsay;
- создаёт GitHub Release;
- прикрепляет `.wgt`, `.zip` и `publisher.html`.

Tizen-пакет в GitHub Release остаётся неподписанным. Для установки его нужно подписать Samsung Certificate Profile.

### Выпуск новой версии

```bash
python3 scripts/set_version.py 1.2.0
python3 scripts/check_es5.py
python3 scripts/build_packages.py
git add .
git commit -m "Release 1.2.0"
git push
git tag v1.2.0
git push origin v1.2.0
```

После push GitHub Pages обновится. После тега workflow создаст Release.

## Локальный просмотр телевизионного интерфейса

```bash
cd app
python3 -m http.server 8080 --bind 0.0.0.0
```

Управление в браузере: стрелки, Enter и Escape.

## Сборка Samsung-пакетов

```bash
python3 scripts/check_es5.py
python3 scripts/build_packages.py
```

Результат:

```text
release/tizen-project/
release/KoVideo-tizen-UNSIGNED.wgt
release/orsay-widget/
release/KoVideo-orsay.zip
release/publisher.html
release/widgetlist.xml
```

## Ограничения

- Часть Orsay-прошивок не поддерживает современный TLS GitHub и Firebase.
- Переход на GitHub Pages обновляет веб-часть, но не может самостоятельно установить новый подписанный `.wgt`.
- Firebase Storage не создаёт адаптивный HLS/DASH.
- Перед публичным запуском необходимо вернуть безопасную авторизацию издателя.
