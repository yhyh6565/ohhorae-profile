(() => {
  const key = 'ohhorae.profile.language';
  const preferred = navigator.languages?.[0] ?? navigator.language ?? '';
  const detect = /^ko(?:-|$)/i.test(preferred) ? 'ko' : 'en';
  let language = detect;
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'ko' || saved === 'en') language = saved;
  } catch {
    // The selector remains usable for this page when storage is unavailable.
  }

  const originals = new WeakMap();
  const t = (ko, en) => language === 'ko' ? ko : en;
  const gameCopy = {
    "lt-648541970": {"enTitle": "Daydream Corp Intranet", "koDescription": "백일몽 주식회사 인트라넷에 게스트로 들어가 공지와 업무 자료를 살펴보세요.", "enDescription": "Enter the Daydream Corp intranet as a guest and browse employee notices and work documents."},
    "lt-648541969": {"enTitle": "Bureau of Supernatural Disaster", "koDescription": "요원 이름으로 내부망에 접속해 사건 기록을 읽고 결재를 진행하세요.", "enDescription": "Sign in to the bureau’s internal portal as an agent, read case records, and complete an approval."},
    "lt-648541968": {"enTitle": "Midday Station", "koDescription": "졸음을 버티며 좀비를 피해 달리세요. 불을 붙인 뒤 출구로 돌아오면 탈출할 수 있어요.", "enDescription": "Stay awake and outrun the zombies. Set the fires, then race back to the gate to escape."},
    "lt-648541967": {"enTitle": "Yukwae Research Institute’s Toy Maker", "koDescription": "선물을 받을 아이의 이름과 외모를 신청서에 적어 넣으세요. 뜨개 인형이 나오면 카드로 저장할 수 있어요.", "enDescription": "Fill in an order form with the child’s name and what they look like. If the machine makes a knitted doll, you can save it as a card.", "koTitle": "유쾌연구소의 장난감 메이커"},
    "lt-648541966": {"enTitle": "Fox Garden", "koDescription": "상담실 창 너머 여우의 정원에 식물을 심고 가꿔 보세요.", "enDescription": "Plant and grow things in the fox’s garden outside the counseling room window."},
    "lt-649225579": {"enTitle": "Ho Yuwon’s Office", "koDescription": "호유원의 이사실에서 숨겨진 파일을 찾아보세요. 단서를 모아 그가 돌아오기 전에 빠져나가야 해요.", "enDescription": "Search Director Ho’s office for hidden files. Piece together the clues and get out before he returns."},
    "lt-648543109": {"enTitle": "Jeongdo Law Firm", "koDescription": "법무법인 정도의 3D 로비로 들어가 소개, 구성원, 업무 실적을 살펴보세요", "enDescription": "Enter Jeongdo Law Firm’s 3D lobby and explore the firm, its people, and its work."},
  };
  const rightsCopy = {
    "괴담출근": {"ko": "괴담출근 작품은 백덕수의 웹소설 《괴담에 떨어져도 출근을 해야 하는구나》를 바탕으로 만든 비공식 비영리 팬 창작입니다. 원작의 권리는 해당 권리자에게 있습니다.", "en": "The GSGW works are unofficial, non-commercial fan creations based on Baek Deok-su’s web novel Got dropped into a ghost story, still gotta work. Rights to the original work belong to their respective holders."},
    "변호됨": {"ko": "법무법인 정도는 웹소설 《너희들은 변호됐다》를 바탕으로 만든 비공식 비영리 팬 창작입니다. 원작의 권리는 해당 권리자에게 있습니다.", "en": "Jeongdo Law Firm is an unofficial, non-commercial fan creation based on the web novel You Have Been Defended. Rights to the original work belong to their respective holders."},
  };

  function apply() {
    document.documentElement.lang = language;
    const attributes = {
      'data-en': 'textContent',
      'data-en-label': 'aria-label',
      'data-en-alt': 'alt',
      'data-en-content': 'content',
    };
    for (const [marker, target] of Object.entries(attributes)) {
      for (const el of document.querySelectorAll(`[${marker}]`)) {
        const values = originals.get(el) || {};
        const text = target === 'textContent';
        if (!(target in values)) values[target] = text ? el.textContent : el.getAttribute(target);
        originals.set(el, values);
        const value = t(values[target], el.getAttribute(marker));
        if (text) el.textContent = value;
        else el.setAttribute(target, value);
      }
    }
    const select = document.querySelector('#language');
    if (select) select.value = language;
  }

  window.ProfileLocale = {
    get language() { return language; },
    t,
    gameTitle: game => t(gameCopy[game.id]?.koTitle, gameCopy[game.id]?.enTitle) || game.title,
    gameDescription: game => t(gameCopy[game.id]?.koDescription, gameCopy[game.id]?.enDescription) || game.description,
    rightsNotice: topic => rightsCopy[topic]?.[language],
    init(onChange) {
      apply();
      document.querySelector('#language')?.addEventListener('change', event => {
        language = event.currentTarget.value;
        try { localStorage.setItem(key, language); } catch { /* Current page still switches. */ }
        apply();
        onChange();
      });
    },
  };
})();
