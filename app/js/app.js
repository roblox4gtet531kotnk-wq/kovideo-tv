/* KoVideo TV application — ES5 for Samsung Orsay and early Tizen. */
(function (window, document) {
  "use strict";

  var service = window.KoVideoService;
  var config = window.KOVIDEO_CONFIG || {};
  var data = null;
  var state = {
    route: "home",
    authorId: null,
    detailId: null,
    search: "",
    keyboardValue: "",
    keyboardVideoId: null,
    focus: null,
    activeLayer: "main",
    toastTimer: null,
    progressSavedAt: 0
  };
  var keys = {
    left: 37, up: 38, right: 39, down: 40, enter: 13,
    back: 10009, escape: 27, play: 415, pause: 19,
    playPause: 10252, rewind: 412, forward: 417, stop: 413, exit: 10182
  };
  var widgetAPI = null;

  function el(id) { return document.getElementById(id); }
  function hasClass(node, name) { return node && (" " + node.className + " ").indexOf(" " + name + " ") !== -1; }
  function addClass(node, name) { if (node && !hasClass(node, name)) { node.className += " " + name; } }
  function removeClass(node, name) { if (node) { node.className = (" " + node.className + " ").replace(" " + name + " ", " ").replace(/^\s+|\s+$/g, ""); } }
  function esc(value) {
    return String(value === null || typeof value === "undefined" ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function icon(name, className) {
    var paths = {
      play: '<path class="filled" d="M8 5v14l11-7z"/>',
      heart: '<path d="M12 21S3 16 3 9.5C3 6 7.4 4.2 12 8c4.6-3.8 9-2 9 1.5C21 16 12 21 12 21z"/>',
      comment: '<path d="M4 4h16v12H9l-5 4z"/><path d="M8 8h8M8 12h5"/>',
      close: '<path d="M6 6l12 12M18 6L6 18"/>',
      check: '<path d="M5 12l4 4L19 6"/>',
      search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
      history: '<path d="M4 9a9 9 0 1 1 1 8"/><path d="M4 4v5h5M12 7v6l4 2"/>',
      video: '<rect x="3" y="5" width="18" height="14" rx="2"/><path class="filled" d="M10 9v6l5-3z"/>',
      arrowBack: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
      pause: '<path class="filled" d="M7 5h4v14H7zM14 5h4v14h-4z"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>'
    };
    return '<svg class="' + esc(className || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (paths[name] || paths.video) + '</svg>';
  }
  function verified() { return icon("check", "verified-icon"); }
  function values(obj) {
    var out = [], key;
    obj = obj || {};
    for (key in obj) { if (obj.hasOwnProperty(key) && obj[key]) { out.push(obj[key]); } }
    return out;
  }
  function objectSize(obj) {
    var n = 0, key;
    obj = obj || {};
    for (key in obj) { if (obj.hasOwnProperty(key) && obj[key]) { n += 1; } }
    return n;
  }
  function videoList() { return values(data.videos); }
  function currentUid() { return data.user.uid; }
  function author(video) { return data.authors[video.authorId] || { id: video.authorId, name: "Автор", avatar: "А", subscribers: 0 }; }
  function formatNumber(number) {
    number = parseInt(number || 0, 10);
    if (number >= 1000000) { return (Math.round(number / 100000) / 10) + " млн"; }
    if (number >= 1000) { return Math.round(number / 1000) + " тыс."; }
    return String(number);
  }
  function formatTime(seconds) {
    seconds = Math.max(0, Math.floor(seconds || 0));
    var minutes = Math.floor(seconds / 60);
    var rest = seconds % 60;
    return minutes + ":" + (rest < 10 ? "0" : "") + rest;
  }
  function daysAgo(timestamp) {
    var days = Math.max(0, Math.floor((new Date().getTime() - parseInt(timestamp || 0, 10)) / 86400000));
    if (days === 0) { return "сегодня"; }
    if (days === 1) { return "вчера"; }
    if (days < 5) { return days + " дня назад"; }
    if (days < 30) { return days + " дней назад"; }
    return Math.max(1, Math.floor(days / 30)) + " мес. назад";
  }
  function sortPublished(a, b) { return parseInt(b.publishedAt || 0, 10) - parseInt(a.publishedAt || 0, 10); }

  function setupPlatform() {
    try {
      if (window.tizen && window.tizen.tvinputdevice) {
        var names = ["MediaPlay", "MediaPause", "MediaPlayPause", "MediaRewind", "MediaFastForward", "MediaStop", "Exit"];
        var i;
        for (i = 0; i < names.length; i += 1) {
          try { window.tizen.tvinputdevice.registerKey(names[i]); } catch (ignoreKey) {}
        }
      }
    } catch (ignoreTizen) {}

    try {
      if (window.Common && window.Common.API) {
        widgetAPI = new window.Common.API.Widget();
        var tvKeys = new window.Common.API.TVKeyValue();
        keys.left = tvKeys.KEY_LEFT || keys.left;
        keys.up = tvKeys.KEY_UP || keys.up;
        keys.right = tvKeys.KEY_RIGHT || keys.right;
        keys.down = tvKeys.KEY_DOWN || keys.down;
        keys.enter = tvKeys.KEY_ENTER || keys.enter;
        keys.back = tvKeys.KEY_RETURN || keys.back;
        keys.exit = tvKeys.KEY_EXIT || keys.exit;
        keys.play = tvKeys.KEY_PLAY || keys.play;
        keys.pause = tvKeys.KEY_PAUSE || keys.pause;
        keys.stop = tvKeys.KEY_STOP || keys.stop;
        keys.rewind = tvKeys.KEY_REWIND || keys.rewind;
        keys.forward = tvKeys.KEY_FF || keys.forward;
        widgetAPI.sendReadyEvent();
      }
    } catch (ignoreOrsay) {}
  }

  function exitApplication() {
    try {
      if (widgetAPI) { widgetAPI.sendExitEvent(); return; }
      if (window.tizen && window.tizen.application) { window.tizen.application.getCurrentApplication().exit(); return; }
    } catch (ignore) {}
    toast("На телевизоре здесь произойдёт выход из приложения");
  }

  function toast(message) {
    var node = el("toast");
    node.innerHTML = esc(message);
    addClass(node, "show");
    if (state.toastTimer) { window.clearTimeout(state.toastTimer); }
    state.toastTimer = window.setTimeout(function () { removeClass(node, "show"); }, 2500);
  }

  function setClock() {
    var date = new Date();
    var hours = date.getHours(), minutes = date.getMinutes();
    el("clock").innerHTML = (hours < 10 ? "0" : "") + hours + ":" + (minutes < 10 ? "0" : "") + minutes;
    el("page-eyebrow").innerHTML = hours < 6 ? "ДОБРОЙ НОЧИ" : hours < 12 ? "ДОБРОЕ УТРО" : hours < 18 ? "ДОБРЫЙ ДЕНЬ" : "ДОБРЫЙ ВЕЧЕР";
  }

  function card(video) {
    var a = author(video);
    var history = (data.watchHistory[currentUid()] || {})[video.id];
    var progress = history && video.duration ? Math.min(100, Math.round((history.position / video.duration) * 100)) : 0;
    return '<button class="video-card focusable" data-action="detail" data-video-id="' + esc(video.id) + '">' +
      '<div class="thumb tone-' + esc(video.tone || 1) + '">' +
        (video.thumbnailUrl ? '<img class="thumb-image" src="' + esc(video.thumbnailUrl) + '" alt="">' : '') +
        '<span class="thumb-play">' + icon("play") + '</span>' +
        '<span class="duration">' + esc(video.durationText || formatTime(video.duration)) + '</span>' +
        (progress > 0 ? '<i class="card-progress" style="width:' + progress + '%"></i>' : '') +
      '</div>' +
      '<div class="card-copy"><h3>' + esc(video.title) + '</h3><p><b>' + esc(a.name) + '</b> · ' + formatNumber(video.views) + ' просмотров</p></div>' +
    '</button>';
  }

  function rail(title, videos, note) {
    var html = '<section class="rail"><div class="rail-title"><h2>' + esc(title) + '</h2><span>' + esc(note || "") + '</span></div><div class="card-row">';
    var i;
    for (i = 0; i < videos.length; i += 1) { html += card(videos[i]); }
    return html + '</div></section>';
  }

  function grid(videos) {
    var html = '<div class="video-grid">', i;
    for (i = 0; i < videos.length; i += 1) { html += card(videos[i]); }
    return html + '</div>';
  }

  function empty(iconName, title, text) {
    return '<div class="empty-state"><div class="empty-icon">' + icon(iconName) + '</div><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p></div>';
  }

  function recommendations() {
    var list = videoList(), history = data.watchHistory[currentUid()] || {}, scores = {}, id, category, i;
    for (id in history) {
      if (history.hasOwnProperty(id) && data.videos[id]) {
        category = data.videos[id].category;
        scores[category] = (scores[category] || 0) + 1;
      }
    }
    list.sort(function (a, b) {
      var scoreA = (scores[a.category] || 0) * 10000000000000 + parseInt(a.views || 0, 10);
      var scoreB = (scores[b.category] || 0) * 10000000000000 + parseInt(b.views || 0, 10);
      return scoreB - scoreA;
    });
    return list;
  }

  function renderHome() {
    var list = videoList().sort(sortPublished);
    if (!list.length) {
      return '<div class="page-scroll"><div class="page-heading"><h1>KoVideo</h1><p>Реальная база подключена</p></div>' +
        empty("video", "Публикаций пока нет", "Добавьте первое видео через отдельную панель publisher.html.") + '</div>';
    }
    var featured = list[0], i;
    for (i = 0; i < list.length; i += 1) { if (list[i].featured) { featured = list[i]; break; } }
    var a = author(featured);
    var latest = list.slice(0, 6);
    var recommended = recommendations().slice(0, 6);
    return '<div class="page-scroll">' +
      '<section class="hero">' +
        '<div class="hero-art">' + (featured.thumbnailUrl ? '<img class="hero-image" src="' + esc(featured.thumbnailUrl) + '" alt="">' : '') + '</div><div class="hero-gradient"></div>' +
        '<div class="hero-copy"><div class="kicker">ВЫБОР KOVIDEO</div><h1>' + esc(featured.title) + '</h1>' +
        '<p>' + esc(featured.description) + '</p>' +
        '<div class="hero-meta"><b>' + esc(a.name) + '</b> ' + esc(featured.category) + ' · ' + formatNumber(featured.views) + ' просмотров</div>' +
        '<button class="action-button focusable" data-action="play" data-video-id="' + esc(featured.id) + '">' + icon("play") + ' Смотреть</button>' +
        '<button class="action-button secondary focusable" data-action="detail" data-video-id="' + esc(featured.id) + '">Подробнее</button></div>' +
      '</section>' + rail("Рекомендуем вам", recommended, "На основе истории") + rail("Новое на KoVideo", latest, "Обновляется каждый день") + '</div>';
  }

  var keyboardRows = ["АБВГДЕЖЗИЙ", "КЛМНОПРСТУ", "ФХЦЧШЩЪЫЬЭ", "ЮЯ0123456789"];
  function keyboardHtml(inline) {
    var html = '<div class="' + (inline ? 'keyboard-inline' : 'modal-keyboard') + '">', i, j, row;
    for (i = 0; i < keyboardRows.length; i += 1) {
      row = keyboardRows[i];
      html += '<div class="key-row">';
      for (j = 0; j < row.length; j += 1) {
        html += '<button class="key focusable" data-action="key-char" data-char="' + esc(row.charAt(j)) + '">' + esc(row.charAt(j)) + '</button>';
      }
      html += '</div>';
    }
    html += '<div class="key-row"><button class="key wide focusable" data-action="key-delete">Удалить</button>' +
      '<button class="key space focusable" data-action="key-space">Пробел</button>' +
      (inline ? '<button class="key wide accent focusable" data-action="clear-search">Очистить</button>' :
      '<button class="key wide focusable" data-action="keyboard-cancel">Отмена</button><button class="key wide accent focusable" data-action="keyboard-submit">Отправить</button>') +
      '</div></div>';
    return html;
  }

  function searchResults() {
    var query = state.search.toLowerCase().replace(/^\s+|\s+$/g, "");
    if (!query) { return videoList().sort(sortPublished).slice(0, 8); }
    return videoList().filter(function (video) {
      var a = author(video);
      return (video.title + " " + video.category + " " + a.name).toLowerCase().indexOf(query) !== -1;
    });
  }

  function renderSearch() {
    var results = searchResults();
    return '<div class="page-scroll"><div class="page-heading"><h1>Поиск</h1><p>Введите название, тему или имя автора с помощью пульта</p></div>' +
      '<div class="search-display"><span class="search-display-icon">' + icon("search") + '</span>' + (state.search ? esc(state.search) : '<span class="placeholder">Что хотите посмотреть?</span>') + '<i class="cursor"></i></div>' +
      keyboardHtml(true) + '<div class="result-line">' + (state.search ? 'Найдено: ' + results.length : 'Популярное сейчас') + '</div>' +
      (results.length ? grid(results) : empty("search", "Ничего не найдено", "Попробуйте изменить запрос или удалить несколько букв.")) + '</div>';
  }

  function authorCard(a) {
    return '<button class="author-card focusable" data-action="open-author" data-author-id="' + esc(a.id) + '">' +
      '<div class="author-avatar">' + esc(a.avatar || a.name.charAt(0)) + '</div><h3>' + esc(a.name) + (a.verified ? verified() : '') + '</h3><p>' + formatNumber(a.subscribers) + ' подписчиков</p></button>';
  }

  function renderSubscriptions() {
    var subs = data.subscriptions[currentUid()] || {}, authors = [], feed = [], id, i, video;
    for (id in subs) { if (subs.hasOwnProperty(id) && subs[id] && data.authors[id]) { authors.push(data.authors[id]); } }
    for (i = 0; i < videoList().length; i += 1) {
      video = videoList()[i];
      if (subs[video.authorId]) { feed.push(video); }
    }
    feed.sort(sortPublished);
    var html = '<div class="page-scroll"><div class="page-heading"><h1>Подписки</h1><p>Новые выпуски любимых авторов в одном месте</p></div>';
    if (!authors.length) { return html + empty("heart", "Подписок пока нет", "Откройте карточку видео и подпишитесь на интересного автора.") + '</div>'; }
    html += '<div class="author-row">';
    for (i = 0; i < authors.length; i += 1) { html += authorCard(authors[i]); }
    html += '</div><div class="rail-title"><h2>Новые выпуски</h2><span>' + feed.length + ' видео</span></div>' + grid(feed) + '</div>';
    return html;
  }

  function renderHistory() {
    var history = data.watchHistory[currentUid()] || {}, list = [], id;
    for (id in history) { if (history.hasOwnProperty(id) && data.videos[id]) { list.push(data.videos[id]); } }
    list.sort(function (a, b) { return history[b.id].watchedAt - history[a.id].watchedAt; });
    return '<div class="page-scroll"><div class="page-heading"><h1>История</h1><p>Продолжайте с того места, где остановились</p></div>' +
      (list.length ? grid(list) : empty("history", "История пуста", "Начните смотреть видео — прогресс появится здесь автоматически.")) + '</div>';
  }

  function renderProfile() {
    var likes = data.userLikes[currentUid()] || {}, liked = [], id;
    for (id in likes) { if (likes.hasOwnProperty(id) && data.videos[id]) { liked.push(data.videos[id]); } }
    var subsCount = objectSize(data.subscriptions[currentUid()]);
    var historyCount = objectSize(data.watchHistory[currentUid()]);
    return '<div class="page-scroll"><section class="profile-panel"><div class="big-avatar">' + esc(data.user.avatar || data.user.name.charAt(0)) + '</div>' +
      '<div class="profile-info"><h1>' + esc(data.user.name) + '</h1><p>Профиль зрителя KoVideo · синхронизация через Firebase</p>' +
      '<div class="stat"><b>' + subsCount + '</b><span>Подписки</span></div><div class="stat"><b>' + liked.length + '</b><span>Понравилось</span></div>' +
      '<div class="stat"><b>' + historyCount + '</b><span>Просмотрено</span></div></div><div class="profile-badge"><i></i>Профиль активен</div></section>' +
      '<section class="rail"><div class="rail-title"><h2>Понравившиеся видео</h2><span>' + liked.length + ' видео</span></div>' +
      (liked.length ? grid(liked) : empty("heart", "Список пока пуст", "Отмечайте понравившиеся видео — они сохранятся здесь.")) + '</section></div>';
  }

  function renderAuthor() {
    var a = data.authors[state.authorId], videos = [], list = videoList(), i;
    if (!a) { return renderHome(); }
    for (i = 0; i < list.length; i += 1) { if (list[i].authorId === a.id) { videos.push(list[i]); } }
    var subscribed = !!(data.subscriptions[currentUid()] || {})[a.id];
    return '<div class="page-scroll"><section class="profile-panel"><div class="big-avatar">' + esc(a.avatar || a.name.charAt(0)) + '</div>' +
      '<div class="profile-info"><h1>' + esc(a.name) + (a.verified ? verified() : '') + '</h1><p>Автор KoVideo · ' + formatNumber(a.subscribers) + ' подписчиков</p>' +
      '<button class="pill-button focusable ' + (subscribed ? 'is-selected' : '') + '" data-action="subscribe" data-author-id="' + esc(a.id) + '">' + (subscribed ? icon("check") + ' Вы подписаны' : 'Подписаться') + '</button></div></section>' +
      '<section class="rail"><div class="rail-title"><h2>Видео автора</h2><span>' + videos.length + ' выпусков</span></div>' + grid(videos.sort(sortPublished)) + '</section></div>';
  }

  function updateNav() {
    var items = el("main-nav").getElementsByTagName("button"), i, route;
    for (i = 0; i < items.length; i += 1) {
      route = items[i].getAttribute("data-route");
      if (route === state.route || (state.route === "author" && route === "subscriptions")) { addClass(items[i], "is-active"); }
      else { removeClass(items[i], "is-active"); }
    }
  }

  function render(preferredSelector) {
    var html;
    if (state.route === "search") { html = renderSearch(); }
    else if (state.route === "subscriptions") { html = renderSubscriptions(); }
    else if (state.route === "history") { html = renderHistory(); }
    else if (state.route === "profile") { html = renderProfile(); }
    else if (state.route === "author") { html = renderAuthor(); }
    else { html = renderHome(); }
    el("page").innerHTML = html;
    updateNav();
    window.setTimeout(function () {
      var target = preferredSelector ? document.querySelector(preferredSelector) : null;
      if (!target) { target = el("page").querySelector(".focusable"); }
      if (target) { setFocus(target); }
    }, 20);
  }

  function renderComments(videoId) {
    var comments = data.comments[videoId] || {}, list = [], id, html = "", i, c;
    for (id in comments) { if (comments.hasOwnProperty(id)) { list.push(comments[id]); } }
    list.sort(function (a, b) { return parseInt(b.createdAt || 0, 10) - parseInt(a.createdAt || 0, 10); });
    for (i = 0; i < Math.min(4, list.length); i += 1) {
      c = list[i];
      html += '<div class="comment"><div class="comment-avatar">' + esc((c.authorName || "Г").charAt(0)) + '</div><b>' + esc(c.authorName || "Зритель") + '</b><span>' + daysAgo(c.createdAt) + '</span><p>' + esc(c.body) + '</p></div>';
    }
    return html || '<div class="comment"><p>Комментариев пока нет. Будьте первым!</p></div>';
  }

  function openDetail(videoId) {
    var video = data.videos[videoId], overlay = el("detail-overlay"), a, liked, subscribed, likes;
    if (!video) { return; }
    state.detailId = videoId;
    state.activeLayer = "detail";
    a = author(video);
    liked = !!(data.userLikes[currentUid()] || {})[videoId];
    subscribed = !!(data.subscriptions[currentUid()] || {})[a.id];
    likes = objectSize(data.videoLikes[videoId]);
    overlay.innerHTML = '<div class="detail-modal"><section class="detail-banner tone-' + esc(video.tone || 1) + '">' +
      (video.thumbnailUrl ? '<img class="detail-image" src="' + esc(video.thumbnailUrl) + '" alt="">' : '') + '<div class="detail-shade"></div>' +
      '<button class="circle-button close-detail focusable" data-action="close-detail" aria-label="Закрыть">' + icon("close") + '</button><div class="detail-copy"><div class="kicker">' + esc(video.category) + '</div><h1>' + esc(video.title) + '</h1>' +
      '<p>' + formatNumber(video.views) + ' просмотров · ' + daysAgo(video.publishedAt) + ' · ' + esc(video.durationText) + '</p></div></section>' +
      '<section class="detail-body"><div class="detail-actions">' +
      '<button class="action-button focusable" data-action="play" data-video-id="' + esc(videoId) + '">' + icon("play") + ' Смотреть</button>' +
      '<button class="action-button secondary focusable ' + (liked ? 'is-selected' : '') + '" data-action="like" data-video-id="' + esc(videoId) + '">' + icon("heart") + ' Нравится · ' + likes + '</button>' +
      '<button class="action-button secondary focusable" data-action="comment-open" data-video-id="' + esc(videoId) + '">' + icon("comment") + ' Комментарий</button></div>' +
      '<div class="detail-columns"><div class="detail-about"><div class="section-mini-title">ОБ АВТОРЕ</div><div class="author-line"><div class="author-avatar">' + esc(a.avatar || a.name.charAt(0)) + '</div>' +
      '<div class="author-line-text"><b>' + esc(a.name) + (a.verified ? verified() : '') + '</b><span>' + formatNumber(a.subscribers) + ' подписчиков</span></div>' +
      '<button class="pill-button focusable ' + (subscribed ? 'is-selected' : '') + '" data-action="subscribe" data-author-id="' + esc(a.id) + '">' + (subscribed ? icon("check") + ' Вы подписаны' : 'Подписаться') + '</button></div>' +
      '<p class="video-description">' + esc(video.description) + '</p></div><div class="detail-comments"><div class="section-mini-title">КОММЕНТАРИИ</div><div class="comment-list">' + renderComments(videoId) + '</div></div></div></section></div>';
    removeClass(overlay, "is-hidden");
    window.setTimeout(function () { setFocus(overlay.querySelector('[data-action="play"]')); }, 20);
    if (!service.demoMode && !(data.engagementLoaded || {})[videoId] && state.loadingEngagement !== videoId) {
      state.loadingEngagement = videoId;
      service.loadVideoEngagement(videoId, function (error) {
        state.loadingEngagement = null;
        if (!error && state.detailId === videoId) { openDetail(videoId); }
      });
    }
  }

  function closeDetail() {
    addClass(el("detail-overlay"), "is-hidden");
    el("detail-overlay").innerHTML = "";
    state.detailId = null;
    state.activeLayer = "main";
    var target = document.querySelector('.video-card[data-video-id="' + state.lastVideoId + '"]');
    setFocus(target || el("page").querySelector(".focusable"));
  }

  function openKeyboard(videoId) {
    state.keyboardVideoId = videoId;
    state.keyboardValue = "";
    state.activeLayer = "keyboard";
    var overlay = el("keyboard-overlay");
    overlay.innerHTML = '<div class="keyboard-modal"><h2>Новый комментарий</h2><p>Напишите до 500 символов. Комментарий появится сразу после отправки.</p>' +
      '<div id="keyboard-value" class="keyboard-value"><span style="color:#66636f">Ваш комментарий…</span></div>' + keyboardHtml(false) + '</div>';
    removeClass(overlay, "is-hidden");
    window.setTimeout(function () { setFocus(overlay.querySelector(".key")); }, 20);
  }

  function refreshKeyboardValue() {
    var node = el("keyboard-value");
    if (node) { node.innerHTML = state.keyboardValue ? esc(state.keyboardValue) + '<i class="cursor"></i>' : '<span style="color:#66636f">Ваш комментарий…</span>'; }
  }

  function closeKeyboard() {
    addClass(el("keyboard-overlay"), "is-hidden");
    el("keyboard-overlay").innerHTML = "";
    state.activeLayer = "detail";
    if (state.detailId) {
      var target = el("detail-overlay").querySelector('[data-action="comment-open"]');
      if (target) { setFocus(target); }
    }
  }

  function submitComment() {
    var body = state.keyboardValue.replace(/^\s+|\s+$/g, ""), videoId = state.keyboardVideoId;
    if (!body) { toast("Введите текст комментария"); return; }
    service.addComment(videoId, body, function (error) {
      if (error) { toast("Не удалось отправить комментарий"); return; }
      closeKeyboard();
      openDetail(videoId);
      toast("Комментарий опубликован");
    });
  }

  function openPlayer(videoId) {
    var videoData = data.videos[videoId], player = el("player"), video = el("video"), history;
    if (!videoData || !videoData.videoUrl) { toast("У видео не указан адрес файла"); return; }
    state.lastVideoId = videoId;
    state.activeLayer = "player";
    el("player-title").innerHTML = esc(videoData.title);
    el("player-current").innerHTML = "0:00";
    el("player-duration").innerHTML = esc(videoData.durationText || "0:00");
    el("player-progress").style.width = "0%";
    removeClass(player, "is-hidden");
    video.src = videoData.videoUrl;
    video.load();
    history = (data.watchHistory[currentUid()] || {})[videoId];
    video.onloadedmetadata = function () {
      if (history && history.position > 4 && history.position < video.duration - 3) {
        try { video.currentTime = history.position; } catch (ignoreSeek) {}
      }
      var playResult = video.play();
      if (playResult && playResult.catch) { playResult.catch(function () { showPlayerIcon("play"); }); }
    };
    video.onerror = function () { toast("Не удалось открыть видео. Проверьте URL и формат H.264/AAC"); };
    window.setTimeout(function () { setFocus(player.querySelector('[data-action="close-player"]')); }, 20);
  }

  function closePlayer() {
    var video = el("video"), id = state.lastVideoId;
    if (id) { service.saveProgress(id, video.currentTime || 0); }
    try { video.pause(); video.removeAttribute("src"); video.load(); } catch (ignore) {}
    addClass(el("player"), "is-hidden");
    if (state.detailId) {
      state.activeLayer = "detail";
      setFocus(el("detail-overlay").querySelector('[data-action="play"]'));
    } else {
      state.activeLayer = "main";
      render('.video-card[data-video-id="' + id + '"]');
    }
  }

  function showPlayerIcon(kind) {
    var node = el("player-center-icon"), markup;
    if (kind === "pause") { markup = icon("pause"); }
    else if (kind === "check") { markup = icon("check"); }
    else if (kind === "forward" || kind === "backward") {
      markup = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (kind === "forward" ? 'M13 6l6 6-6 6M5 6l6 6-6 6' : 'M11 6l-6 6 6 6M19 6l-6 6 6 6') + '"/><text class="seek-text" x="12" y="12">10</text></svg>';
    } else { markup = icon("play"); }
    node.innerHTML = markup;
    addClass(node, "show");
    window.setTimeout(function () { removeClass(node, "show"); }, 650);
  }

  function togglePlay() {
    var video = el("video");
    if (video.paused) { video.play(); showPlayerIcon("play"); }
    else { video.pause(); showPlayerIcon("pause"); }
  }

  function seek(seconds) {
    var video = el("video");
    try { video.currentTime = Math.max(0, Math.min(video.duration || 999999, video.currentTime + seconds)); showPlayerIcon(seconds > 0 ? "forward" : "backward"); }
    catch (ignore) {}
  }

  function setFocus(node) {
    if (!node) { return; }
    if (state.focus) { removeClass(state.focus, "tv-focus"); }
    state.focus = node;
    addClass(node, "tv-focus");
    try { node.focus(); } catch (ignore) {}
    ensureVisible(node);
  }

  function ensureVisible(node) {
    var scroll = node;
    while (scroll && !hasClass(scroll, "page-scroll") && !hasClass(scroll, "comment-list")) { scroll = scroll.parentNode; }
    if (!scroll || !node.getBoundingClientRect) { return; }
    var r = node.getBoundingClientRect(), sr = scroll.getBoundingClientRect();
    if (r.bottom > sr.bottom - 18) { scroll.scrollTop += r.bottom - sr.bottom + 30; }
    else if (r.top < sr.top + 8) { scroll.scrollTop -= sr.top - r.top + 20; }
  }

  function layerRoot() {
    if (state.activeLayer === "player") { return el("player"); }
    if (state.activeLayer === "keyboard") { return el("keyboard-overlay"); }
    if (state.activeLayer === "detail") { return el("detail-overlay"); }
    return el("app");
  }

  function visibleFocusables(root) {
    var nodes = root.querySelectorAll(".focusable"), out = [], i, rect;
    for (i = 0; i < nodes.length; i += 1) {
      rect = nodes[i].getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) { out.push(nodes[i]); }
    }
    return out;
  }

  function moveFocus(direction) {
    var root = layerRoot(), nodes = visibleFocusables(root), current = state.focus, cr, cx, cy, best = null, bestScore = 99999999, i, r, x, y, dx, dy, primary, secondary, score;
    if (!nodes.length) { return; }
    if (!current || root !== current && !root.contains(current)) { setFocus(nodes[0]); return; }
    cr = current.getBoundingClientRect(); cx = cr.left + cr.width / 2; cy = cr.top + cr.height / 2;
    for (i = 0; i < nodes.length; i += 1) {
      if (nodes[i] === current) { continue; }
      r = nodes[i].getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2;
      dx = x - cx; dy = y - cy;
      if (direction === "left" && dx >= -4) { continue; }
      if (direction === "right" && dx <= 4) { continue; }
      if (direction === "up" && dy >= -4) { continue; }
      if (direction === "down" && dy <= 4) { continue; }
      primary = direction === "left" || direction === "right" ? Math.abs(dx) : Math.abs(dy);
      secondary = direction === "left" || direction === "right" ? Math.abs(dy) : Math.abs(dx);
      score = primary + secondary * 3.2;
      if (secondary < 22) { score *= 0.55; }
      if (score < bestScore) { bestScore = score; best = nodes[i]; }
    }
    if (best) { setFocus(best); }
  }

  function activate(node) {
    if (!node) { return; }
    try { node.click(); }
    catch (ignore) { handleAction(node); }
  }

  function route(name, authorId) {
    state.route = name;
    state.authorId = authorId || null;
    state.activeLayer = "main";
    render();
  }

  function handleAction(target) {
    var action = target.getAttribute("data-action"), id, char;
    if (!action) { return; }
    if (action === "route") { route(target.getAttribute("data-route")); }
    else if (action === "detail") { state.lastVideoId = target.getAttribute("data-video-id"); openDetail(state.lastVideoId); }
    else if (action === "close-detail") { closeDetail(); }
    else if (action === "play") { openPlayer(target.getAttribute("data-video-id")); }
    else if (action === "close-player") { closePlayer(); }
    else if (action === "open-author") { route("author", target.getAttribute("data-author-id")); }
    else if (action === "comment-open") { openKeyboard(target.getAttribute("data-video-id")); }
    else if (action === "keyboard-cancel") { closeKeyboard(); }
    else if (action === "keyboard-submit") { submitComment(); }
    else if (action === "key-char") {
      char = target.getAttribute("data-char") || "";
      if (state.activeLayer === "keyboard") { if (state.keyboardValue.length < 500) { state.keyboardValue += char.toLowerCase(); refreshKeyboardValue(); } }
      else { if (state.search.length < 50) { state.search += char.toLowerCase(); render('[data-action="key-char"][data-char="' + char + '"]'); } }
    }
    else if (action === "key-space") {
      if (state.activeLayer === "keyboard") { state.keyboardValue += " "; refreshKeyboardValue(); }
      else { state.search += " "; render('[data-action="key-space"]'); }
    }
    else if (action === "key-delete") {
      if (state.activeLayer === "keyboard") { state.keyboardValue = state.keyboardValue.substring(0, state.keyboardValue.length - 1); refreshKeyboardValue(); }
      else { state.search = state.search.substring(0, state.search.length - 1); render('[data-action="key-delete"]'); }
    }
    else if (action === "clear-search") { state.search = ""; render('[data-action="clear-search"]'); }
    else if (action === "like") {
      id = target.getAttribute("data-video-id");
      service.toggleLike(id, function (error, result) {
        if (error) { toast("Не удалось сохранить отметку"); return; }
        openDetail(id); toast(result.liked ? "Добавлено в понравившиеся" : "Удалено из понравившихся");
      });
    }
    else if (action === "subscribe") {
      id = target.getAttribute("data-author-id");
      service.toggleSubscription(id, function (error, result) {
        if (error) { toast("Не удалось изменить подписку"); return; }
        if (state.detailId) { openDetail(state.detailId); }
        else { render('[data-action="subscribe"]'); }
        toast(result.subscribed ? "Подписка оформлена" : "Подписка отменена");
      });
    }
  }

  function onClick(event) {
    var target = event.target || event.srcElement;
    while (target && target !== document && !target.getAttribute("data-action")) { target = target.parentNode; }
    if (target && target.getAttribute && target.getAttribute("data-action")) { handleAction(target); }
  }

  function handleBack(event) {
    if (state.activeLayer === "player") { closePlayer(); }
    else if (state.activeLayer === "keyboard") { closeKeyboard(); }
    else if (state.activeLayer === "detail") { closeDetail(); }
    else if (state.route !== "home") { route("home"); }
    else { exitApplication(); }
    try { if (widgetAPI && event) { widgetAPI.blockNavigation(event); } } catch (ignore) {}
  }

  function onKeyDown(event) {
    event = event || window.event;
    var code = event.keyCode;
    if (state.activeLayer === "player") {
      if (code === keys.left || code === keys.rewind) { seek(-10); prevent(event); return; }
      if (code === keys.right || code === keys.forward) { seek(10); prevent(event); return; }
      if (code === keys.enter || code === keys.playPause || code === keys.play || code === keys.pause) { togglePlay(); prevent(event); return; }
      if (code === keys.stop || code === keys.back || code === keys.escape) { closePlayer(); prevent(event); return; }
    }
    if (code === keys.left) { moveFocus("left"); prevent(event); }
    else if (code === keys.right) { moveFocus("right"); prevent(event); }
    else if (code === keys.up) { moveFocus("up"); prevent(event); }
    else if (code === keys.down) { moveFocus("down"); prevent(event); }
    else if (code === keys.enter) { activate(state.focus); prevent(event); }
    else if (code === keys.back || code === keys.escape) { handleBack(event); prevent(event); }
    else if (code === keys.exit) { exitApplication(); }
  }

  function prevent(event) {
    if (event.preventDefault) { event.preventDefault(); }
    event.returnValue = false;
  }

  function bindPlayer() {
    var video = el("video");
    video.ontimeupdate = function () {
      var duration = video.duration || 0, current = video.currentTime || 0;
      el("player-current").innerHTML = formatTime(current);
      if (duration) {
        el("player-duration").innerHTML = formatTime(duration);
        el("player-progress").style.width = Math.min(100, (current / duration) * 100) + "%";
      }
      if (state.lastVideoId && current - state.progressSavedAt > 8) {
        state.progressSavedAt = current;
        service.saveProgress(state.lastVideoId, current);
      }
    };
    video.onended = function () { showPlayerIcon("check"); service.saveProgress(state.lastVideoId, 0); };
  }

  function compareVersions(next, current) {
    var a = String(next || "0").split("."), b = String(current || "0").split("."), i, av, bv;
    for (i = 0; i < Math.max(a.length, b.length); i += 1) {
      av = parseInt(a[i] || "0", 10); bv = parseInt(b[i] || "0", 10);
      if (av > bv) { return 1; }
      if (av < bv) { return -1; }
    }
    return 0;
  }

  function checkForUpdates() {
    var manifestUrl = config.updateManifestUrl, request;
    if (!manifestUrl) { return; }
    try {
      request = new XMLHttpRequest();
      request.open("GET", manifestUrl + (manifestUrl.indexOf("?") === -1 ? "?" : "&") + "t=" + new Date().getTime(), true);
      request.timeout = 9000;
      request.onreadystatechange = function () {
        var manifest, target;
        if (request.readyState !== 4 || request.status < 200 || request.status >= 300) { return; }
        try { manifest = JSON.parse(request.responseText); } catch (ignoreParse) { return; }
        if (compareVersions(manifest.version, config.version) <= 0 || !manifest.webAppUrl) { return; }
        target = manifest.webAppUrl + (manifest.webAppUrl.indexOf("?") === -1 ? "?" : "&") + "version=" + encodeURIComponent(manifest.version);
        el("connection-pill").getElementsByTagName("span")[0].innerHTML = "Обновление " + esc(manifest.version);
        toast("Найдена новая версия. Обновление запускается автоматически.");
        window.setTimeout(function () { window.location.replace(target); }, 1800);
      };
      request.send(null);
    } catch (ignoreUpdate) {}
  }

  function showFatal(error) {
    el("boot").innerHTML = '<div class="boot-logo"><span>KO</span><b>!</b><span>VIDEO</span></div><p style="margin:28px auto;max-width:580px;line-height:1.6;color:#c6c2cc">' + esc(error.message || error) + '<br><small style="color:#777481">Проверьте подключение и настройки Firebase в js/config.js.</small></p>';
  }

  function init() {
    setupPlatform();
    setClock();
    window.setInterval(setClock, 30000);
    document.addEventListener("keydown", onKeyDown, false);
    document.addEventListener("click", onClick, false);
    bindPlayer();

    service.init(function (error, snapshot) {
      if (error) { showFatal(error); return; }
      data = snapshot;
      el("profile-name").innerHTML = esc(data.user.name || "Зритель");
      el("profile-avatar").innerHTML = esc(data.user.avatar || (data.user.name || "З").charAt(0));
      if (!service.demoMode) {
        addClass(el("connection-pill"), "is-online");
        el("connection-pill").getElementsByTagName("span")[0].innerHTML = "Firebase подключён";
      }
      render();
      addClass(el("boot"), "is-hidden");
      removeClass(el("app"), "is-hidden");
      window.setTimeout(checkForUpdates, 1800);
    });
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", init, false); }
  else { init(); }
}(window, document));
