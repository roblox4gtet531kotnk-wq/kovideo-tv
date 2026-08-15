/*
 * Minimal Firebase REST adapter for legacy Samsung browsers.
 * No SDK, modules, Promise, fetch, arrow functions or other ES6 features.
 */
(function (window) {
  "use strict";

  var config = window.KOVIDEO_CONFIG || {};
  var storeKey = "kovideo_demo_state_v1";
  var tokenKey = "kovideo_firebase_token_v1";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function now() { return new Date().getTime(); }

  function objectSize(obj) {
    var n = 0, key;
    obj = obj || {};
    for (key in obj) { if (obj.hasOwnProperty(key) && obj[key]) { n += 1; } }
    return n;
  }

  function safeLoad(key) {
    try { return JSON.parse(window.localStorage.getItem(key) || "null"); }
    catch (ignore) { return null; }
  }

  function safeSave(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); }
    catch (ignore) {}
  }

  function xhr(method, url, data, callback, contentType) {
    var request = new XMLHttpRequest();
    request.open(method, url, true);
    request.setRequestHeader("Content-Type", contentType || "application/json;charset=UTF-8");
    request.timeout = 16000;
    request.onreadystatechange = function () {
      var payload;
      if (request.readyState !== 4) { return; }
      if (request.status >= 200 && request.status < 300) {
        try { payload = request.responseText ? JSON.parse(request.responseText) : null; }
        catch (parseError) { callback(parseError); return; }
        callback(null, payload);
      } else {
        callback(new Error("Firebase HTTP " + request.status + ": " + (request.responseText || "network error")));
      }
    };
    request.ontimeout = function () { callback(new Error("Firebase request timeout")); };
    request.onerror = function () { callback(new Error("Firebase network error")); };
    request.send(data === null || typeof data === "undefined" ? null : (contentType ? data : JSON.stringify(data)));
  }

  function FirebaseRestService() {
    this.demoMode = config.demoMode !== false;
    this.authMode = config.authMode || "anonymous";
    this.data = null;
    this.auth = null;
  }

  FirebaseRestService.prototype.init = function (callback) {
    var self = this;
    if (self.demoMode) {
      self.data = clone(window.KOVIDEO_MOCK);
      self.restoreDemoState();
      window.setTimeout(function () { callback(null, self.data); }, 520);
      return;
    }
    if (!config.databaseUrl) {
      callback(new Error("Firebase не настроен: заполните app/js/config.js"));
      return;
    }
    if (self.authMode === "none") {
      self.createLocalDevice();
      self.loadAll(callback);
      return;
    }
    if (!config.firebaseApiKey || config.firebaseApiKey.indexOf("PASTE_") === 0) {
      callback(new Error("Для Firebase Authentication нужен Web API Key"));
      return;
    }
    self.authenticate(function (authError) {
      if (authError) { callback(authError); return; }
      self.loadAll(callback);
    });
  };

  FirebaseRestService.prototype.createLocalDevice = function () {
    var saved = safeLoad("kovideo_device_id_v1");
    var uid = saved && saved.uid;
    if (!uid) {
      uid = "device_" + now().toString(36) + "_" + Math.floor(Math.random() * 1000000000).toString(36);
      safeSave("kovideo_device_id_v1", { uid: uid });
    }
    this.auth = { uid: uid, idToken: null, refreshToken: null, expiresAt: 0 };
  };

  FirebaseRestService.prototype.restoreDemoState = function () {
    var saved = safeLoad(storeKey), uid;
    if (!saved) { return; }
    uid = this.data.user.uid;
    if (saved.userLikes) { this.data.userLikes[uid] = saved.userLikes; }
    if (saved.subscriptions) { this.data.subscriptions[uid] = saved.subscriptions; }
    if (saved.watchHistory) { this.data.watchHistory[uid] = saved.watchHistory; }
    if (saved.videoLikes) { this.data.videoLikes = saved.videoLikes; }
    if (saved.comments) { this.data.comments = saved.comments; }
  };

  FirebaseRestService.prototype.saveDemoState = function () {
    var uid = this.data.user.uid;
    safeSave(storeKey, {
      userLikes: this.data.userLikes[uid] || {},
      subscriptions: this.data.subscriptions[uid] || {},
      watchHistory: this.data.watchHistory[uid] || {},
      videoLikes: this.data.videoLikes || {},
      comments: this.data.comments || {}
    });
  };

  FirebaseRestService.prototype.authenticate = function (callback) {
    var self = this, cached = safeLoad(tokenKey);
    if (cached && cached.idToken && cached.expiresAt > now() + 300000) {
      self.auth = cached;
      callback(null);
      return;
    }
    if (cached && cached.refreshToken) {
      self.refreshAuth(cached.refreshToken, function (refreshError) {
        if (!refreshError) { callback(null); return; }
        self.createAnonymousUser(callback);
      });
      return;
    }
    self.createAnonymousUser(callback);
  };

  FirebaseRestService.prototype.createAnonymousUser = function (callback) {
    var self = this;
    xhr("POST", "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" + encodeURIComponent(config.firebaseApiKey), { returnSecureToken: true }, function (error, result) {
      if (error) { callback(error); return; }
      self.auth = {
        idToken: result.idToken,
        refreshToken: result.refreshToken,
        uid: result.localId,
        expiresAt: now() + (parseInt(result.expiresIn || "3600", 10) * 1000)
      };
      safeSave(tokenKey, self.auth);
      callback(null);
    });
  };

  FirebaseRestService.prototype.refreshAuth = function (refreshToken, callback) {
    var self = this;
    xhr("POST", "https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(config.firebaseApiKey), "grant_type=refresh_token&refresh_token=" + encodeURIComponent(refreshToken), function (error, result) {
      if (error) { callback(error); return; }
      self.auth = {
        idToken: result.id_token,
        refreshToken: result.refresh_token,
        uid: result.user_id,
        expiresAt: now() + (parseInt(result.expires_in || "3600", 10) * 1000)
      };
      safeSave(tokenKey, self.auth);
      callback(null);
    }, "application/x-www-form-urlencoded");
  };

  FirebaseRestService.prototype.url = function (path) {
    var base = config.databaseUrl.replace(/\/$/, "");
    path = (path || "").replace(/^\//, "");
    if (this.authMode === "none") { return base + "/" + path + ".json"; }
    return base + "/" + path + ".json?auth=" + encodeURIComponent(this.auth.idToken);
  };

  FirebaseRestService.prototype.request = function (method, path, data, callback) {
    var self = this;
    if (self.authMode !== "none" && self.auth && self.auth.expiresAt < now() + 60000) {
      self.refreshAuth(self.auth.refreshToken, function (refreshError) {
        if (refreshError) { callback(refreshError); return; }
        xhr(method, self.url(path), data, callback);
      });
      return;
    }
    xhr(method, self.url(path), data, callback);
  };

  FirebaseRestService.prototype.loadAll = function (callback) {
    var self = this;
    var uid = self.auth.uid;
    var paths = {
      videos: "videos",
      authors: "authors",
      myLikes: "userLikes/" + uid,
      mySubscriptions: "subscriptions/" + uid,
      myHistory: "watchHistory/" + uid,
      profile: "users/" + uid
    };
    var results = {}, pending = 0, failed = false, name;

    function done(error, key, value) {
      if (failed) { return; }
      if (error) { failed = true; callback(error); return; }
      results[key] = value || {};
      pending -= 1;
      if (pending === 0) {
        self.data = {
          user: results.profile && results.profile.name ? results.profile : { uid: uid, name: "Зритель", avatar: "З", createdAt: now() },
          authors: results.authors,
          videos: results.videos,
          comments: {},
          videoLikes: {},
          engagementLoaded: {},
          userLikes: {}, subscriptions: {}, watchHistory: {}
        };
        self.data.user.uid = uid;
        self.data.userLikes[uid] = results.myLikes;
        self.data.subscriptions[uid] = results.mySubscriptions;
        self.data.watchHistory[uid] = results.myHistory;
        if (!results.profile || !results.profile.name) {
          self.request("PUT", "users/" + uid, self.data.user, function () {});
        }
        callback(null, self.data);
      }
    }

    for (name in paths) {
      if (paths.hasOwnProperty(name)) {
        pending += 1;
        (function (key, path) {
          self.request("GET", path, null, function (error, result) { done(error, key, result); });
        }(name, paths[name]));
      }
    }
  };

  FirebaseRestService.prototype.loadVideoEngagement = function (videoId, callback) {
    var self = this, pending = 2, failed = false, result = {};
    if (self.demoMode || (self.data.engagementLoaded && self.data.engagementLoaded[videoId])) {
      callback(null, {
        comments: self.data.comments[videoId] || {},
        likes: self.data.videoLikes[videoId] || {}
      });
      return;
    }
    function done(error, key, value) {
      if (failed) { return; }
      if (error) { failed = true; callback(error); return; }
      result[key] = value || {};
      pending -= 1;
      if (pending === 0) {
        self.data.comments[videoId] = result.comments;
        self.data.videoLikes[videoId] = result.likes;
        self.data.engagementLoaded = self.data.engagementLoaded || {};
        self.data.engagementLoaded[videoId] = true;
        callback(null, result);
      }
    }
    self.request("GET", "comments/" + videoId, null, function (error, value) { done(error, "comments", value); });
    self.request("GET", "videoLikes/" + videoId, null, function (error, value) { done(error, "likes", value); });
  };

  FirebaseRestService.prototype.toggleLike = function (videoId, callback) {
    var self = this, uid = self.data.user.uid;
    var liked = !!(self.data.userLikes[uid] && self.data.userLikes[uid][videoId]);
    var value = liked ? null : true;
    var update = {};
    update["videoLikes/" + videoId + "/" + uid] = value;
    update["userLikes/" + uid + "/" + videoId] = value;

    function apply() {
      self.data.videoLikes[videoId] = self.data.videoLikes[videoId] || {};
      self.data.userLikes[uid] = self.data.userLikes[uid] || {};
      if (value) {
        self.data.videoLikes[videoId][uid] = true;
        self.data.userLikes[uid][videoId] = true;
      } else {
        delete self.data.videoLikes[videoId][uid];
        delete self.data.userLikes[uid][videoId];
      }
      if (self.demoMode) { self.saveDemoState(); }
      callback(null, { liked: !!value, count: objectSize(self.data.videoLikes[videoId]) });
    }

    if (self.demoMode) { apply(); return; }
    self.request("PATCH", "", update, function (error) {
      if (error) { callback(error); return; }
      apply();
    });
  };

  FirebaseRestService.prototype.toggleSubscription = function (authorId, callback) {
    var self = this, uid = self.data.user.uid;
    var list = self.data.subscriptions[uid] || {};
    var active = !!list[authorId], value = active ? null : true;

    function apply() {
      self.data.subscriptions[uid] = self.data.subscriptions[uid] || {};
      if (value) { self.data.subscriptions[uid][authorId] = true; }
      else { delete self.data.subscriptions[uid][authorId]; }
      if (self.demoMode) { self.saveDemoState(); }
      callback(null, { subscribed: !!value });
    }

    if (self.demoMode) { apply(); return; }
    self.request("PUT", "subscriptions/" + uid + "/" + authorId, value, function (error) {
      if (error) { callback(error); return; }
      apply();
    });
  };

  FirebaseRestService.prototype.addComment = function (videoId, body, callback) {
    var self = this, uid = self.data.user.uid;
    var comment = {
      authorId: uid,
      authorName: self.data.user.name || "Зритель",
      body: String(body).substring(0, 500),
      createdAt: now()
    };

    function apply(key) {
      self.data.comments[videoId] = self.data.comments[videoId] || {};
      self.data.comments[videoId][key] = comment;
      if (self.demoMode) { self.saveDemoState(); }
      callback(null, comment);
    }

    if (self.demoMode) { apply("local_" + now()); return; }
    self.request("POST", "comments/" + videoId, comment, function (error, result) {
      if (error) { callback(error); return; }
      apply(result.name);
    });
  };

  FirebaseRestService.prototype.saveProgress = function (videoId, position, callback) {
    var self = this, uid = self.data.user.uid;
    var value = { position: Math.max(0, Math.floor(position || 0)), watchedAt: now() };
    self.data.watchHistory[uid] = self.data.watchHistory[uid] || {};
    self.data.watchHistory[uid][videoId] = value;
    if (self.demoMode) {
      self.saveDemoState();
      if (callback) { callback(null); }
      return;
    }
    self.request("PUT", "watchHistory/" + uid + "/" + videoId, value, callback || function () {});
  };

  window.KoVideoService = new FirebaseRestService();
}(window));
