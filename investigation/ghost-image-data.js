/* ============================================================
   鬼故有跡 · 鬼圖對應
   CCTV 按夜晚與房間索引；窗景按夜晚與鬼種。
   v2.5.5：127 張 CCTV 改用作者提供 Ghost_Archive_CCTV_Revision 的新照片群組，
   只做自然調色（抬暗部、統一色溫、輕微大氣整合），不改構圖、不生成新鬼影；
   34 張窗景維持 Ghost Expansion graded-full 原樣。路徑／檔名／尺寸全沿用。
   v2.5.5 另補教程夜：兩間房各 3 張孤魂合成（以教程原監控圖為底）＋窗前孤魂映射。
   ============================================================ */
const GHOST_CCTV_IMAGES = {
  /* v2.5.5：教程夜原本沒有鬼影映射，監控只會顯示乾淨房間。
     兩間房各放一隻通用孤魂，底圖沿用作者原本的教程監控畫面，調色與新 CCTV 圖組一致。 */
  "tutorial": {
    "0": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/tutorial/01-room-1/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/tutorial/01-room-1/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/tutorial/01-room-1/wanderer-03.jpg"
    },
    "1": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/tutorial/02-room-2/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/tutorial/02-room-2/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/tutorial/02-room-2/wanderer-03.jpg"
    }
  },
  "murray": {
    "0": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/murray/01-washroom/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/murray/01-washroom/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/murray/01-washroom/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/murray/01-washroom/japanese-soldier.jpg",
      "murray-washroom-ghost": "assets/ghost-images/cctv-ghosts/murray/01-washroom/murray-washroom-ghost.jpg"
    },
    "1": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/murray/02-office-1/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/murray/02-office-1/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/murray/02-office-1/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/murray/02-office-1/japanese-soldier.jpg",
      "murray-washroom-ghost": "assets/ghost-images/cctv-ghosts/murray/02-office-1/murray-washroom-ghost.jpg"
    },
    "2": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/murray/03-elevator/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/murray/03-elevator/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/murray/03-elevator/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/murray/03-elevator/japanese-soldier.jpg",
      "murray-washroom-ghost": "assets/ghost-images/cctv-ghosts/murray/03-elevator/murray-washroom-ghost.jpg"
    },
    "3": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/murray/04-office-2/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/murray/04-office-2/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/murray/04-office-2/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/murray/04-office-2/japanese-soldier.jpg",
      "murray-washroom-ghost": "assets/ghost-images/cctv-ghosts/murray/04-office-2/murray-washroom-ghost.jpg"
    },
    "4": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/murray/05-veranda/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/murray/05-veranda/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/murray/05-veranda/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/murray/05-veranda/japanese-soldier.jpg",
      "murray-washroom-ghost": "assets/ghost-images/cctv-ghosts/murray/05-veranda/murray-washroom-ghost.jpg"
    }
  },
  "highstreet": {
    "0": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/highstreet/01-bedroom/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/highstreet/01-bedroom/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/highstreet/01-bedroom/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/highstreet/01-bedroom/japanese-soldier.jpg",
      "highstreet-former-patient": "assets/ghost-images/cctv-ghosts/highstreet/01-bedroom/highstreet-former-patient.jpg",
      "highstreet-footless-priest": "assets/ghost-images/cctv-ghosts/highstreet/01-bedroom/highstreet-footless-priest.jpg"
    },
    "1": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/highstreet/02-arcade/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/highstreet/02-arcade/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/highstreet/02-arcade/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/highstreet/02-arcade/japanese-soldier.jpg",
      "highstreet-former-patient": "assets/ghost-images/cctv-ghosts/highstreet/02-arcade/highstreet-former-patient.jpg",
      "highstreet-footless-priest": "assets/ghost-images/cctv-ghosts/highstreet/02-arcade/highstreet-footless-priest.jpg"
    },
    "2": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/highstreet/03-living-room/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/highstreet/03-living-room/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/highstreet/03-living-room/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/highstreet/03-living-room/japanese-soldier.jpg",
      "highstreet-former-patient": "assets/ghost-images/cctv-ghosts/highstreet/03-living-room/highstreet-former-patient.jpg",
      "highstreet-footless-priest": "assets/ghost-images/cctv-ghosts/highstreet/03-living-room/highstreet-footless-priest.jpg"
    },
    "3": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/highstreet/04-staff-room/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/highstreet/04-staff-room/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/highstreet/04-staff-room/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/highstreet/04-staff-room/japanese-soldier.jpg",
      "highstreet-former-patient": "assets/ghost-images/cctv-ghosts/highstreet/04-staff-room/highstreet-former-patient.jpg",
      "highstreet-footless-priest": "assets/ghost-images/cctv-ghosts/highstreet/04-staff-room/highstreet-footless-priest.jpg"
    },
    "4": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/highstreet/05-dining-room/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/highstreet/05-dining-room/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/highstreet/05-dining-room/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/highstreet/05-dining-room/japanese-soldier.jpg",
      "highstreet-former-patient": "assets/ghost-images/cctv-ghosts/highstreet/05-dining-room/highstreet-former-patient.jpg",
      "highstreet-footless-priest": "assets/ghost-images/cctv-ghosts/highstreet/05-dining-room/highstreet-footless-priest.jpg"
    },
    "5": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/highstreet/06-bathroom/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/highstreet/06-bathroom/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/highstreet/06-bathroom/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/highstreet/06-bathroom/japanese-soldier.jpg",
      "highstreet-former-patient": "assets/ghost-images/cctv-ghosts/highstreet/06-bathroom/highstreet-former-patient.jpg",
      "highstreet-footless-priest": "assets/ghost-images/cctv-ghosts/highstreet/06-bathroom/highstreet-footless-priest.jpg"
    },
    "6": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/highstreet/07-office/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/highstreet/07-office/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/highstreet/07-office/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/highstreet/07-office/japanese-soldier.jpg",
      "highstreet-former-patient": "assets/ghost-images/cctv-ghosts/highstreet/07-office/highstreet-former-patient.jpg",
      "highstreet-footless-priest": "assets/ghost-images/cctv-ghosts/highstreet/07-office/highstreet-footless-priest.jpg"
    },
    "7": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/highstreet/08-stairs/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/highstreet/08-stairs/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/highstreet/08-stairs/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/highstreet/08-stairs/japanese-soldier.jpg",
      "highstreet-former-patient": "assets/ghost-images/cctv-ghosts/highstreet/08-stairs/highstreet-former-patient.jpg",
      "highstreet-footless-priest": "assets/ghost-images/cctv-ghosts/highstreet/08-stairs/highstreet-footless-priest.jpg"
    }
  },
  "wahfu": {
    "0": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/01-waterfall-bay/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/01-waterfall-bay/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/01-waterfall-bay/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/01-waterfall-bay/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/01-waterfall-bay/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/01-waterfall-bay/wahfu-water-ghost.jpg"
    },
    "1": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/02-wah-ching/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/02-wah-ching/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/02-wah-ching/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/02-wah-ching/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/02-wah-ching/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/02-wah-ching/wahfu-water-ghost.jpg"
    },
    "2": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/03-wah-shun/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/03-wah-shun/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/03-wah-shun/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/03-wah-shun/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/03-wah-shun/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/03-wah-shun/wahfu-water-ghost.jpg"
    },
    "3": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/04-bus-stop/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/04-bus-stop/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/04-bus-stop/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/04-bus-stop/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/04-bus-stop/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/04-bus-stop/wahfu-water-ghost.jpg"
    },
    "4": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/05-wah-tsui/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/05-wah-tsui/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/05-wah-tsui/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/05-wah-tsui/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/05-wah-tsui/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/05-wah-tsui/wahfu-water-ghost.jpg"
    },
    "5": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/06-wah-king/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/06-wah-king/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/06-wah-king/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/06-wah-king/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/06-wah-king/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/06-wah-king/wahfu-water-ghost.jpg"
    },
    "6": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/07-wah-tai/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/07-wah-tai/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/07-wah-tai/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/07-wah-tai/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/07-wah-tai/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/07-wah-tai/wahfu-water-ghost.jpg"
    },
    "7": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/08-wah-cheong/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/08-wah-cheong/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/08-wah-cheong/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/08-wah-cheong/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/08-wah-cheong/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/08-wah-cheong/wahfu-water-ghost.jpg"
    },
    "8": {
      "wanderer-01": "assets/ghost-images/cctv-ghosts/wahfu/09-wah-on/wanderer-01.jpg",
      "wanderer-02": "assets/ghost-images/cctv-ghosts/wahfu/09-wah-on/wanderer-02.jpg",
      "wanderer-03": "assets/ghost-images/cctv-ghosts/wahfu/09-wah-on/wanderer-03.jpg",
      "japanese-soldier": "assets/ghost-images/cctv-ghosts/wahfu/09-wah-on/japanese-soldier.jpg",
      "wahfu-child": "assets/ghost-images/cctv-ghosts/wahfu/09-wah-on/wahfu-child.jpg",
      "wahfu-water-ghost": "assets/ghost-images/cctv-ghosts/wahfu/09-wah-on/wahfu-water-ghost.jpg"
    }
  }
};

