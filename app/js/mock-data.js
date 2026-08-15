window.KOVIDEO_MOCK = {
  user: {
    uid: "demo-viewer",
    name: "Кирилл",
    avatar: "К",
    createdAt: 1735689600000
  },
  authors: {
    northframe: { id: "northframe", name: "Северный кадр", avatar: "С", subscribers: 42800, verified: true },
    technose: { id: "technose", name: "ТехноСреда", avatar: "Т", subscribers: 109300, verified: true },
    simplefood: { id: "simplefood", name: "Просто кухня", avatar: "П", subscribers: 76100, verified: true },
    citypulse: { id: "citypulse", name: "Пульс города", avatar: "Г", subscribers: 35700, verified: false },
    gameon: { id: "gameon", name: "Game On", avatar: "G", subscribers: 204600, verified: true },
    sciencebox: { id: "sciencebox", name: "Наука рядом", avatar: "Н", subscribers: 88900, verified: true }
  },
  videos: {
    aurora: {
      id: "aurora", title: "Северное сияние: ночь за Полярным кругом", authorId: "northframe", category: "Путешествия",
      description: "Небольшая экспедиция туда, где небо становится главным героем. Снято вдали от городских огней — со звуком ветра, снега и настоящего Севера.",
      duration: 488, durationText: "08:08", views: 184000, publishedAt: 1765400000000, tone: 6, thumbnailUrl: "assets/covers/travel.svg", featured: true,
      videoUrl: "assets/demo.mp4"
    },
    ai_home: {
      id: "ai_home", title: "Умный дом без лишних устройств", authorId: "technose", category: "Технологии",
      description: "Собираем понятную систему умного дома и разбираемся, какие устройства действительно полезны каждый день.",
      duration: 754, durationText: "12:34", views: 96000, publishedAt: 1764810000000, tone: 2, thumbnailUrl: "assets/covers/tech.svg", videoUrl: "assets/demo.mp4"
    },
    pasta: {
      id: "pasta", title: "Идеальная паста за двадцать минут", authorId: "simplefood", category: "Еда",
      description: "Три простых правила, благодаря которым домашняя паста получится не хуже ресторанной.",
      duration: 421, durationText: "07:01", views: 271000, publishedAt: 1764100000000, tone: 4, thumbnailUrl: "assets/covers/food.svg", videoUrl: "assets/demo.mp4"
    },
    ekb_walk: {
      id: "ekb_walk", title: "Екатеринбург с высоты: вечерняя прогулка", authorId: "citypulse", category: "Города",
      description: "Знакомые улицы с необычного ракурса: огни центра, набережная и тихие дворы вечернего Екатеринбурга.",
      duration: 603, durationText: "10:03", views: 61000, publishedAt: 1763500000000, tone: 1, thumbnailUrl: "assets/covers/city.svg", videoUrl: "assets/demo.mp4"
    },
    indie_games: {
      id: "indie_games", title: "Пять инди-игр, которые вас удивят", authorId: "gameon", category: "Игры",
      description: "Неочевидные игровые находки сезона: от уютных историй до сложных тактических приключений.",
      duration: 915, durationText: "15:15", views: 338000, publishedAt: 1762900000000, tone: 3, thumbnailUrl: "assets/covers/games.svg", videoUrl: "assets/demo.mp4"
    },
    space: {
      id: "space", title: "Что мы услышим в открытом космосе?", authorId: "sciencebox", category: "Наука",
      description: "Разбираемся, почему в вакууме нет привычного звука и как учёные превращают данные космоса в музыку.",
      duration: 659, durationText: "10:59", views: 143000, publishedAt: 1762300000000, tone: 5, thumbnailUrl: "assets/covers/science.svg", videoUrl: "assets/demo.mp4"
    },
    mountain: {
      id: "mountain", title: "Один день в горах без связи", authorId: "northframe", category: "Путешествия",
      description: "Маршрут на один день, минимум вещей и максимум тишины. Практические советы и красивые виды.",
      duration: 827, durationText: "13:47", views: 126000, publishedAt: 1761700000000, tone: 2, thumbnailUrl: "assets/covers/travel.svg", videoUrl: "assets/demo.mp4"
    },
    phone_camera: {
      id: "phone_camera", title: "Как снимать кино на обычный телефон", authorId: "technose", category: "Технологии",
      description: "Свет, композиция, движение камеры и звук — четыре шага к более выразительному мобильному видео.",
      duration: 711, durationText: "11:51", views: 219000, publishedAt: 1761100000000, tone: 1, thumbnailUrl: "assets/covers/tech.svg", videoUrl: "assets/demo.mp4"
    },
    bread: {
      id: "bread", title: "Домашний хлеб: понятный рецепт", authorId: "simplefood", category: "Еда",
      description: "Хрустящая корочка и воздушный мякиш без сложного оборудования и редких ингредиентов.",
      duration: 536, durationText: "08:56", views: 197000, publishedAt: 1760500000000, tone: 4, thumbnailUrl: "assets/covers/food.svg", videoUrl: "assets/demo.mp4"
    },
    constructivism: {
      id: "constructivism", title: "Конструктивизм, который мы не замечаем", authorId: "citypulse", category: "Города",
      description: "Прогулка по архитектуре авангарда и история домов, мимо которых мы проходим каждый день.",
      duration: 999, durationText: "16:39", views: 54000, publishedAt: 1759900000000, tone: 6, thumbnailUrl: "assets/covers/city.svg", videoUrl: "assets/demo.mp4"
    },
    speedrun: {
      id: "speedrun", title: "Как устроены мировые рекорды в играх", authorId: "gameon", category: "Игры",
      description: "История спидранов, неожиданные трюки и люди, которые годами улучшают результат на одну секунду.",
      duration: 1082, durationText: "18:02", views: 412000, publishedAt: 1759300000000, tone: 3, thumbnailUrl: "assets/covers/games.svg", videoUrl: "assets/demo.mp4"
    },
    sleep: {
      id: "sleep", title: "Зачем мозгу сон и можно ли выспаться заранее", authorId: "sciencebox", category: "Наука",
      description: "Что происходит с памятью во сне, почему режим важнее выходных и как сделать утро легче.",
      duration: 784, durationText: "13:04", views: 301000, publishedAt: 1758700000000, tone: 5, thumbnailUrl: "assets/covers/science.svg", videoUrl: "assets/demo.mp4"
    }
  },
  comments: {
    aurora: {
      c1: { authorId: "u1", authorName: "Маша", body: "Очень атмосферно. На большом экране выглядит потрясающе!", createdAt: 1765450000000 },
      c2: { authorId: "u2", authorName: "Антон", body: "Добавил это место в список будущих поездок.", createdAt: 1765460000000 }
    },
    ai_home: {
      c1: { authorId: "u3", authorName: "Лена", body: "Наконец-то без покупки десятка ненужных хабов.", createdAt: 1764900000000 }
    }
  },
  videoLikes: {
    aurora: { u1: true, u2: true, u3: true, "demo-viewer": true },
    ai_home: { u2: true },
    pasta: { u1: true, u4: true },
    space: { u3: true, u5: true }
  },
  userLikes: { "demo-viewer": { aurora: true } },
  subscriptions: { "demo-viewer": { northframe: true, technose: true, sciencebox: true } },
  watchHistory: {
    "demo-viewer": {
      aurora: { position: 198, watchedAt: 1771050000000 },
      ai_home: { position: 620, watchedAt: 1770960000000 },
      space: { position: 81, watchedAt: 1770800000000 }
    }
  }
};