const GHOST_WINDOW_IMAGES = {
  /* v2.5.5：教程夜鬼到窗前也用同一隻孤魂（沿用第一夜的窗前成品，不另生成）。 */
  "tutorial": {
    "wanderer-01": {
      "standing": "assets/ghost-images/window-ghosts/murray/wanderer-01--standing.png",
      "close": "assets/ghost-images/window-ghosts/murray/wanderer-01--close.png"
    },
    "wanderer-02": {
      "standing": "assets/ghost-images/window-ghosts/murray/wanderer-02--standing.png",
      "close": "assets/ghost-images/window-ghosts/murray/wanderer-02--close.png"
    },
    "wanderer-03": {
      "standing": "assets/ghost-images/window-ghosts/murray/wanderer-03--standing.png",
      "close": "assets/ghost-images/window-ghosts/murray/wanderer-03--close.png"
    }
  },
  "murray": {
    "wanderer-01": {
      "standing": "assets/ghost-images/window-ghosts/murray/wanderer-01--standing.png",
      "close": "assets/ghost-images/window-ghosts/murray/wanderer-01--close.png"
    },
    "wanderer-02": {
      "standing": "assets/ghost-images/window-ghosts/murray/wanderer-02--standing.png",
      "close": "assets/ghost-images/window-ghosts/murray/wanderer-02--close.png"
    },
    "wanderer-03": {
      "standing": "assets/ghost-images/window-ghosts/murray/wanderer-03--standing.png",
      "close": "assets/ghost-images/window-ghosts/murray/wanderer-03--close.png"
    },
    "japanese-soldier": {
      "standing": "assets/ghost-images/window-ghosts/murray/japanese-soldier--standing.png",
      "close": "assets/ghost-images/window-ghosts/murray/japanese-soldier--close.png"
    },
    "murray-washroom-ghost": {
      "standing": "assets/ghost-images/window-ghosts/murray/murray-washroom-ghost--standing.png",
      "close": "assets/ghost-images/window-ghosts/murray/murray-washroom-ghost--close.png"
    }
  },
  "highstreet": {
    "wanderer-01": {
      "standing": "assets/ghost-images/window-ghosts/highstreet/wanderer-01--standing.png",
      "close": "assets/ghost-images/window-ghosts/highstreet/wanderer-01--close.png"
    },
    "wanderer-02": {
      "standing": "assets/ghost-images/window-ghosts/highstreet/wanderer-02--standing.png",
      "close": "assets/ghost-images/window-ghosts/highstreet/wanderer-02--close.png"
    },
    "wanderer-03": {
      "standing": "assets/ghost-images/window-ghosts/highstreet/wanderer-03--standing.png",
      "close": "assets/ghost-images/window-ghosts/highstreet/wanderer-03--close.png"
    },
    "japanese-soldier": {
      "standing": "assets/ghost-images/window-ghosts/highstreet/japanese-soldier--standing.png",
      "close": "assets/ghost-images/window-ghosts/highstreet/japanese-soldier--close.png"
    },
    "highstreet-former-patient": {
      "standing": "assets/ghost-images/window-ghosts/highstreet/highstreet-former-patient--standing.png",
      "close": "assets/ghost-images/window-ghosts/highstreet/highstreet-former-patient--close.png"
    },
    "highstreet-footless-priest": {
      "standing": "assets/ghost-images/window-ghosts/highstreet/highstreet-footless-priest--standing.png",
      "close": "assets/ghost-images/window-ghosts/highstreet/highstreet-footless-priest--close.png"
    }
  },
  "wahfu": {
    "wanderer-01": {
      "standing": "assets/ghost-images/window-ghosts/wahfu/wanderer-01--standing.png",
      "close": "assets/ghost-images/window-ghosts/wahfu/wanderer-01--close.png"
    },
    "wanderer-02": {
      "standing": "assets/ghost-images/window-ghosts/wahfu/wanderer-02--standing.png",
      "close": "assets/ghost-images/window-ghosts/wahfu/wanderer-02--close.png"
    },
    "wanderer-03": {
      "standing": "assets/ghost-images/window-ghosts/wahfu/wanderer-03--standing.png",
      "close": "assets/ghost-images/window-ghosts/wahfu/wanderer-03--close.png"
    },
    "japanese-soldier": {
      "standing": "assets/ghost-images/window-ghosts/wahfu/japanese-soldier--standing.png",
      "close": "assets/ghost-images/window-ghosts/wahfu/japanese-soldier--close.png"
    },
    "wahfu-child": {
      "standing": "assets/ghost-images/window-ghosts/wahfu/wahfu-child--standing.png",
      "close": "assets/ghost-images/window-ghosts/wahfu/wahfu-child--close.png"
    },
    "wahfu-water-ghost": {
      "standing": "assets/ghost-images/window-ghosts/wahfu/wahfu-water-ghost--standing.png",
      "close": "assets/ghost-images/window-ghosts/wahfu/wahfu-water-ghost--close.png"
    }
  }
};
