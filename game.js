(() => {
  'use strict';

  const { skills, course, capstone, workedExamples, alternateExamples, nextQuestion, rankedSprintQuestion, sprintTopicWindow, localizeSprintQuestion, challenge, challengeCode, lessonDeck, focusDeck, validAnswerFormat, matches, mistakeTip, displayAnswer, sprintChoices } = RushMath;
  const { primaryId, trophyRates, trophiesPerPrestige, practiceStreak, practiceBonus, trophyReward, nameKey, cleanName, playerId, profileList, rankedPlayers, dailyStreak, runSplits, splitDurations, comparePace, trophiesFor, trophiesByPlayer, prestigeStats, trophyBreakdown, collectSkills, focusSkills, lessonBests, unfinishedCheckpoint, questionKey, reviewAfter, validProgressSave, advancesProgress } = RushProgress;
  const { trophyPassMilestones, mergeTrophyClaims, trophyPassTarget, isDropMilestone, trophyPassPayout, trophyPassCoins, dailyCoinReward, profileActivity } = RushProgress;
  const { profileNameLimit, newProfileName } = RushProgress;
  const { trophyStandings, sprintAnswerLimit, countsTowardProgress, sprintNeedsTyping, answerSpamWindow, answerAttempt, recentAnswers, repeatsAnswer } = RushProgress;
  const main = document.querySelector('#main');
  const status = document.querySelector('#announcement');
  const soundButton = document.querySelector('.sound-button');
  const coinCount = document.querySelector('#coin-count');
  const leaveRunDialog = document.querySelector('#leave-run-dialog');
  const lessonCelebration = document.querySelector('#lesson-celebration');
  const prestigeDialog = document.querySelector('#prestige-reveal');
  const dropDialog = document.querySelector('#drop-dialog');
  const inboxDialog = document.querySelector('#inbox-dialog');
  let inbox = { messages: [] };
  let inboxRequest = 0;
  const languageKey = 'x-rush:language';
  let language = /^ru(?:-|$)/i.test(navigator.language || '') ? 'ru' : 'en';
  try {
    const saved = localStorage.getItem(languageKey);
    if (saved === 'en' || saved === 'ru') language = saved;
  } catch { /* The browser language also works without storage. */ }
  const ui = (english, russian) => language === 'ru' ? russian : english;
  const russian = globalThis.RushLearnRu;
  const chapterText = unit => language === 'ru' && russian ? russian.chapter(unit) : unit;
  const skillText = skill => language === 'ru' && russian ? russian.skill(skill) : skill;
  const topicText = topic => language === 'ru' && russian ? russian.topic(topic) : topic;
  const translatedAnswer = value => language === 'ru' && russian ? russian.answer(value) : value;
  function questionText(question) {
    if (language !== 'ru') return question;
    const localized = !question.wordProblem && russian?.question(question, displayAnswer);
    return localized && localized !== question ? localized : localizeSprintQuestion(question, language);
  }
  const cosmeticName = item => language === 'ru' && russian ? russian.cosmetic(item) : item.name;
  const requestMessage = (error, english, translated) => language === 'ru'
    ? russian?.message(error?.message, translated) || translated : error?.message || english;
  const colorLabel = id => ui(battle.nameColors[id].label, {
    white: 'Белый', gold: 'Золотой', mint: 'Мятный', ice: 'Голубой', lilac: 'Сиреневый', rose: 'Розовый',
  }[id]);
  const quickCheckLabel = () => ui('Quick check', 'Проверка');
  const stepLabel = (index, count) => ui(`Step ${index} of ${count}`, `Шаг ${index} из ${count}`);
  const levelText = level => ui(level, { Foundation: 'Базовый', Core: 'Средний', Advanced: 'Продвинутый' }[level] || level);
  const playerName = (name, id) => id === primaryId && name === 'You' ? ui('You', 'Вы') : name || ui('Player', 'Игрок');
  const prestigeLabel = level => ui(`Prestige ${formatScore(level)}`, `Престиж ${formatScore(level)}`);
  const prestigeRemaining = state => ui(`${formatScore(state.remaining)} to Prestige ${formatScore(state.level + 1)}`,
    `До престижа ${formatScore(state.level + 1)} осталось ${formatScore(state.remaining)}`);

  function updateLanguage() {
    if (document.documentElement) document.documentElement.lang = language;
    const labels = {
      home: ui('Play', 'Играть'), learn: ui('Learn', 'Обучение'), scores: ui('Rankings', 'Рейтинг'),
      profile: ui('Profile', 'Профиль'), shop: ui('Shop', 'Магазин'),
    };
    document.querySelectorAll('.main-nav button').forEach(button => {
      if (button.lastChild?.nodeType === 3 && Object.hasOwn(labels, button.dataset.action)) {
        button.lastChild.textContent = labels[button.dataset.action];
      }
    });
    const leaveLabels = {
      '.skip-link': ui('Skip to content', 'Перейти к содержимому'),
      '#leave-run-title': ui('Leave this run?', 'Выйти из раунда?'),
      '[data-action="keep-playing"]': ui('Keep playing', 'Продолжить игру'),
      '[data-action="confirm-leave-run"]': ui('Leave run', 'Выйти из раунда'),
      '#share-description': ui('Copy this and send it to a friend.', 'Скопируйте сообщение и отправьте его другу.'),
    };
    for (const [selector, label] of Object.entries(leaveLabels)) {
      const element = document.querySelector(selector);
      if (element) element.textContent = label;
    }
    const coinLabel = document.querySelector('.coin-balance .visually-hidden');
    if (coinLabel) coinLabel.textContent = ui('Coins ', 'Монеты ');
    for (const [selector, label] of [
      ['.brand', ui('X rush home', 'Главная X rush')],
      ['.main-nav', ui('Main navigation', 'Основное меню')],
      ['#sources [data-action="close-dialog"]', ui('Close', 'Закрыть')],
      ['#share-dialog [data-action="close-share"]', ui('Close', 'Закрыть')],
      ['#share-message', ui('Challenge message', 'Сообщение для друга')],
    ]) document.querySelector(selector)?.setAttribute('aria-label', label);
    updateInboxBadge();
    const inboxTitle = document.querySelector('#inbox-title');
    if (inboxTitle) inboxTitle.textContent = ui('Inbox', 'Входящие');
    inboxDialog?.querySelector('[data-action="close-inbox"]')?.setAttribute('aria-label', ui('Close', 'Закрыть'));
    if (inboxDialog?.open) renderInbox();
    const sourcesLink = document.querySelector('[data-action="sources"] .sources-label');
    const sourcesTitle = document.querySelector('#sources-title');
    const sourcesIntro = document.querySelector('#sources-intro');
    const sourcesBook = document.querySelector('#sources-book');
    const sourcesLabel = ui('Curriculum sources', 'Источники курса');
    if (sourcesLink) sourcesLink.textContent = sourcesLabel;
    if (sourcesTitle) sourcesTitle.textContent = sourcesLabel;
    if (sourcesIntro) sourcesIntro.textContent = ui('Original problems follow a progression from prealgebra through Algebra 1.', 'Авторские задачи охватывают темы от основ математики до начального курса алгебры.');
    if (sourcesBook) sourcesBook.textContent = ui(' by Yuri Makarychev, Nora Mindyuk, Konstantin Neshkov, and Svetlana Suvorova. 16th edition, Prosveshchenie, 2024. The Learning Path follows its six chapters.', ' Ю. Н. Макарычева, Н. Г. Миндюк, К. И. Нешкова и С. Б. Суворовой. 16-е издание, «Просвещение», 2024. Курс следует шести главам учебника.');
    for (const [selector, label] of [
      ['#sources cite', ui('Mathematics: Algebra, Grade 7, Basic Level', 'Математика. Алгебра. 7 класс. Базовый уровень')],
      ['#sources-prealgebra', ui('OpenStax Prealgebra 2e ↗', 'OpenStax · Основы алгебры, 2-е издание ↗')],
      ['#sources-algebra', ui('OpenStax Elementary Algebra 2e ↗', 'OpenStax · Начальная алгебра, 2-е издание ↗')],
      ['#sources-curriculum', ui('Illustrative Mathematics Algebra 1 learning targets ↗', 'Illustrative Mathematics · Цели курса алгебры ↗')],
      ['#sources-equations', ui('Brilliant’s equation-balancing lessons ↗', 'Brilliant · Уроки решения уравнений ↗')],
    ]) {
      const element = document.querySelector(selector);
      if (element) element.textContent = label;
    }
    updateSound();
  }

  function languageSettingsMarkup() {
    return `<section class="panel setup-panel language-settings" aria-labelledby="language-heading">
      <h2 id="language-heading">${ui('Settings', 'Настройки')}</h2>
      <label for="profile-language">${ui('Language', 'Язык')}</label>
      <select id="profile-language">
        <option value="en" lang="en"${language === 'en' ? ' selected' : ''}>English</option>
        <option value="ru" lang="ru"${language === 'ru' ? ' selected' : ''}>Русский</option>
      </select>
    </section>`;
  }

  function updateInboxBadge() {
    const control = document.querySelector('.inbox-button');
    if (!control) return;
    const unread = inbox.messages.filter(message => message.readAt === undefined).length;
    const label = ui('Inbox', 'Входящие');
    const description = unread ? ui(`Inbox, ${unread} unread`, `Входящие, непрочитанных: ${unread}`) : label;
    control.setAttribute('aria-label', description);
    control.title = description;
    control.querySelector('.inbox-label').textContent = label;
    const badge = control.querySelector('#inbox-unread');
    badge.hidden = !unread;
    badge.textContent = unread ? (unread > 99 ? '99+' : formatScore(unread)) : '';
  }

  function renderInbox() {
    const contents = inboxDialog?.querySelector('#inbox-contents');
    if (!contents) return;
    const state = inbox.error || (!inbox.accountId ? ui('Sign in to receive account messages.', 'Войдите, чтобы получать сообщения аккаунта.')
      : !inbox.loaded ? ui('Loading messages…', 'Загружаем сообщения…')
      : !inbox.messages.length ? ui('No account messages yet.', 'Сообщений пока нет.') : '');
    const messages = inbox.messages.map(message => {
      const unread = message.readAt === undefined;
      const warning = message.kind === 'fair-play-warning';
      const title = warning ? ui('Fair Play Warning', 'Предупреждение о честной игре') : (message.title || ui('Account message', 'Сообщение аккаунта'));
      const body = warning ? ui('X Rush detected repeated answers in a ranked Sprint. Solve each problem yourself and choose or type your answer deliberately.',
        'X Rush обнаружила повторные ответы в рейтинговом спринте. Решайте каждую задачу самостоятельно и внимательно выбирайте или вводите ответ.') : message.body;
      const date = new Date(message.receivedAt).toISOString();
      return `<li${unread ? ' class="unread"' : ''}><h3>${escape(title)}</h3><time datetime="${date}">${formatDate(date.slice(0, 10))}</time>
        ${body ? `<p>${escape(body)}</p>` : ''}${unread ? `<button type="button" class="text-button" data-action="read-inbox" data-id="${escape(message.id)}">${ui('Mark as read', 'Отметить прочитанным')}</button>` : ''}</li>`;
    }).join('');
    contents.innerHTML = `${state ? `<p role="status" class="inbox-status">${escape(state)}</p>` : ''}
      ${messages ? `<ul class="inbox-messages" aria-label="${ui('Messages', 'Сообщения')}">${messages}</ul>` : ''}
      <section class="inbox-rules" aria-labelledby="inbox-fair-play"><h3 id="inbox-fair-play">${ui('Fair Play Guidelines', 'Правила честной игры')}</h3>
        <ul><li>${ui('Solve ranked problems on your own. Looking up answers on Google, using AI to solve them, or asking someone else for answers is forbidden.', 'Решайте рейтинговые задачи самостоятельно. Запрещено искать ответы в Google, использовать ИИ для решения или просить подсказки у других людей.')}</li>
        <li>${ui('Choose or type an answer after reading the problem. Spamming guesses and using auto-clickers or macros are forbidden.', 'Выбирайте или вводите ответ после прочтения задачи. Запрещены спам ответами, автокликеры и макросы.')}</li>
        <li>${ui('X Rush checks for repeated-answer patterns and sends a warning here when it detects one in a ranked Sprint.', 'X Rush проверяет повторные ответы и присылает сюда предупреждение при обнаружении такого поведения в рейтинговом спринте.')}</li></ul></section>`;
  }

  async function refreshInbox(messageId) {
    const accountId = online?.account?.id;
    if (inbox.accountId !== accountId) inbox = { accountId, messages: [] };
    if (inbox.writing) return;
    const request = ++inboxRequest;
    inbox.error = '';
    updateInboxBadge();
    if (inboxDialog?.open && !messageId) renderInbox();
    if (!accountId || !online.inbox) return;
    inbox.writing = Boolean(messageId);
    try {
      const result = await online.inbox(messageId);
      if (request !== inboxRequest || online.account?.id !== accountId || result.accountId !== accountId) return;
      inbox = { accountId, messages: result.messages, loaded: true };
    } catch (error) {
      if (request !== inboxRequest || online.account?.id !== accountId) return;
      inbox.error = requestMessage(error, 'Couldn’t load your inbox. Reopen it to try again.', 'Не удалось загрузить сообщения. Откройте входящие ещё раз.');
    } finally {
      if (request === inboxRequest) inbox.writing = false;
    }
    updateInboxBadge();
    if (inboxDialog?.open) {
      renderInbox();
      if (messageId) (inboxDialog.querySelector('[data-action="read-inbox"]') || inboxDialog.querySelector('[data-action="close-inbox"]'))?.focus();
    }
  }

  function openInbox() {
    if (!inboxDialog?.open) {
      if (!inboxDialog) return;
      renderInbox();
      inboxDialog.showModal();
    }
    refreshInbox();
  }
  const scorePrefix = 'x-rush:score:';
  const timedRunKey = 'x-rush:timed-run-v1';
  const dailyAttemptPrefix = 'x-rush:daily-attempt:';
  const dailyRequestPrefix = 'x-rush:daily-request:';
  const sprintPeriodKey = 'x-rush:sprint-ranking-period';
  const profilePrefix = 'x-rush:profile:';
  const activeProfileKey = 'x-rush:active-profile';
  const backupSourcePrefix = 'x-rush:backup-source:';
  const guidedProgressPrefix = 'x-rush:guided-progress:';
  const accountDirtyPrefix = 'x-rush:account-progress-dirty:';
  const reviewUpdatedPrefix = 'x-rush:review-updated:';
  const reviewPrefix = 'x-rush:review:';
  const trophyClaimsPrefix = 'x-rush:trophy-claims:';
  const duelAdjustmentPrefix = 'x-rush:duel-adjustment:';
  const coinAsset = 'assets/x-rush-coin.png';
  const soundKey = 'x-rush:sound';
  const hapticsKey = 'x-rush:haptics';
  const keypadKey = 'x-rush:keypad';
  const duration = 60000;
  const prestigeBuildSeconds = 2.64;
  const battlePrestigeImpact = 1.65;
  const pointsPerSolve = 100;
  const reviewBatchSize = 5;
  const dayMs = 24 * 60 * 60 * 1000;
  const weekMs = 7 * dayMs;
  const graphWidth = 360;
  const graphHeight = 340;
  const graphStep = 27;
  const modes = {
    get sprint() { return ui('Speed Sprint', 'Спринт'); },
    get daily() { return ui('Daily Challenge', 'Задание дня'); },
    get trophies() { return ui('Total Trophies', 'Всего трофеев'); },
    get practice() { return ui('Practice Lab', 'Тренировка'); },
  };
  const visibleRankedModes = ['sprint', 'daily'];
  const rankingTabs = [...visibleRankedModes, 'trophies'];
  const navOrder = ['play', 'learn', 'scores', 'profile', 'shop'];
  const shopInventories = new Map();
  const guestDropPrefix = 'x-rush:drops:';
  const sessionDrops = new Map();
  let dropScreen;
  let dropCharge;
  let purchasingShopItem = false;
  let shopCategory = 'card';
  const practiceLevels = Object.keys(trophyRates);
  const [numberFormat, russianNumberFormat] = ['en', 'ru'].map(locale => new Intl.NumberFormat(locale));
  const [prestigePercent, russianPrestigePercent] = ['en', 'ru'].map(locale => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }));
  const formatScore = number => ui(numberFormat, russianNumberFormat).format(number);
  const formatPrestigePercent = fraction => ui(prestigePercent, russianPrestigePercent).format(fraction);
  const accuracyOf = ({ correct, total }) => total ? Math.round(correct / total * 100) : 0;
  const usesCountdown = mode => visibleRankedModes.includes(mode);
  const today = () => new Date(Date.now()).toISOString().slice(0, 10);
  const challengeDate = new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const russianChallengeDate = new Intl.DateTimeFormat('ru', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const formatDate = date => ui(challengeDate, russianChallengeDate).format(new Date(`${date}T00:00:00Z`));
  const dateOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  const [matchDate, russianMatchDate] = ['en', 'ru'].map(locale => new Intl.DateTimeFormat(locale, dateOptions));
  const [archiveDate, russianArchiveDate] = ['en', 'ru'].map(locale => new Intl.DateTimeFormat(locale, { ...dateOptions, timeZone: 'UTC' }));
  const weekday = new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' });
  const russianWeekday = new Intl.DateTimeFormat('ru', { weekday: 'short', timeZone: 'UTC' });
  const validTime = ms => Number.isFinite(ms) && ms >= 0;
  const seconds = ms => validTime(ms) ? ui(`${(ms / 1000).toFixed(2)}s`, `${(ms / 1000).toFixed(2).replace('.', ',')} с`) : '—';
  const newId = () => globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  const progressLockName = id => `x-rush:progress:${id}`;
  const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  const icon = name => `<span class="icon ${name}" aria-hidden="true"></span>`;
  const button = (label, action, style = 'secondary') => `<button type="button" class="button ${style}" data-action="${action}">${label}</button>`;
  const arrow = '<span class="arrow" aria-hidden="true">↗</span>';
  const online = globalThis.RushOnline;
  const battle = globalThis.RushBattle;
  const battleLoadoutPrefix = 'x-rush:battle-loadout:';
  const sessionLoadouts = new Map();
  let collectionTab = 'card';
  let collectionProfileId;
  let collectionSlot = null;
  let pendingBadge = '';
  let shownProfileCard;
  let rankRequest = 0;
  let accountMode = 'login';
  let accountSessionChecked = false;
  let startingRanked = false;
  const sessionScores = new Map();
  let scoreCache = new Map();
  const sessionProfiles = new Map();
  const sessionReviews = new Map();
  const sessionTrophyClaims = new Map();
  const sessionDuelAdjustments = new Map();
  const backupSources = new Map();
  const sessionGuidedProgress = new Map();
  const pendingAccountProgress = new Map();
  const checkedAccountSaves = new Set();
  const sessionReviewVersions = new Map();
  const sessionDailyAttempts = new Set();
  const pendingDailyRequests = new Map();
  let activeProfileId = primaryId;
  let board = 'sprint';
  let sprintPeriod = 'all';
  let run = null;
  let result = null;
  let cancelTrophyCollection;
  let accountProgressTimer;
  let postingAccountProgress;
  let readingAccountProgress;
  let accountNextSaveAt = 0;
  let keepaliveAccountRevision;
  let accountRetryAt = 0;
  let accountRetryDelay = 0;
  let restoringAccountProgress = false;
  let visibleScreen;
  let timer = null;
  let pendingRunNavigation = null;
  let audioContext;
  let prestigeMix;
  let battlePrestigePlaying = false;
  let sound = false;
  let coinClaim;
  let haptics = true;
  let keypadPreference = null;

  try {
    sound = localStorage.getItem(soundKey) === 'on';
    haptics = localStorage.getItem(hapticsKey) !== 'off';
    const savedKeypad = localStorage.getItem(keypadKey);
    if (savedKeypad === 'on' || savedKeypad === 'off') keypadPreference = savedKeypad === 'on';
    activeProfileId = localStorage.getItem(activeProfileKey) || primaryId;
  } catch { /* Storage can be disabled. */ }
  try {
    if (sessionStorage.getItem(sprintPeriodKey) === 'week') sprintPeriod = 'week';
  } catch { /* The tab may block storage. */ }

  function validDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return false;
    const value = new Date(`${date}T00:00:00Z`);
    return Number.isFinite(value.getTime()) && value.toISOString().slice(0, 10) === date && date <= today();
  }

  const route = new URLSearchParams(location.search);
  const sharedDate = route.get('daily');
  let dailyDate = validDate(sharedDate) ? sharedDate : today();
  let sharedDailyTarget = null;
  let observedDailyDate = today();
  let dailyRefreshTimer;
  let guidedSwipe;

  function parseScore(raw) {
    try {
      const record = JSON.parse(raw);
      if (record && (Object.hasOwn(modes, record.mode) || record.mode === 'duel') && Number.isFinite(record.score)
        && Number.isSafeInteger(record.correct) && record.correct >= 0) {
        if (record.mode === 'daily' || record.mode === 'duel') {
          if (!Number.isSafeInteger(record.total) || record.total < 1) record.total = 10;
        }
        if (!Number.isSafeInteger(record.longest) || record.longest < 0) record.longest = 0;
        return record;
      }
    } catch { /* Ignore damaged records. */ }
  }

  function readScoreEntries() {
    const records = new Map(sessionScores);
    const cache = new Map();
    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (!key?.startsWith(scorePrefix) || records.has(key)) continue;
        const raw = localStorage.getItem(key);
        const known = scoreCache.get(key);
        const entry = known && known.raw === raw ? known : { raw, record: parseScore(raw) };
        cache.set(key, entry);
        if (entry.record) records.set(key, entry.record);
      }
      scoreCache = cache;
    } catch { /* The current session still has its own scores. */ }
    return records;
  }

  function validDuelAdjustment(value) {
    return value && Number.isSafeInteger(value.trophies) && Number.isSafeInteger(value.games) && value.games > 0;
  }

  function duelAdjustment(profileId) {
    const pending = sessionDuelAdjustments.get(profileId);
    try {
      const saved = JSON.parse(localStorage.getItem(duelAdjustmentPrefix + profileId));
      if (validDuelAdjustment(saved) && saved.games >= (pending?.games || 0)) return saved;
    } catch { /* The latest confirmed result is also kept in this tab. */ }
    return pending;
  }

  function rememberDuelAdjustment(accountId, value) {
    if (!accountId || !validDuelAdjustment(value)) return false;
    const id = `account:${accountId}`;
    if (value.games <= (duelAdjustment(id)?.games || 0)) return false;
    sessionDuelAdjustments.set(id, value);
    try { localStorage.setItem(duelAdjustmentPrefix + id, JSON.stringify(value)); }
    catch { /* Other devices can still load the result from the account. */ }
    return true;
  }

  function readScores() {
    const records = [...readScoreEntries().values()].filter(countsTowardProgress);
    const profileId = accountProfileId(online?.account);
    const adjustment = profileId && duelAdjustment(profileId);
    if (adjustment?.trophies) records.push({ profileId, mode: 'onlineDuel', trophies: adjustment.trophies, correct: 0 });
    return records;
  }

  function saveScore(record, key = `${scorePrefix}${newId()}`) {
    const id = playerId(record);
    if (!restoringAccountProgress && id.startsWith('account:') && key.startsWith(`${scorePrefix}account-`)) {
      record = { ...record, cloudEdited: true };
    }
    queueAccountProgress(id);
    try {
      localStorage.setItem(key, JSON.stringify(record));
      sessionScores.delete(key);
      return true;
    } catch {
      sessionScores.set(key, record);
      return false;
    }
  }

  function hasSavedScore(key) {
    try { return sessionScores.has(key) || localStorage.getItem(key) !== null; }
    catch { return sessionScores.has(key); }
  }

  async function withStorageLock(name, work) {
    let lockGranted = false;
    try {
      await navigator.locks.request(name, () => {
        lockGranted = true;
        work();
      });
    } catch (error) {
      if (lockGranted) console.error(error);
      else work();
    }
  }

  function readProfiles(records = readScores()) {
    const saved = new Map();
    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);
        if (!key?.startsWith(profilePrefix)) continue;
        try {
          const profile = JSON.parse(localStorage.getItem(key));
          if (profile?.id === key.slice(profilePrefix.length) && cleanName(profile.name)) saved.set(profile.id, profile);
        } catch { /* Ignore damaged profiles. */ }
      }
    } catch { /* Session profiles are available without storage. */ }
    for (const [id, profile] of sessionProfiles) saved.set(id, profile);
    return profileList(records, saved.values());
  }

  function activeProfile(profiles = readProfiles()) {
    const account = online?.account;
    if (account) {
      const id = accountProfileId(account);
      return profiles.find(profile => profile.id === id) || { id, name: account.name };
    }
    if (activeProfileId.startsWith('account:') && activeProfileId !== accountProfileId(online?.account)) return profiles[0];
    return profiles.find(profile => profile.id === activeProfileId) || profiles[0];
  }

  function accountProfileId(account) { return account ? `account:${account.id}` : ''; }

  function selectProfile(id) {
    activeProfileId = id;
    try { localStorage.setItem(activeProfileKey, id); } catch { /* Continue with the current profile. */ }
  }

  function saveProfile(profile) {
    try {
      localStorage.setItem(profilePrefix + profile.id, JSON.stringify(profile));
      sessionProfiles.delete(profile.id);
    } catch { sessionProfiles.set(profile.id, profile); }
  }

  function readBattleLoadout(id) {
    if (sessionLoadouts.has(id)) return sessionLoadouts.get(id);
    try {
      const loadout = JSON.parse(localStorage.getItem(battleLoadoutPrefix + id));
      if (battle.validLoadout(loadout)) return loadout;
    } catch { /* Continue with an empty card. */ }
    return battle.emptyLoadout;
  }

  function writeBattleLoadout(id, loadout) {
    try {
      localStorage.setItem(battleLoadoutPrefix + id, JSON.stringify(loadout));
      sessionLoadouts.delete(id);
    } catch { sessionLoadouts.set(id, loadout); }
  }

  function battleProfiles(records = readScores()) {
    return readProfiles(records).filter(profile => !profile.id.startsWith('account:') || profile.id === accountProfileId(online?.account));
  }

  function earnedSince(records, id, baseline = []) {
    return battle ? battle.earnedBadges(records, id, today()).filter(badge => !baseline.includes(badge)) : [];
  }

  function badgeRewardMarkup(ids, profileId) {
    if (!ids.length) return '';
    const badges = battle.badges.filter(badge => ids.includes(badge.id))
      .map(badge => language === 'ru' && russian ? russian.badge(badge) : badge);
    return `<section class="battle-award" aria-labelledby="badge-reveal-title">
      <h2 class="eyebrow" id="badge-reveal-title">${badges.length === 1 ? ui('New badge', 'Новый значок') : ui('New badges', 'Новые значки')}</h2>
      <ul>${badges.map(badge => `<li><span class="badge-reveal-icon"><img src="${battle.assets.badge[badge.id]}" alt="" width="64" height="64"></span>
        <div><h3>${badge.name}</h3>${rarityMarkup(badge.rarity)}<p>${badge.goal}</p></div></li>`).join('')}</ul>
      <button class="text-button" type="button" data-action="battle-collection" data-type="badge" data-profile="${escape(profileId)}">${ui('Equip badges →', 'Выбрать значки →')}</button>
    </section>`;
  }

  function battleCardMarkup(profile, records, options) {
    const loadout = readBattleLoadout(profile.id);
    const earned = battle.earnedBadges(records, profile.id, today());
    const owned = ownedCosmetics(profile.id);
    const badges = battle.badgeSlots(loadout).map(badge => earned.includes(badge) ? badge : null);
    return equippedCardMarkup({
      ...profile, badges, avatar: battle.equippedAvatar(loadout, earned, owned),
      background: battle.canEquipArt('background', loadout.background, earned, loadout, owned) ? loadout.background : '',
      trophies: trophiesFor(records, profile.id), nameColor: loadout.nameColor,
      title: battle.equippedTitle(loadout, records, profile.id, owned),
    }, options);
  }

  function battleTitleMarkup(title) {
    return `<span class="battle-player-title" data-title-tone="${title.rarity || 'quest'}">${cosmeticName(title)}</span>`;
  }

  function equippedCardMarkup(profile, { editable = false, profileView = false, revealPrestige = false } = {}) {
    const name = playerName(profile.name, profile.id);
    const slots = profile.badges.map((id, index) => {
      const item = battle.badges.find(badge => badge.id === id);
      const contents = item ? `<img src="${battle.assets.badge[item.id]}" alt="" width="48" height="48">`
        : '<span class="battle-empty-slot" aria-hidden="true"></span>';
      const contentsLabel = item ? cosmeticName(item) : ui('Empty', 'Пусто');
      const label = ui(`Badge slot ${index + 1}: ${contentsLabel}`, `Ячейка значка ${index + 1}: ${contentsLabel}`);
      if (!editable) return `<li aria-label="${label}">${contents}</li>`;
      const selected = index === collectionSlot;
      return `<li><button type="button" class="battle-slot" data-action="battle-edit-slot" data-slot="${index}" data-profile="${escape(profile.id)}"
        aria-pressed="${selected}" aria-label="${ui('Edit badge slot', 'Изменить ячейку значка')} ${index + 1}: ${contentsLabel}" title="${label}">${contents}</button></li>`;
    });
    const avatar = Object.hasOwn(battle.assets.card, profile.avatar) ? profile.avatar : battle.defaultAvatar;
    const rarity = battle.cards.find(item => item.id === avatar).rarity;
    const background = Object.hasOwn(battle.assets.background, profile.background)
      ? `<img class="battle-art-background" src="${battle.assets.background[profile.background]}" alt="">` : '';
    const { trophies } = profile;
    const title = battle.titles.find(item => item.id === profile.title);
    const level = prestigeStats(trophies).level;
    const nameColor = Object.hasOwn(battle.nameColors, profile.nameColor) ? battle.nameColors[profile.nameColor].hex : battle.nameColors.white.hex;
    const nameTag = profileView ? 'h1' : 'h2';
    const titleTarget = profileView ? ' data-view-title tabindex="-1"' : '';
    return `<article class="battle-card" aria-label="${escape(ui(`${name}’s battle card`, name === 'Вы' && profile.id === primaryId ? 'Ваша боевая карточка' : `Боевая карточка игрока ${name}`))}" data-rarity="${rarity}">
      ${level ? battlePrestigeMarkup(level, { editable, reveal: revealPrestige }) : ''}
      <div class="battle-pennant" aria-hidden="true"><div class="battle-art">${background}<img class="battle-art-card" src="${battle.assets.card[avatar]}" alt=""></div></div>
      <div class="battle-nameplate" style="--battle-name-ink:${nameColor}"><${nameTag}${titleTarget} title="${escape(name)}">${escape(name)}</${nameTag}>
        ${title ? battleTitleMarkup(title) : ''}
        <span class="battle-name-divider" aria-hidden="true"></span>
        <p><span class="visually-hidden">${ui('Trophies', 'Трофеи')}</span>${icon('trophy')}<span>${formatScore(trophies)}</span></p></div>
      <ul class="battle-sockets" aria-label="${ui('Badge slots', 'Ячейки значков')}">${slots.join('')}</ul>
    </article>`;
  }

  function titleCollectionMarkup(profileId, selected, titleProgress, owned) {
    const option = title => {
      const unlocked = battle.canEquipTitle(title.id, titleProgress, owned);
      const equipped = unlocked && selected === title.id;
      const drop = title.rarity && battle.dropTiers.find(tier => tier.id === title.rarity);
      const condition = drop
        ? ui(`Found in ${drop.label} X Drops`, `Награда из икс-дропа · ${rarityLabel(drop)}`)
        : ui(title.goal, title.goalRu);
      const detail = drop ? (unlocked ? '' : ui('Locked', 'Закрыто')) : `${Math.min(titleProgress[title.id], title.target)} / ${title.target}`;
      return `<li class="battle-title-option${equipped ? ' equipped' : ''}">
        <div>${battleTitleMarkup(title)}<small>${condition}</small>${detail ? `<span class="battle-title-detail">${detail}</span>` : ''}</div>
        ${unlocked ? `<button class="button secondary" type="button" data-action="battle-equip" data-item="${title.id}" data-type="title" data-profile="${escape(profileId)}"
          aria-label="${ui('Equip', 'Выбрать')} ${cosmeticName(title)}" aria-pressed="${equipped}">${equipped ? ui('Equipped', 'Выбран') : ui('Equip', 'Выбрать')}</button>` : ''}</li>`;
    };
    const groups = [
      [ui('Hard quests', 'Сложные задания'), battle.titles.filter(title => title.target)],
      [ui('X Drops', 'Икс-дропы'), battle.titles.filter(title => title.rarity)],
    ];
    return `<div class="battle-title-gallery">${groups.map(([heading, titles]) => `<section aria-label="${heading}">
      <h2>${heading}</h2><ul>${titles.map(option).join('')}</ul></section>`).join('')}</div>`;
  }

  function showBattleCollection(id, { keepPosition = false, focus, slot } = {}) {
    if (!battle) return;
    stopRun();
    const records = readScores();
    const profiles = battleProfiles(records);
    const profile = profiles.find(candidate => candidate.id === id) || activeProfile(profiles);
    const previousName = keepPosition && collectionProfileId === profile.id && main.querySelector('#battle-player-name');
    const name = previousName && previousName.value !== previousName.dataset.savedName ? previousName.value : profile.name;
    if (collectionProfileId !== profile.id || slot !== undefined) pendingBadge = '';
    collectionSlot = slot === undefined ? collectionProfileId === profile.id ? collectionSlot : null : slot;
    collectionProfileId = profile.id;
    const loadout = readBattleLoadout(profile.id);
    const nameColor = loadout.nameColor ?? 'white';
    const slots = battle.badgeSlots(loadout);
    const tabs = { card: [ui('Avatar', 'Аватар'), battle.cards], background: [ui('Background', 'Фон'), battle.backgrounds], badge: [ui('Badges', 'Значки'), battle.badges],
      title: [ui('Titles', 'Титулы'), battle.titles] };
    const [label, items] = tabs[collectionTab];
    const badges = collectionTab === 'badge';
    const titles = collectionTab === 'title';
    const earned = battle.earnedBadges(records, profile.id, today());
    const owned = ownedCosmetics(profile.id);
    const titleProgress = titles ? battle.titleProgress(records, profile.id) : null;
    const unlockedTitles = titles ? items.filter(item => battle.canEquipTitle(item.id, titleProgress, owned)).length : 0;
    const selectedArt = collectionTab === 'card' ? battle.equippedAvatar(loadout, earned, owned) : loadout.background;
    const clearLabel = {
      badge: collectionSlot !== null && slots[collectionSlot] ? ui(`Clear slot ${collectionSlot + 1}`, `Очистить ячейку ${collectionSlot + 1}`) : '',
      card: selectedArt !== battle.defaultAvatar ? ui('Use default avatar', 'Вернуть стандартный аватар') : '',
      background: loadout.background ? ui('Clear background', 'Убрать фон') : '',
      title: loadout.title ? ui('Clear title', 'Убрать титул') : '',
    }[collectionTab];
    const clear = clearLabel ? `<button class="text-button" type="button" data-action="battle-equip" data-item="" data-type="${collectionTab}" data-profile="${escape(profile.id)}">${clearLabel}</button>` : '';
    const option = (item) => {
      const locked = badges ? !earned.includes(item.id) : !battle.canEquipArt(collectionTab, item.id, earned, loadout, owned);
      const equippedSlot = badges ? slots.indexOf(item.id) : -1;
      const equipped = !locked && (badges ? equippedSlot >= 0 : selectedArt === item.id);
      const image = `<img src="${battle.assets[collectionTab][item.id]}" alt="" loading="lazy">`;
      const state = locked ? (item.price ? ui('In Shop', 'В магазине') : ui('Locked', 'Закрыто'))
        : equippedSlot >= 0 ? ui(`Equipped · Slot ${equippedSlot + 1}`, `Выбран · Ячейка ${equippedSlot + 1}`)
          : equipped ? ui('Equipped', 'Выбрано') : badges ? ui('Earned', 'Получено') : ui('Select', 'Выбрать');
      const goalBadge = badges ? item : locked ? battle.badges.find(badge => badge.id === item.badge) : null;
      const goal = goalBadge && (language === 'ru' && russian ? russian.badge(goalBadge) : goalBadge).goal;
      const marker = `<span class="battle-access ${locked ? 'is-locked' : 'is-unlocked'}" aria-hidden="true">${locked ? '' : '✓'}</span>`;
      const content = `${marker}${image}<strong>${cosmeticName(item)}</strong>${rarityMarkup(item.rarity)}${goal ? `<small>${goal}</small>` : ''}<span class="battle-item-status">${state}</span>`;
      if (locked) return `<li class="battle-item locked">${content}</li>`;
      const equip = `data-action="battle-equip" data-item="${item.id}" data-type="${collectionTab}" data-profile="${escape(profile.id)}"`;
      if (!badges) return `<li><button class="battle-item" type="button" ${equip} aria-pressed="${equipped}">${content}</button></li>`;
      const remove = equipped && (collectionSlot === null || collectionSlot === equippedSlot);
      const action = remove ? ui('Remove', 'Убрать') : equipped ? ui('Move', 'Переместить') : ui('Equip', 'Выбрать');
      const needsSlotChoice = !equipped && collectionSlot === null && !slots.includes(null);
      const choosingSlot = needsSlotChoice && pendingBadge === item.id;
      return `<li class="battle-item${equipped ? ' equipped' : ''}">${content}
        <button class="button secondary battle-item-action" type="button" ${equip}${remove ? ' data-remove="true"' : ''}
          aria-label="${action} ${cosmeticName(item)}"${needsSlotChoice ? ` aria-expanded="${choosingSlot}"` : ''}>${action}</button>
        ${choosingSlot ? `<div class="battle-replacements" role="group" aria-label="${ui('Choose a slot for', 'Выберите ячейку для значка')} ${cosmeticName(item)}">
          <strong>${ui('Replace a badge', 'Заменить значок')}</strong>${slots.map((id, index) => {
            const name = cosmeticName(battle.badges.find(badge => badge.id === id));
            return `<button type="button" class="button secondary" ${equip} data-slot="${index}" data-replaces="${id}">${ui('Slot', 'Ячейка')} ${index + 1} · ${name}</button>`;
          }).join('')}<button type="button" class="text-button" data-action="battle-cancel-badge">${ui('Cancel', 'Отмена')}</button>
        </div>` : ''}</li>`;
    };
    render(`<div class="screen battle-collection">
      <button class="back-link" type="button" data-action="battle-back">${ui('← Back to profile', '← Назад в профиль')}</button>
      <section class="panel battle-collection-head"><div class="setup-heading pink">
        <h1 data-view-title tabindex="-1">${ui('Edit battle card', 'Изменить боевую карточку')}</h1>
        <p>${titles ? ui(`${unlockedTitles} of ${items.length} titles unlocked`, `Открыто титулов: ${unlockedTitles} из ${items.length}`) : ui(`${earned.length} of ${battle.badges.length} badges earned`, `Получено значков: ${earned.length} из ${battle.badges.length}`)}</p>
      </div>
      <form class="battle-name-form" data-form="rename-profile" data-profile="${escape(profile.id)}" style="--battle-name-ink:${battle.nameColors[nameColor].hex}">
        <label for="battle-player-name">${ui('Your name', 'Ваше имя')}</label>
        <input id="battle-player-name" name="name" value="${escape(name)}" data-saved-name="${escape(profile.name)}" maxlength="${profileNameLimit}" autocomplete="off" required>
        <details class="battle-name-colors">
          <summary class="button secondary" aria-label="${ui('Name color', 'Цвет имени')}, ${colorLabel(nameColor)}"><span class="battle-color-swatch" aria-hidden="true"></span>${ui('Color', 'Цвет')}</summary>
          <div class="battle-color-options" role="group" aria-label="${ui('Name colors', 'Цвета имени')}">${Object.entries(battle.nameColors).map(([id, color]) =>
            `<button type="button" class="battle-color-choice" data-action="battle-name-color" data-color="${id}" style="--battle-name-ink:${color.hex}" aria-pressed="${id === nameColor}">
              <span class="battle-color-swatch" aria-hidden="true"></span>${colorLabel(id)}</button>`).join('')}</div>
        </details>
        <button class="button secondary" type="submit">${ui('Save', 'Сохранить')}</button>
      </form>
      ${battleCardMarkup({ ...profile, name: cleanName(name) || profile.name }, records, { editable: true })}</section>
      <nav class="ranking-tabs battle-tabs" aria-label="${ui('Battle card editor', 'Редактор боевой карточки')}">${Object.entries(tabs).map(([type, [title]]) =>
        `<button type="button" aria-pressed="${type === collectionTab}" data-action="battle-tab" data-type="${type}" data-profile="${escape(profile.id)}">${title}</button>`).join('')}</nav>
      ${badges || clear ? `<div class="battle-clear">${badges ? `<p>${collectionSlot !== null ? ui(`Editing slot ${collectionSlot + 1}`, `Редактируется ячейка ${collectionSlot + 1}`)
        : slots.includes(null) ? ui('Equip a badge to fill the next empty slot.', 'Выберите значок для свободной ячейки.') : ui('Equip a badge and choose which slot to replace.', 'Выберите новый значок и укажите, какой заменить.')}</p>` : ''}${clear}</div>` : ''}
      ${titles ? titleCollectionMarkup(profile.id, loadout.title, titleProgress, owned)
        : `<div class="rarity-groups" role="group" aria-label="${label}">${rarityGroups(items, `battle-gallery battle-gallery-${collectionTab}`, option)}</div>`}
    </div>`, { page: 'profile', view: 'battle-collection', depth: 1, scroll: !keepPosition, focus: focus ?? (keepPosition ? null : undefined) });
  }

  function equipBattleItem(control) {
    const { type, item, profile: id, slot: target, remove, replaces } = control.dataset;
    const records = readScores();
    if (collectionProfileId !== id || !battleProfiles(records).some(profile => profile.id === id)
      || (type !== 'title' && !Object.hasOwn(battle.assets, type))) return;
    const previous = readBattleLoadout(id);
    const earned = battle.earnedBadges(records, id, today());
    let slot = collectionSlot;
    let assignedBadge = item || null;
    let loadout;
    if (type === 'badge') {
      const slots = battle.badgeSlots(previous);
      if (item && !earned.includes(item)) return;
      if (remove) {
        slot = slots.indexOf(item);
        assignedBadge = null;
      } else if (target !== undefined) {
        slot = Number(target);
        if (pendingBadge !== item || slots[slot] !== replaces) return;
      } else if (item && slot === null) {
        slot = slots.indexOf(null);
        if (slot === -1) {
          pendingBadge = item;
          showBattleCollection(id, { keepPosition: true, focus: `[data-action="battle-equip"][data-item="${item}"][data-slot="0"]` });
          return;
        }
      }
      if (!battle.validBadgeSlot(slot) || slots[slot] === assignedBadge) return;
      loadout = battle.editLoadout(previous, 'badges', battle.assignBadge(previous, slot, assignedBadge), Date.now());
    } else if (type === 'title') {
      if (item === (previous.title ?? '') || !battle.canEquipTitle(item, battle.titleProgress(records, id), ownedCosmetics(id))) return;
      loadout = battle.editLoadout(previous, 'title', item, Date.now());
    } else {
      if (!battle.canEquipArt(type, item, earned, previous, ownedCosmetics(id))) return;
      loadout = battle.editLoadout(previous, type, item, Date.now());
    }
    if (!battle.validLoadout(loadout)) return;
    writeBattleLoadout(id, loadout);
    queueAccountProgress(id);
    const focus = item ? `[data-action="battle-equip"][data-item="${item}"]:not([data-slot])` : type === 'badge'
      ? `[data-action="battle-edit-slot"][data-slot="${slot}"]` : `[data-action="battle-tab"][data-type="${type}"]`;
    showBattleCollection(id, { keepPosition: true, focus, slot: type === 'badge' ? null : undefined });
    announce(type === 'badge' ? ui(`Slot ${slot + 1} ${assignedBadge ? 'updated' : 'cleared'}.`, `Ячейка ${slot + 1} ${assignedBadge ? 'обновлена' : 'очищена'}.`)
      : ui('Battle card updated.', 'Боевая карточка обновлена.'));
  }

  function editBattleSlot(control) {
    const slot = Number(control.dataset.slot);
    if (!battle.validBadgeSlot(slot)) return;
    collectionTab = 'badge';
    showBattleCollection(control.dataset.profile, {
      slot: slot === collectionSlot ? null : slot,
      keepPosition: true, focus: `[data-action="battle-edit-slot"][data-slot="${slot}"]`,
    });
  }

  function battlePrestigeMarkup(level, { editable, reveal }) {
    const animate = reveal && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const contents = animate ? prestigeStageMarkup(level, 8) : prestigeBadge(level);
    const label = prestigeLabel(level);
    const impact = animate ? prestigeBuildSeconds / 2 : battlePrestigeImpact;
    const attributes = `class="battle-prestige${animate ? ' profile-prestige-intro' : ''}" style="--prestige-impact:${impact}s" title="${label}"`;
    return editable ? `<button ${attributes} type="button" data-action="battle-prestige" data-level="${level}" aria-label="${ui(`Replay ${label}`, `Повторить анимацию престижа ${formatScore(level)}`)}">${contents}</button>`
      : `<span ${attributes} role="img" aria-label="${label}">${contents}</span>`;
  }

  function replayBattlePrestige(control) {
    const level = Number(control.dataset.level);
    if (!Number.isSafeInteger(level) || level < 1) return;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      control.classList.add('is-revealing');
      control.innerHTML = prestigeStageMarkup(level, 8);
    }
    if (!sound) return;
    stopPrestigeMusic();
    playPrestigeMusic(battlePrestigeImpact);
    battlePrestigePlaying = Boolean(prestigeMix);
  }

  function reviewQueue(id) {
    if (sessionReviews.has(id)) return sessionReviews.get(id);
    try {
      const saved = JSON.parse(localStorage.getItem(reviewPrefix + id));
      if (Array.isArray(saved)) return saved.filter(question => typeof question?.expression === 'string'
        && Object.hasOwn(trophyRates, question.level) && (!question.choices || Array.isArray(question.choices)));
    } catch { /* Start with an empty review queue. */ }
    return [];
  }

  function updateReviewQueue(id, history) {
    const before = reviewQueue(id);
    const after = reviewAfter(before, history);
    if (before.length === after.length && after.every((question, index) => question === before[index])) return;
    writeReviewQueue(id, after);
  }

  function reviewVersion(id) {
    try { return Math.max(Number(localStorage.getItem(reviewUpdatedPrefix + id)) || 0, sessionReviewVersions.get(id) || 0); }
    catch { return sessionReviewVersions.get(id) || 0; }
  }

  function writeReviewQueue(id, after, updated = Date.now()) {
    sessionReviewVersions.set(id, updated);
    queueAccountProgress(id);
    try {
      localStorage.setItem(reviewPrefix + id, JSON.stringify(after));
      localStorage.setItem(reviewUpdatedPrefix + id, String(updated));
      sessionReviews.delete(id);
    } catch { sessionReviews.set(id, after); }
  }

  function queuePanel(profileId, history) {
    const queued = reviewQueue(profileId);
    const missed = history && new Set(history.filter(entry => entry.type !== 'correct').map(entry => questionKey(entry.question)));
    const available = missed ? queued.filter(question => missed.has(questionKey(question))).slice(0, reviewBatchSize) : queued;
    const count = available.length;
    if (!count) return '';
    const selected = missed ? ` data-questions="${escape(JSON.stringify(available.map(questionKey)))}"` : '';
    const title = missed ? ui('Retry mistakes from this run', 'Исправьте ошибки этой игры') : ui('Retry missed problems', 'Повторите пропущенные задачи');
    const summary = count > reviewBatchSize ? ui(`${count} problems queued · ${reviewBatchSize} in this set`, `На повторении: ${count} · В этом наборе: ${reviewBatchSize}`) : ui(`${count} ${count === 1 ? 'problem' : 'problems'} to revisit at your pace.`, `Задач для повторения: ${count}. Решайте без спешки.`);
    return `<section class="path-preview" aria-label="${ui('Review queue', 'Задачи для повторения')}"><span class="card-icon">${icon('target')}</span><div><h2>${title}</h2><p>${summary}</p></div><button class="button secondary" type="button" data-action="start-review" data-profile="${escape(profileId)}"${selected}>${ui('Start review →', 'Начать повторение →')}</button></section>`;
  }

  function focusTopics(profile, records) {
    return focusSkills(skills.map(skill => skill.id), records, profile.id, reviewQueue(profile.id));
  }

  function compare(mode, first, second) {
    if (mode === 'sprint') return second.score - first.score;
    const correct = second.correct - first.correct;
    if (correct) return correct;
    const firstTimed = validTime(first.elapsed);
    const secondTimed = validTime(second.elapsed);
    return firstTimed && secondTimed ? first.elapsed - second.elapsed : Number(secondTimed) - Number(firstTimed);
  }
  function recordsFor(mode, scope, records = readScores()) {
    return records.filter(record => record.mode === mode && (mode === 'sprint' || record.scope === scope))
      .sort((first, second) => compare(mode, first, second) || first.created - second.created);
  }

  function standingsFor(mode, scope, records) {
    return rankedPlayers(recordsFor(mode, scope, records), (first, second) => compare(mode, first, second));
  }

  function selectSprintPeriod(period) {
    sprintPeriod = period === 'week' ? 'week' : 'all';
    try { sessionStorage.setItem(sprintPeriodKey, sprintPeriod); } catch { /* The tab may block storage. */ }
  }

  function dailyPaceTarget(scope, player, records, profiles) {
    const ranked = recordsFor('daily', scope, records).filter(record => record.correct > 0 && validTime(record.elapsed));
    const own = ranked.find(row => playerId(row) === player);
    const other = ranked.find(row => playerId(row) !== player);
    const target = own || other;
    if (!target) return null;
    const hasSplits = row => row.total > 0 && splitDurations(row.splits).length === row.total
      && row.splits.at(-1).correct === row.correct && row.splits.at(-1).elapsed === row.elapsed
      && row.splits.every((split, index) => {
        const previous = row.splits[index - 1]?.correct || 0;
        return Number.isSafeInteger(split.correct) && split.correct >= previous && split.correct <= previous + 1;
      });
    const nameFor = row => playerName(profiles.find(profile => profile.id === playerId(row))?.name || row.name, playerId(row));
    const targetId = playerId(target);
    const timed = ranked.find(row => playerId(row) === targetId && hasSplits(row)) || ranked.find(hasSplits);
    const label = targetId === player ? ui('Your best', 'Ваш рекорд') : ui(`${nameFor(target)}’s best`, `Рекорд игрока ${nameFor(target)}`);
    const splitLabel = !timed || timed === target ? label : playerId(timed) === player
      ? ui('Your saved pace', 'Ваш сохранённый темп') : ui(`${nameFor(timed)}’s saved pace`, `Темп игрока ${nameFor(timed)}`);
    return { label, splitLabel, correct: target.correct, elapsed: target.elapsed, splits: timed?.splits || [] };
  }

  function paceMarkup(target, current) {
    if (!target) return '';
    const split = current?.number ? target.splits[current.number - 1] : current ? target : null;
    const pace = comparePace(current, split);
    let detail = `${target.correct}/10 · ${seconds(target.elapsed)}`;
    if (pace?.state === 'tied') detail = ui('Tied', 'Равный темп');
    else if (pace) {
      const gap = pace.unit === 'time' ? seconds(pace.amount) : ui(`${pace.amount} correct`, `верных ответов: ${pace.amount}`);
      detail = ui(`${gap} ${pace.state}`, `${pace.state === 'ahead' ? 'Опережение' : 'Отставание'} · ${gap}`);
    }
    const label = pace && current?.number ? target.splitLabel || target.label : target.label;
    return `<div class="pace-line${pace ? ` pace-${pace.state}` : ''}"><span>${icon('clock')} ${escape(label)}${pace && current.number ? ui(` · Q${current.number}`, ` · № ${current.number}`) : ''}</span><strong>${detail}</strong></div>`;
  }

  function sharedDailyPace(target, current) {
    if (!Number.isSafeInteger(target?.correct) || target.correct < 0 || target.correct > 10
      || !Number.isSafeInteger(target.elapsed) || target.elapsed < 0) return '';
    return paceMarkup({ ...target, label: ui('Shared target', 'Цель из приглашения') }, current);
  }

  function dailyInviteMarkup(day) {
    const pace = sharedDailyTarget?.scope === day && sharedDailyPace(sharedDailyTarget, null);
    return pace ? `${pace}<button class="text-button" type="button" data-action="clear-daily-invite">${ui('Clear invite target', 'Убрать цель')}</button>` : '';
  }

  function questionTimesMarkup({ history, splits, rival }) {
    const times = splitDurations(splits);
    if (!times.length) return '';
    const target = splitDurations(rival?.splits);
    const compare = target.length === times.length;
    const scale = Math.max(1000, ...times, ...(compare ? target : []));
    const statusLabels = { correct: ui('Correct', 'Верно'), wrong: ui('Incorrect', 'Неверно'), skipped: ui('Skipped', 'Пропущено') };
    const label = compare ? escape(rival.splitLabel || rival.label) : '';
    return `<details class="review panel question-times"><summary>${ui('Time per question', 'Время на каждую задачу')}</summary>
      ${compare ? `<p class="split-legend"><span>${ui('Your run', 'Ваш раунд')}</span><span>${label}</span></p>` : ''}
      <ol role="list">${times.map((elapsed, index) => {
        const type = history[index].type;
        return `<li class="split-row ${type}"><span class="split-question"><strong>${ui(`Q${index + 1}`, `№ ${index + 1}`)}</strong><small>${statusLabels[type]}</small></span>
          <div class="split-bars" aria-hidden="true"><i style="width:${100 * elapsed / scale}%"></i>${compare ? `<i style="width:${100 * target[index] / scale}%"></i>` : ''}</div>
          <div class="split-values"><strong>${seconds(elapsed)}</strong>${compare ? `<small><span class="visually-hidden">${label} </span>${seconds(target[index])}</small>` : ''}</div></li>`;
      }).join('')}</ol></details>`;
  }

  function prestigeProgress(records, id) {
    return prestigeStats(trophiesFor(records, id));
  }

  const prestigeHue = level => [0, 40, 100, 158, 221, 294][level % 6];

  function prestigeBadge(level) {
    const number = String(level);
    return `<span class="prestige-emblem" style="--digits:${number.length};--badge-hue:${prestigeHue(level)}deg" aria-hidden="true"><span>${number}</span></span>`;
  }

  function prestigePanel(prestige, name, modeTrophies, showPercent = false) {
    const nextLevel = prestige.level + 1;
    const labels = { ...modes, practice: ui('Practice and Learn', 'Тренировка и обучение'), duel: ui('Archived trophies', 'Архивные трофеи'),
      onlineDuel: ui('Online Duel (net)', 'Онлайн-дуэль (итого)'), topUp: ui('Trophy top-up', 'Дополнительные трофеи') };
    const breakdown = modeTrophies ? `<details class="prestige-details"><summary>${ui('Trophies by mode', 'Трофеи по режимам')}</summary><dl>${modeTrophies.map(([mode, trophies]) => `<div data-mode="${mode}"><dt>${labels[mode]}</dt><dd><progress value="${Math.max(0, trophies)}" max="${Math.max(1, prestige.trophies, trophies)}" aria-hidden="true"></progress><strong>${formatScore(trophies)}</strong></dd></div>`).join('')}</dl></details>` : '';
    return `<section class="prestige-panel" aria-label="${ui('Combined prestige', 'Общий престиж')}">
      <div class="prestige-head">
        ${prestigeBadge(prestige.level)}
        <div><p class="eyebrow">${escape(name)} · ${ui('All modes', 'Все режимы')}</p><h2>${prestigeLabel(prestige.level)}</h2></div>
        <span class="prestige-total"><strong>${formatScore(prestige.trophies)}</strong> ${ui('lifetime trophies', 'трофеев всего')}</span>
      </div>
      <progress class="prestige-track" aria-label="${ui('Trophies toward next prestige', 'Трофеи до следующего престижа')}" max="${trophiesPerPrestige}" value="${prestige.progress}"></progress>
      <div class="prestige-caption"><span>${formatScore(prestige.progress)} / ${formatScore(trophiesPerPrestige)}</span>${showPercent ? `<strong class="prestige-percent">${formatPrestigePercent(prestige.progress / trophiesPerPrestige)}</strong>` : ''}<span${modeTrophies ? ' class="prestige-next"' : ''}>${modeTrophies ? prestigeBadge(nextLevel) : ''}${prestigeRemaining(prestige)}</span></div>
      ${breakdown}
      ${modeTrophies && prestige.level ? `<button class="text-button prestige-preview" type="button" data-action="preview-prestige">${icon('bolt')} ${ui('Replay prestige with music', 'Повторить анимацию с музыкой')}</button>` : ''}
    </section>`;
  }

  function updateHaptics() {
    const hapticsButton = main.querySelector('.haptics-button');
    if (!hapticsButton) return;
    hapticsButton.setAttribute('aria-pressed', String(haptics));
    hapticsButton.textContent = ui(`Wrong-answer vibration ${haptics ? 'on' : 'off'}`, `Вибрация при ошибке ${haptics ? 'вкл.' : 'выкл.'}`);
  }

  function vibrateWrongAnswer(lostCombo) {
    if (!haptics || typeof navigator.vibrate !== 'function') return;
    try { navigator.vibrate(lostCombo ? [45, 28, 65, 36, 78] : [45, 28, 65]); }
    catch { /* Continue scoring when vibration is unavailable. */ }
  }

  function updateSound() {
    soundButton.setAttribute('aria-pressed', String(sound));
    soundButton.querySelector('.sound-word').textContent = sound ? ui('Sound on', 'Звук вкл.') : ui('Sound off', 'Звук выкл.');
    const label = ui('Sound effects', 'Звуковые эффекты');
    soundButton.setAttribute('aria-label', label);
    soundButton.setAttribute('title', label);
  }

  function playSound(type, multiplier = 1) {
    if (!sound) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      const notes = {
        start: [330, 495], correct: [520, 720], combo: [523, 659, 784],
        wrong: [185, 140], finish: [392, 523, 659],
        perfect: [523, 659, 784, 1047], 'profile-prestige': [220, 784, 1175],
        graduate: [440, 554, 659, 880, 1109], 'lesson-complete': [392, 523.25, 659.25, 783.99, 1046.5],
        'drop-charge': [392], 'drop-reveal': [220, 523.25, 783.99, 1046.5],
        'countdown-3': [355], 'countdown-2': [475], 'countdown-1': [635],
      }[type];
      notes.forEach((note, index) => {
        const oscillator = audioContext.createOscillator();
        const volume = audioContext.createGain();
        const victory = type === 'lesson-complete';
        const start = audioContext.currentTime + (victory ? [0, 0.028, 0.092, 0.16, 0.22][index] : 0.06 * index);
        const prestige = type === 'profile-prestige';
        const sweep = prestige && index === 0;
        const length = sweep ? 0.15 : victory && index >= 2 ? 0.26 : 0.12;
        oscillator.type = victory && index >= 2 ? 'sine' : 'triangle';
        oscillator.frequency.value = note * 2 ** ((multiplier - 1) / 12);
        if (sweep) {
          oscillator.frequency.setValueAtTime(note, start);
          oscillator.frequency.exponentialRampToValueAtTime(880, start + length - 0.01);
        }
        volume.gain.setValueAtTime(0.001, start);
        volume.gain.exponentialRampToValueAtTime(prestige ? 0.065 : 0.1, start + (sweep ? 0.045 : 0.012));
        volume.gain.exponentialRampToValueAtTime(0.001, start + length - 0.01);
        oscillator.connect(volume).connect(audioContext.destination);
        oscillator.start(start);
        oscillator.stop(start + length);
      });
    } catch { /* The game remains playable on devices without Web Audio. */ }
  }

  function stopPrestigeMusic() {
    prestigeMix?.disconnect();
    prestigeMix = undefined;
    battlePrestigePlaying = false;
  }

  function playPrestigeMusic(impact) {
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      const mix = audioContext.createGain();
      prestigeMix = mix;
      mix.gain.value = 0.65;
      mix.connect(audioContext.destination);
      const time = audioContext.currentTime + 0.025;
      const pitch = midi => 440 * 2 ** ((midi - 69) / 12);
      function voice(frequency, offset, duration, volume, type, { bend = frequency, attack = 0.015 } = {}) {
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        const start = time + offset;
        const end = start + duration;
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, start);
        oscillator.frequency.exponentialRampToValueAtTime(bend, end);
        envelope.gain.setValueAtTime(0.001, start);
        envelope.gain.exponentialRampToValueAtTime(volume, start + attack);
        envelope.gain.exponentialRampToValueAtTime(0.001, end);
        oscillator.connect(envelope).connect(mix);
        oscillator.start(start);
        oscillator.stop(end + 0.01);
      }
      const climb = [
        [0, 50], [0.16, 57], [0.3, 62], [0.43, 65], [0.55, 69], [0.64, 72],
        [0.72, 74], [0.79, 77], [0.85, 81], [0.9, 84], [0.94, 86], [0.975, 89],
      ];
      climb.forEach(([part, note]) => {
        voice(pitch(note), impact * part, 0.27 - part * 0.17, 0.045 + part * 0.085, 'triangle');
      });
      [0, 0.33, 0.56, 0.73, 0.84, 0.92, 0.97].forEach(part => {
        voice(106 + part * 55, part * impact, 0.24 - part * 0.15, 0.12 + part * 0.11, 'sine', { bend: 44 });
      });
      // Both risers reach their loudest point just before the bass and major chord land.
      voice(92, 0, impact, 0.11, 'triangle', { bend: 680, attack: impact - 0.085 });
      voice(139, impact * 0.32, impact * 0.68, 0.075, 'sawtooth', { bend: 1003, attack: impact * 0.68 - 0.07 });
      voice(156, impact, 0.58, 0.41, 'sine', { bend: 37 });
      voice(pitch(26), impact, 1.03, 0.18, 'triangle');
      [50, 57, 62, 66, 69, 74].forEach(note => voice(pitch(note), impact, 1.14, 0.047, 'sawtooth'));
      [74, 81, 86, 90].forEach((note, index) => {
        const cue = impact + index * 0.18;
        voice(pitch(note), cue, 0.95, 0.13, 'triangle');
        voice(pitch(note), cue + 0.22, 0.69, 0.034, 'sine');
      });
      voice(107, impact + 0.44, 0.29, 0.19, 'sine', { bend: 40 });
    } catch { stopPrestigeMusic(); }
  }

  function announce(message) { status.textContent = message; }

  function render(html, { page = 'play', view = page, depth = 0, focus = '[data-view-title]', scroll = true } = {}) {
    if (!view.startsWith('duel-')) duel?.hide();
    if (battlePrestigePlaying) stopPrestigeMusic();
    cancelTrophyCollection?.();
    cancelTrophyCollection = undefined;
    const previous = visibleScreen;
    visibleScreen = { page, view, depth };
    if (previous && (previous.page !== page || previous.view !== view)) {
      const direction = previous.page === page ? depth - previous.depth : navOrder.indexOf(page) - navOrder.indexOf(previous.page);
      main.dataset.slide = direction < 0 ? 'back' : 'forward';
    } else delete main.dataset.slide;
    main.innerHTML = html;
    updateCoinBalance();
    document.querySelectorAll('.main-nav button').forEach(nav => {
      const selected = nav.dataset.action === (page === 'play' ? 'home' : page);
      if (selected) nav.setAttribute('aria-current', 'page');
      else nav.removeAttribute('aria-current');
    });
    if (scroll) window.scrollTo(0, 0);
    if (focus) main.querySelector(focus)?.focus({ preventScroll: true });
  }

  function stopRun() {
    const ended = Boolean(run);
    if (run?.scoreKey) {
      try { sessionStorage.removeItem(timedRunKey); } catch { /* The tab may block storage. */ }
      if (leaveRunDialog.open) leaveRunDialog.close();
      pendingRunNavigation = null;
    }
    clearInterval(timer);
    timer = null;
    run = null;
    if (ended && online?.account && !checkedAccountSaves.has(accountProfileId(online.account))) refreshAccountProgress();
  }

  function modeCard(mode, theme, pictogram, description, meta, action = mode, title = modes[mode]) {
    return `<button type="button" class="mode-card ${theme}" data-action="${action}">
      <span class="card-icon" aria-hidden="true">${icon(pictogram)}</span>${arrow}
      <span class="card-content"><span class="card-title">${title}</span><span class="card-description">${description}</span></span>
      <span class="card-meta">${meta}</span>
      <span class="card-art" aria-hidden="true">${icon(pictogram)}</span>
    </button>`;
  }

  function dailyCardLabel(records, profileId, day) {
    const best = recordsFor('daily', day, records).find(record => playerId(record) === profileId);
    return best ? `${ui('RESULT', 'РЕЗУЛЬТАТ')} · ${best.correct}/10 · ${seconds(best.elapsed)}` : usedDailyAttempt(day, dailyAttemptOwner(profileId), records)
      ? ui('ATTEMPT USED', 'ПОПЫТКА ИСПОЛЬЗОВАНА') : ui('10 QUESTIONS · 60 SEC', '10 ЗАДАЧ · 60 СЕК');
  }

  function mostRecentCheckpoint(records, profileId, bests) {
    const units = capstoneUnlocked(bests) ? [...course, capstone] : course;
    let recent;
    for (const unit of units) {
      const saved = unfinishedCheckpoint(records, profileId, unit);
      if (saved && (!recent || (saved.updated || 0) > (recent.saved.updated || 0))) recent = { unit, saved };
    }
    return recent;
  }

  function checkpointPosition(saved) {
    return ui(`Problem ${saved.checkpoint.history.length + 1} of ${saved.checkpoint.deck.length}`, `Задача ${saved.checkpoint.history.length + 1} из ${saved.checkpoint.deck.length}`);
  }

  function resumeCheckpointButton(unit) {
    return `<button class="button secondary" type="button" data-action="start-lesson" data-unit="${unit.id}">${ui('Resume checkpoint →', 'Продолжить проверочную →')}</button>`;
  }

  function homeBestMarkup(records, id) {
    const best = recordsFor('sprint', '', records).find(record => playerId(record) === id);
    return `<span class="record-icon">${icon('trophy')}</span><span><span class="record-label">${ui('PERSONAL BEST', 'ЛИЧНЫЙ РЕКОРД')}</span><strong>${best ? formatScore(best.score) : '—'}</strong></span>`;
  }

  function homePrestigeMarkup(prestige) {
    return `${prestigeBadge(prestige.level)}<span><span class="record-label">${ui('PRESTIGE', 'ПРЕСТИЖ')} ${formatScore(prestige.level)}</span><strong>${formatScore(prestige.trophies)} <small>${ui('trophies', 'трофеев')}</small></strong>
      <span class="hero-prestige-meter" aria-hidden="true"><i style="width:${prestige.progress / trophiesPerPrestige * 100}%"></i></span>
      <span class="visually-hidden">${prestigeRemaining(prestige)}</span></span>`;
  }

  function readPassClaims(id) {
    const pending = sessionTrophyClaims.get(id);
    let saved;
    try { saved = JSON.parse(localStorage.getItem(trophyClaimsPrefix + id)); }
    catch { /* The current session can still keep claims. */ }
    return {
      trophyClaims: mergeTrophyClaims(Array.isArray(saved) ? saved : saved?.trophyClaims, pending?.trophyClaims),
      trophyRewardClaims: mergeTrophyClaims(saved?.trophyRewardClaims, pending?.trophyRewardClaims),
    };
  }

  function readTrophyClaims(id) { return readPassClaims(id).trophyClaims; }

  function saveTrophyClaims(id, claims, rewardClaims) {
    const previous = readPassClaims(id);
    const merged = {
      trophyClaims: mergeTrophyClaims(previous.trophyClaims, claims),
      trophyRewardClaims: mergeTrophyClaims(previous.trophyRewardClaims, rewardClaims),
    };
    if (merged.trophyClaims.length === previous.trophyClaims.length && merged.trophyRewardClaims.length === previous.trophyRewardClaims.length) return false;
    try {
      localStorage.setItem(trophyClaimsPrefix + id, JSON.stringify(merged));
      sessionTrophyClaims.delete(id);
    } catch { sessionTrophyClaims.set(id, merged); }
    queueAccountProgress(id);
    return true;
  }

  function availableCoins(id) {
    const bonus = battle?.dropInventory(dropRecords(id)).coins || 0;
    const { trophyClaims, trophyRewardClaims } = readPassClaims(id);
    const inventory = shopInventories.get(id);
    return Math.max(0, trophyPassCoins(trophyClaims, trophyRewardClaims) + bonus + (inventory?.dailyRewards.length || 0) * dailyCoinReward - (inventory?.spent || 0));
  }

  function dropRecords(id) {
    if (id.startsWith('account:')) return shopInventories.get(id)?.drops || {};
    try { return { ...JSON.parse(localStorage.getItem(guestDropPrefix + id)), ...sessionDrops.get(id) }; }
    catch { return sessionDrops.get(id) || {}; }
  }

  function availableDrops(id) {
    const drops = dropRecords(id);
    const bonus = shopInventories.get(id)?.bonusDrops || [];
    return [...bonus, ...readTrophyClaims(id).filter(isDropMilestone)].filter(key => !Object.hasOwn(drops, key));
  }

  function ownedCosmetics(id) {
    return id.startsWith('account:') ? shopInventories.get(id)?.owned || [] : battle.dropInventory(dropRecords(id)).owned;
  }

  function rarityLabel(tier) {
    const localized = { common: 'Обычный', rare: 'Редкий', epic: 'Эпический', legendary: 'Легендарный' };
    return ui(tier.label, localized[tier.id]);
  }

  function rarityMarkup(rarity) {
    const tier = battle.dropTiers.find(option => option.id === rarity);
    return tier ? `<span class="cosmetic-rarity" data-rarity="${tier.id}">${rarityLabel(tier)}</span>` : '';
  }

  function rarityGroups(items, gridClass, renderItem) {
    return battle.dropTiers.map(tier => {
      const group = items.filter(item => item.rarity === tier.id);
      if (!group.length) return '';
      return `<section class="rarity-group" data-rarity="${tier.id}">
        <h2 class="rarity-heading">${rarityLabel(tier)}</h2>
        <ul class="${gridClass}" aria-label="${rarityLabel(tier)}">${group.map(renderItem).join('')}</ul>
      </section>`;
    }).join('');
  }

  function rememberShopInventory(id, owned, spent, drops = {}, bonusDrops = [], dailyRewards = []) {
    const current = shopInventories.get(id);
    const next = { owned: [...new Set([...(current?.owned || []), ...owned])],
      spent: Math.max(spent, current?.spent || 0), drops: { ...current?.drops, ...drops },
      bonusDrops: [...new Set([...(current?.bonusDrops || []), ...bonusDrops])],
      dailyRewards: [...new Set([...(current?.dailyRewards || []), ...dailyRewards])] };
    if (current && next.owned.length === current.owned.length && next.spent === current.spent
      && Object.keys(next.drops).length === Object.keys(current.drops).length && next.bonusDrops.length === current.bonusDrops.length
      && next.dailyRewards.length === current.dailyRewards.length) return false;
    shopInventories.set(id, next);
    if (activeProfile().id === id) {
      updateCoinBalance(id);
      refreshDropButton(id);
    }
    return true;
  }

  function showShop({ refresh = false, focus, message = '', ready = false, balance } = {}) {
    if (!battle) return;
    stopRun();
    const account = online?.account;
    const profileId = accountProfileId(account);
    const owned = shopInventories.get(profileId)?.owned || [];
    const cards = (type, items) => rarityGroups(items.filter(item => item.price).sort((a, b) => a.price - b.price),
      type === 'background' ? 'shop-grid shop-backgrounds' : 'shop-grid', item => {
      const purchased = owned.includes(item.id);
      const art = battle.assets[type][item.id];
      const price = `<span class="pass-amount"><img src="${coinAsset}" width="25" height="25" alt="">${formatScore(item.price)}<span class="visually-hidden">${ui(' coins', ' монет')}</span></span>`;
      return `<li class="shop-item">
        <img class="shop-art" src="${art}" alt="" ${type === 'background' ? 'loading="lazy"' : ''}>
        <div class="shop-item-details"><div><h3>${cosmeticName(item)}</h3>${rarityMarkup(item.rarity)}</div>
        ${purchased ? `<button type="button" class="button secondary" data-action="battle-collection" data-type="${type}" data-profile="${escape(profileId)}" data-shop-item="${item.id}">${ui('Owned · Edit card', 'Куплено · Изменить карточку')}</button>`
          : `<button type="button" class="button primary" data-action="buy-shop-item" data-shop-item="${item.id}" aria-label="${ui(`Buy ${item.name} for ${item.price} coins`, `Купить «${cosmeticName(item)}» за ${item.price} монет`)}" ${!ready || !account || balance < item.price ? 'disabled' : ''}>${ui('Buy', 'Купить')} ${price}</button>`}
        </div></li>`;
    });
    render(`<div class="screen shop-page">
      <section class="shop-heading panel">
        <div class="setup-heading"><span class="card-icon">${icon('shop-icon')}</span><h1 data-view-title tabindex="-1">${ui('Shop', 'Магазин')}</h1>
          <p>${ui('Spend coins on your battle card.', 'Потратьте монеты на боевую карточку.')}</p></div>
        ${account ? `<span class="shop-balance pass-amount"><img src="${coinAsset}" width="32" height="32" alt=""><b>${formatScore(balance ?? availableCoins(profileId))}</b> ${ui('coins', 'монет')}</span>`
          : online ? `<button type="button" class="button secondary" data-action="shop-sign-in">${ui('Sign in to buy', 'Войти для покупки')}</button>` : ''}
      </section>
      <section class="panel shop-drops" aria-labelledby="shop-drops-title">
        <div><h2 id="shop-drops-title">${ui('X Drops', 'Икс-дропы')}</h2><p>${ui('Charge drops earned on the Trophy Pass.', 'Заряжайте икс-дропы с Пути трофеев.')}</p></div>
        <button class="button secondary shop-drops-button" type="button" data-action="open-drops"><span class="drop-x" aria-hidden="true"></span>${ui('Open drops', 'Открыть дропы')} <b data-drop-count>${availableDrops(activeProfile().id).length}</b></button>
      </section>
      <p class="shop-status" role="status">${escape(message || (account && !ready ? ui('Checking your coin balance…', 'Проверяем баланс монет…') : ''))}</p>
      <nav class="ranking-tabs shop-tabs" aria-label="${ui('Shop categories', 'Категории магазина')}">
        <button type="button" data-action="shop-category" data-category="card" aria-controls="shop-cards" aria-pressed="${shopCategory === 'card'}">${ui('Avatars', 'Аватары')}</button>
        <button type="button" data-action="shop-category" data-category="background" aria-controls="shop-backgrounds" aria-pressed="${shopCategory === 'background'}">${ui('Backgrounds', 'Фоны')}</button>
      </nav>
      <div class="rarity-groups" role="group" id="shop-cards" aria-label="${ui('Avatars', 'Аватары')}" ${shopCategory === 'card' ? '' : 'hidden'}>${cards('card', battle.cards)}</div>
      <div class="rarity-groups" role="group" id="shop-backgrounds" aria-label="${ui('Backgrounds', 'Фоны')}" ${shopCategory === 'background' ? '' : 'hidden'}>${cards('background', battle.backgrounds)}</div>
    </div>`, { page: 'shop', scroll: !refresh, focus: refresh ? focus ?? null : undefined });
    return visibleScreen;
  }

  async function loadShop() {
    const account = online?.account;
    const screen = showShop({ refresh: visibleScreen?.page === 'shop' });
    if (!account || !screen) return;
    const id = accountProfileId(account);
    try {
      if (pendingProgress(id)) await syncAccountProgress(false, true);
      const { owned, spent, balance, drops, bonusDrops, dailyRewards } = await online.shop();
      if (online.account?.id !== account.id) return;
      rememberShopInventory(id, owned, spent, drops, bonusDrops, dailyRewards);
      if (visibleScreen === screen) showShop({ refresh: true, ready: true, balance });
    } catch (error) {
      if (visibleScreen === screen) showShop({ refresh: true, message: requestMessage(error, 'The Shop is unavailable.', 'Магазин недоступен.') });
    }
  }

  async function buyShopItem(control) {
    const screen = visibleScreen;
    const account = online?.account;
    const item = battle.shopItems.find(candidate => candidate.id === control.dataset.shopItem);
    if (!item || !account || purchasingShopItem || control.disabled || screen?.page !== 'shop') return;
    purchasingShopItem = true;
    const buttons = [...main.querySelectorAll('[data-action="buy-shop-item"]:enabled')];
    buttons.forEach(button => { button.disabled = true; });
    try {
      const { owned, spent, balance, drops, bonusDrops, dailyRewards } = await online.shop(item.id);
      if (online.account?.id !== account.id) return;
      rememberShopInventory(accountProfileId(account), owned, spent, drops, bonusDrops, dailyRewards);
      if (visibleScreen === screen) showShop({ refresh: true, focus: `[data-shop-item="${item.id}"]`, ready: true, balance,
        message: ui(`${item.name} is ready to equip.`, `«${cosmeticName(item)}» теперь можно выбрать в редакторе.`) });
    } catch (error) {
      if (visibleScreen === screen) {
        main.querySelector('.shop-status').textContent = requestMessage(error, 'Purchase failed. Try again.', 'Покупка не удалась. Попробуйте ещё раз.');
        buttons.forEach(button => { button.disabled = false; });
      }
    } finally { purchasingShopItem = false; }
  }

  function updateCoinBalance(id, pulse = false) {
    if (!coinCount) return;
    id ||= activeProfile().id;
    const coins = coinClaim?.profileId === id ? coinClaim.balance : availableCoins(id);
    const balance = formatScore(coins);
    if (coinCount.textContent !== balance) coinCount.textContent = balance;
    if (pulse && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      coinCount.closest('.coin-balance').animate([
        { transform: 'scale(1)' }, { transform: 'scale(1.13)', offset: 0.34 }, { transform: 'scale(1)' },
      ], { duration: 310 });
    }
  }

  function trophyPassSummary(claims) {
    return ui(`${claims.length} / ${trophyPassMilestones.length} claimed`, `Получено: ${claims.length} / ${trophyPassMilestones.length}`);
  }

  function refreshDropButton(id) {
    const count = main.querySelector('[data-drop-count]');
    if (count) count.textContent = availableDrops(id).length;
  }

  function renderDrop(reward, message = '') {
    const { id, milestone } = dropScreen;
    const count = availableDrops(id).length;
    const title = ui('X Drops', 'Икс-дропы');
    const chargingView = !reward && Boolean(milestone);
    const close = `<div class="dialog-top"><h2 id="drop-title">${title}</h2><button class="icon-button" type="button" data-action="close-drop" aria-label="${ui('Close', 'Закрыть')}">×</button></div>`;
    if (reward) {
      const item = battle.dropItems.find(option => option.id === reward.item);
      const itemType = item && (Object.hasOwn(battle.assets.card, item.id) ? 'card' : Object.hasOwn(battle.assets.background, item.id) ? 'background' : 'title');
      const art = itemType === 'title'
        ? `<h3>${battleTitleMarkup(item)}</h3>`
        : `<img src="${item ? battle.assets[itemType][item.id] : coinAsset}" alt="">`;
      const caption = itemType === 'title'
        ? `<p>${ui('Title unlocked', 'Открыт титул')}</p>`
        : `<h3>${item ? cosmeticName(item) : `${formatScore(reward.coins)} ${ui('coins', 'монет')}`}</h3>`;
      dropDialog.innerHTML = `${close}<div class="drop-prize" data-rarity="${reward.rarity}">
        <div class="drop-art"><div class="drop-burst" aria-hidden="true"><span class="drop-wave"></span>${sparks(reward.rarity === 'legendary' ? 28 : 16)}</div>
          <div class="drop-visual">${art}</div></div>
        <div class="drop-caption">${rarityMarkup(reward.rarity)}${caption}</div></div>
        <div class="drop-actions">${count ? button(ui('Next X Drop', 'Следующий икс-дроп'), 'open-drops', 'primary') : ''}
          ${item ? `<button type="button" class="button secondary" data-action="drop-collection" data-type="${itemType}">${itemType === 'title' ? ui('View titles', 'Посмотреть титулы') : ui('Edit battle card', 'Изменить боевую карточку')}</button>` : ''}
          ${button(ui('Done', 'Готово'), 'close-drop')}</div>`;
    } else if (!milestone) {
      dropDialog.innerHTML = `${close}<div class="drop-empty"><span class="drop-x" aria-hidden="true"></span><p>${ui('Claim a Trophy Pass milestone to earn an X Drop.', 'Заберите награду на Пути трофеев, чтобы получить икс-дроп.')}</p></div>`;
    } else if (chargingView) {
      dropDialog.innerHTML = `${close}<div class="drop-stage" data-milestone="${milestone}">
          <button type="button" class="drop-charge" data-action="charge-drop" aria-describedby="drop-status" aria-label="${ui('Charge and open X Drop', 'Зарядить и открыть икс-дроп')}"><span class="drop-energy" aria-hidden="true"></span><span class="drop-intake" aria-hidden="true">${sparks(12)}</span><span class="drop-x" aria-hidden="true"></span></button>
        </div><p id="drop-status" class="drop-message" role="${message ? 'alert' : 'status'}">${message ? escape(message) : ui('Tap the X to open your drop.', 'Нажмите на X, чтобы открыть дроп.')}</p>`;
    }
    if (!dropDialog.open) dropDialog.showModal();
    dropDialog.querySelector('.drop-charge, .drop-actions button')?.focus({ preventScroll: true });
  }

  function showDrops(milestone) {
    if (!battle || !dropDialog || dropCharge) return;
    const id = activeProfile().id;
    const ready = availableDrops(id);
    if (milestone !== undefined && !ready.includes(milestone)) return;
    dropScreen = { id, milestone: milestone ?? ready[0] };
    renderDrop();
  }

  function saveGuestDrop(id, milestone, duration) {
    const drops = dropRecords(id);
    if (drops[milestone]) return drops[milestone];
    const reward = battle.rollDrop(duration, ownedCosmetics(id));
    const next = { ...drops, [milestone]: reward };
    try { localStorage.setItem(guestDropPrefix + id, JSON.stringify(next)); sessionDrops.delete(id); }
    catch { sessionDrops.set(id, next); }
    return reward;
  }

  async function finishDrop(charge) {
    if (dropCharge !== charge || charge.opening) return;
    charge.opening = true;
    const stage = dropDialog.querySelector('.drop-stage');
    stage.classList.replace('charging', 'opening');
    dropDialog.querySelector('#drop-status').textContent = ui('Opening…', 'Открываем…');
    const releaseEffect = stage.querySelector('.drop-charge').getAnimations?.()
      .find(animation => animation.animationName === 'drop-release')?.finished.catch(() => {});
    const { id, milestone, attempt, account } = charge;
    try {
      let reward = charge.reward;
      if (account && !reward) {
        if (online.account?.id !== account.id) throw Error(ui('The active account changed.', 'Активный аккаунт изменился.'));
        const result = await online.drop('open', milestone, attempt);
        rememberShopInventory(id, result.owned, result.spent, result.drops, result.bonusDrops, result.dailyRewards);
        reward = result.reward;
      } else if (!account) {
        const collect = () => { reward = saveGuestDrop(id, milestone, charge.duration); };
        if (navigator.locks?.request) await withStorageLock(progressLockName(id), collect);
        else collect();
      }
      if (activeProfile().id === id) {
        updateCoinBalance(id, Boolean(reward.coins));
        refreshDropButton(id);
      }
      await releaseEffect;
      if (dropCharge !== charge || !dropDialog.open) return;
      dropCharge = undefined;
      renderDrop(reward);
      playSound('drop-reveal', 1 + 3 * battle.dropTiers.findIndex(tier => tier.id === reward.rarity));
    } catch (error) { failDrop(charge, error); }
  }

  function failDrop(charge, error) {
    if (dropCharge !== charge) return;
    dropCharge = undefined;
    renderDrop(undefined, requestMessage(error, 'Couldn’t open this X Drop. Try again.', 'Не удалось открыть икс-дроп. Попробуйте ещё раз.'));
  }

  async function beginDrop() {
    if (dropCharge || !dropScreen?.milestone || activeProfile().id !== dropScreen.id) return;
    const charge = { ...dropScreen, account: online?.account, attempt: newId() };
    dropCharge = charge;
    const { id, milestone, account, attempt } = charge;
    dropDialog.querySelector('.drop-stage').classList.add('charging');
    dropDialog.querySelector('.drop-charge').setAttribute('aria-disabled', 'true');
    dropDialog.querySelector('#drop-status').textContent = ui('Charging…', 'Заряжаем…');
    playSound('drop-charge');
    try {
      if (account) {
        if (pendingProgress(id)) await syncAccountProgress(false, true);
        if (pendingProgress(id) && online.account?.id === account.id) await syncAccountProgress(false, true);
        if (dropCharge !== charge) return;
        if (online.account?.id !== account.id) throw Error(ui('The active account changed.', 'Активный аккаунт изменился.'));
        const result = await online.drop('charge', milestone, attempt);
        rememberShopInventory(id, result.owned, result.spent, result.drops, result.bonusDrops, result.dailyRewards);
        charge.reward = result.reward;
        charge.duration = result.duration;
      } else charge.duration = battle.randomDropStop();
      if (dropCharge !== charge) return;
      if (charge.reward) return finishDrop(charge);
      charge.timer = setTimeout(() => finishDrop(charge), charge.duration);
    } catch (error) { failDrop(charge, error); }
  }

  function trophyPassRows(trophies, claims) {
    const target = trophyPassTarget(trophies, claims);
    const claimed = new Set(claims);
    return trophyPassMilestones.map((goal, index) => {
      const milestone = index + 1;
      const complete = claimed.has(milestone);
      const available = !complete && trophies >= goal;
      const state = complete ? 'claimed' : available ? 'ready' : 'locked';
      const current = milestone === target && claims.length < trophyPassMilestones.length;
      const drop = isDropMilestone(milestone);
      const coins = trophyPassPayout(milestone);
      const reward = drop ? `<span class="pass-amount pass-drop"><span class="drop-x" aria-hidden="true"></span><b>${ui('X Drop', 'Икс-дроп')}</b></span>`
        : `<span class="pass-amount"><img src="${coinAsset}" width="28" height="28" alt=""><b>${coins}</b><span class="visually-hidden">${ui(' coins', ' монет')}</span></span>`;
      return `<li class="pass-milestone" data-milestone="${milestone}" data-state="${state}"${current ? ' aria-current="step"' : ''}>
        <span class="pass-step"><span class="visually-hidden">${ui('Milestone', 'Этап')} ${milestone}</span><span aria-hidden="true">${complete ? '✓' : milestone}</span></span>
        <div class="pass-reward" tabindex="-1">
          <div class="pass-goal"><strong>${formatScore(goal)}</strong><span>${ui('trophies', 'трофеев')}</span></div>
          ${reward}
          ${available ? `<button type="button" class="pass-claim" data-action="claim-trophy" data-milestone="${milestone}" aria-label="${ui(`Claim ${drop ? 'an X Drop' : `${coins} coins`} at ${formatScore(goal)} trophies`, `Забрать ${drop ? 'икс-дроп' : `монеты: ${coins}`} за ${formatScore(goal)} трофеев`)}">${ui('Claim', 'Забрать')}</button>`
            : `<span class="pass-state">${complete ? ui('Claimed', 'Получено') : ui('Locked', 'Закрыто')}</span>`}
        </div>
      </li>`;
    }).join('');
  }

  function trophyPassMarkup(profileId, trophies) {
    const claims = readTrophyClaims(profileId);
    return `<section class="trophy-pass" aria-labelledby="trophy-pass-title" data-profile="${escape(profileId)}" data-trophies="${trophies}" data-claims="${claims.join(',')}">
      <div class="trophy-pass-heading">
        <h2 id="trophy-pass-title">${icon('trophy')} ${ui('Trophy Pass', 'Путь трофеев')}</h2>
        <span class="trophy-pass-summary">${trophyPassSummary(claims)}</span>
      </div>
      <div class="trophy-pass-scroll" tabindex="0" role="region" aria-label="${ui('Trophy Pass milestones', 'Этапы Пути трофеев')}">
        <ol role="list">${trophyPassRows(trophies, claims)}</ol>
      </div>
    </section>`;
  }

  function scrollTrophyPass(pass, after = 0) {
    const track = pass?.querySelector('.trophy-pass-scroll');
    if (!track) return;
    const target = after ? [...track.querySelectorAll('.pass-milestone')].find(row =>
      Number(row.dataset.milestone) > after && row.dataset.state !== 'claimed')
      : track.querySelector('[aria-current="step"]') || track.querySelector('.pass-milestone:last-child');
    if (!target) return;
    const top = target.getBoundingClientRect().top - track.getBoundingClientRect().top + track.scrollTop - 8;
    track.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  function refreshTrophyPass(pass, profileId, trophies) {
    if (!pass) return;
    refreshDropButton(profileId);
    const claims = readTrophyClaims(profileId);
    const sameProfile = pass.dataset.profile === profileId;
    if (sameProfile && pass.dataset.trophies === String(trophies) && pass.dataset.claims === claims.join(',')) return;
    const track = pass.querySelector('.trophy-pass-scroll');
    const focused = track.contains(document.activeElement) && document.activeElement.closest('.pass-milestone')?.dataset.milestone;
    const previousTarget = track.querySelector('[aria-current="step"]')?.dataset.milestone;
    pass.dataset.profile = profileId;
    pass.dataset.trophies = trophies;
    pass.dataset.claims = claims.join(',');
    pass.querySelector('.trophy-pass-summary').textContent = trophyPassSummary(claims);
    track.querySelector('ol').innerHTML = trophyPassRows(trophies, claims);
    if (focused && sameProfile) {
      const row = track.querySelector(`.pass-milestone[data-milestone="${focused}"]`);
      (row.querySelector('button') || row.querySelector('.pass-reward')).focus({ preventScroll: true });
    }
    if (coinClaim?.profileId !== profileId && (!sameProfile || previousTarget !== track.querySelector('[aria-current="step"]')?.dataset.milestone)) {
      scrollTrophyPass(pass);
    }
  }

  async function flyCoinsToCounter(origin, amount, onArrival) {
    if (!origin || !coinCount || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const goal = coinCount.parentElement.querySelector('img').getBoundingClientRect();
    const x = origin.left + origin.width / 2;
    const y = origin.top + origin.height / 2;
    const dx = goal.left + goal.width / 2 - x;
    const dy = goal.top + goal.height / 2 - y;
    const layer = document.createElement('div');
    layer.className = 'coin-flight';
    layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
    try {
      const count = Math.min(amount, 10);
      const flights = Array.from({ length: count }, (_, index) => {
        const coin = new Image(27, 27);
        coin.src = coinAsset;
        coin.alt = '';
        coin.style.left = `${x - 13.5}px`;
        coin.style.top = `${y - 13.5}px`;
        layer.append(coin);
        const spread = (index - (count - 1) / 2) * 9;
        return coin.animate([
          { transform: 'scale(.65)', opacity: 0, easing: 'ease-out' },
          { transform: `translate(${spread}px, -22px) rotate(${spread}deg) scale(1.06)`, opacity: 1, offset: .18, easing: 'ease-in' },
          { transform: `translate(${dx * .69 + spread * .32}px, ${dy * .72 - 16}px) scale(.96)`, opacity: 1, offset: .63 },
          { transform: `translate(${dx}px, ${dy}px) scale(.85)`, opacity: 1 },
        ], { delay: index * 60, duration: 320, fill: 'both' }).finished.then(() => {
          coin.remove();
          onArrival(Math.floor((index + 1) * amount / count) - Math.floor(index * amount / count));
        });
      });
      await Promise.allSettled(flights);
    } finally { layer.remove(); }
  }

  async function claimTrophyReward(control) {
    if (coinClaim) return;
    const pass = control.closest('.trophy-pass');
    const milestone = Number(control.dataset.milestone);
    const goal = trophyPassMilestones[milestone - 1];
    if (!goal || !pass) return;
    const coins = trophyPassPayout(milestone);
    const screen = visibleScreen;
    const { profile: profileId } = pass.dataset;
    const claim = { profileId, balance: availableCoins(profileId) };
    coinClaim = claim;
    let awarded = false;
    let origin;
    try {
      const collect = () => {
        if (!control.isConnected || activeProfile().id !== profileId) return;
        const trophies = trophiesFor(readScores(), profileId);
        if (trophies < goal) return;
        if (readTrophyClaims(profileId).includes(milestone)) return;
        origin = control.closest('.pass-reward').querySelector('img')?.getBoundingClientRect();
        claim.balance = availableCoins(profileId);
        awarded = saveTrophyClaims(profileId, [milestone], [milestone]);
        refreshTrophyPass(pass, profileId, trophies);
        if (awarded) pass.querySelector(`.pass-milestone[data-milestone="${milestone}"]`).classList.add('just-claimed');
      };
      if (navigator.locks?.request) await withStorageLock(progressLockName(profileId), collect);
      else collect();
      if (awarded && coins && pass.isConnected) {
        await flyCoinsToCounter(origin, coins, coins => {
          claim.balance += coins;
          if (activeProfile().id === profileId) updateCoinBalance(profileId);
        });
      }
    } finally {
      coinClaim = undefined;
      const activeId = activeProfile().id;
      updateCoinBalance(activeId, Boolean(coins && awarded && activeId === profileId));
      if (awarded && activeId === profileId) {
        const total = formatScore(availableCoins(profileId));
        announce(coins ? ui(`Claimed ${coins} coins. ${total} coins total.`, `Получено монет: ${coins}. Всего монет: ${total}.`) : ui('X Drop earned!', 'Получен икс-дроп!'));
        if (isDropMilestone(milestone) && visibleScreen === screen && pass.isConnected) showDrops(milestone);
        else if (pass.isConnected) scrollTrophyPass(pass, milestone);
        else scrollTrophyPass(main.querySelector('.trophy-pass'));
      }
    }
  }

  const homePlayerLabel = profile => profile.id === primaryId && profile.name === 'You'
    ? ui('The algebra arcade', 'Алгебраическая аркада') : ui(`Playing as ${profile.name}`, `Игрок: ${profile.name}`);

  function homePathMarkup(records, profileId) {
    const bests = lessonBests(records, profileId);
    const upcoming = course.find(unit => !(bests.get(unit.id) >= 4));
    const recent = mostRecentCheckpoint(records, profileId, bests);
    const graduated = bests.get(capstone.id) >= capstone.passMark;
    const next = bests.size ? upcoming || (graduated ? null : capstone) : null;
    const pathText = recent ? `${chapterText(recent.unit).title} · ${checkpointPosition(recent.saved)}`
      : next ? ui(`Up next · ${next.title}`, `Далее · ${chapterText(next).title}`) : graduated ? ui('All six chapters and the Algebra Final cleared.', 'Пройдены все шесть глав и итог по алгебре.') : ui('Six chapters with short, untimed checkpoints.', 'Шесть глав с короткими проверочными без таймера.');
    const pathAction = recent ? resumeCheckpointButton(recent.unit)
      : next ? `<button class="button secondary" type="button" data-action="preview-lesson" data-unit="${next.id}">${ui('Continue learning →', 'Продолжить обучение →')}</button>`
        : button(ui('Open path →', 'Открыть курс →'), 'learn');
    return `<span class="card-icon">${icon(graduated ? 'trophy' : 'target')}</span><div><h2 id="path-preview-title">${ui('Algebra Learning Path', 'Курс алгебры')}</h2><p>${pathText}</p></div>${pathAction}`;
  }

  function offerHomeSignIn() { return accountSessionChecked && !online.account; }

  function refreshHomeSignIn() {
    const prompt = main.querySelector('.home-sign-in');
    if (prompt) prompt.hidden = !offerHomeSignIn();
  }

  function showHome(focus = true) {
    stopRun();
    const records = readScores();
    const profile = activeProfile(readProfiles(records));
    const prestige = prestigeProgress(records, profile.id);
    render(`${online ? `<section class="home-sign-in" aria-labelledby="home-sign-in-title"${offerHomeSignIn() ? '' : ' hidden'}>
      <div><h2 id="home-sign-in-title">${ui('Play on the global leaderboard', 'Играй в мировом рейтинге')}</h2><p>${ui('Sync your progress and post your Sprint and Daily scores.', 'Синхронизируй прогресс и публикуй результаты спринта и ежедневных заданий.')}</p></div>
      ${button(`${icon('player-icon')} ${ui('Sign in', 'Войти')}`, 'open-sign-in', 'home-sign-in-button')}
    </section>` : ''}<section class="hero" aria-labelledby="home-title">
      <div class="hero-image" aria-hidden="true"></div><div class="hero-grid" aria-hidden="true"></div>
      <div class="hero-content">
        <p class="eyebrow hero-label"><span class="live-dot"></span> <span class="hero-player">${escape(homePlayerLabel(profile))}</span></p>
        <h1 id="home-title" class="hero-title" data-view-title tabindex="-1">${ui('Solve fast.', 'Решай быстро.')}<br><em>${ui('Score big.', 'Набирай очки.')}</em></h1>
        <p class="hero-description">${ui('60 seconds. One problem at a time.', '60 секунд. По одной задаче за раз.')}<br>${ui('Build a streak and beat your high score.', 'Решай задачи подряд и побей свой рекорд.')}</p>
        <div class="hero-actions">${button(`${icon('bolt')} ${ui('Start Sprint', 'Начать спринт')} ${arrow}`, 'sprint', 'primary')}<span class="hero-duration">${icon('clock')} ${ui('60 SEC', '60 СЕК')}</span></div>
      </div>
      ${trophyPassMarkup(profile.id, prestige.trophies)}
      <div class="hero-records">
        <button type="button" class="hero-record" data-action="sprint-scores">${homeBestMarkup(records, profile.id)}</button>
        <button type="button" class="hero-record hero-prestige" data-action="scores">${homePrestigeMarkup(prestige)}</button>
      </div>
    </section>
    <section class="modes" aria-labelledby="modes-title">
      <div class="section-heading"><h2 id="modes-title">${ui('Game modes', 'Режимы игры')}</h2><button class="text-button ranking-link" type="button" data-action="scores">${ui('View rankings', 'Смотреть рейтинг')} <span aria-hidden="true">→</span></button></div>
      <div class="mode-grid">
        ${modeCard('daily', 'lime', 'calendar', ui('The same ten problems for everyone.', 'Десять одинаковых задач для всех.'),
          dailyCardLabel(records, profile.id, today()), 'today-daily')}
        ${modeCard('practice', 'aqua', 'target', ui('Pick a skill or play a mixed focus set.', 'Выбери навык или решай разные задачи.'), ui('UNTIMED · HINTS & SOLUTIONS', 'БЕЗ ТАЙМЕРА · ПОДСКАЗКИ И РЕШЕНИЯ'))}
        ${duel ? modeCard('online-duel', 'pink', 'duel-icon', ui('Race a player to solve three Core problems.', 'Реши три задачи быстрее соперника.'), ui('LIVE 1V1 · TROPHIES', 'ОНЛАЙН 1 НА 1 · ТРОФЕИ'), 'online-duel', ui('Online Duel', 'Онлайн-дуэль')) : ''}
      </div>
    </section>
    <section class="path-preview" id="home-path" aria-labelledby="path-preview-title">${homePathMarkup(records, profile.id)}</section>`, { focus: focus ? undefined : null });
    scrollTrophyPass(main.querySelector('.trophy-pass'));
  }

  function panelHeading(mode, pictogram, theme, description, extra = '') {
    return `<div class="setup-heading ${theme}"><span class="card-icon">${icon(pictogram)}</span>${extra}<h1 data-view-title tabindex="-1">${modes[mode]}</h1><p>${description}</p></div>`;
  }

  function profileRunsMarkup(runs, title, id) {
    if (!runs.length) return '';
    const pictograms = { sprint: 'bolt', daily: 'calendar' };
    return `<section class="panel skill-report recent-runs" aria-labelledby="${id}"><h2 id="${id}">${title}</h2><ol>${runs.map(record => {
      const { mode, scope, correct, total, score, elapsed, created } = record;
      const date = new Date(created);
      const context = mode === 'daily' && validDate(scope) ? `${ui(archiveDate, russianArchiveDate).format(new Date(`${scope}T00:00:00Z`))} UTC` : Number.isFinite(date.getTime()) ? ui(matchDate, russianMatchDate).format(date) : '';
      const time = validTime(elapsed) ? ` · ${seconds(elapsed)}` : '';
      const outcome = mode === 'sprint' ? `${formatScore(score)} ${ui('pts', 'очк.')}` : `${correct}/${total || 10}${time}`;
      return `<li><button type="button" class="recent-run" data-action="run-standings" data-mode="${mode}" data-scope="${escape(scope || '')}"><span class="card-icon">${icon(pictograms[mode])}</span><span class="recent-run-mode"><strong>${modes[mode]}</strong>${context ? `<small>${escape(context)}</small>` : ''}</span><strong class="recent-outcome">${outcome}</strong><span aria-hidden="true">→</span><span class="visually-hidden">${ui('Open standings', 'Открыть рейтинг')}</span></button></li>`;
    }).join('')}</ol></section>`;
  }

  function profileStatsMarkup({ solved, streak, games, ranked }) {
    return `<div class="hud profile-stats">${hud(ui('Solved', 'Решено'), formatScore(solved), 'target')}${hud(ui('Best streak', 'Лучшая серия'), formatScore(streak), 'bolt')}${hud(ui('Games played', 'Сыграно игр'), formatScore(games), 'gamepad')}${hud(ui('Ranked runs', 'Игры в рейтинге'), formatScore(ranked), 'trophy')}</div>`;
  }

  function personalBestRuns(rankedRuns) {
    const bests = new Map();
    for (const record of rankedRuns) {
      const current = bests.get(record.mode);
      if (!current || compare(record.mode, record, current) < 0) bests.set(record.mode, record);
    }
    return visibleRankedModes.map(mode => bests.get(mode)).filter(Boolean);
  }

  function sprintHistoryMarkup(runs) {
    if (runs.length < 2) return '';
    const max = Math.max(1, ...runs.map(run => run.score));
    return `<section class="panel skill-report sprint-history" aria-labelledby="sprint-history-title">
      <div class="section-heading"><h2 id="sprint-history-title">${ui('Sprint history', 'История спринтов')}</h2><button class="text-button" type="button" data-action="sprint">${ui('Play Sprint →', 'Играть в спринт →')}</button></div>
      <ol aria-label="${ui('Recent Sprint scores, oldest first', 'Недавние результаты спринтов, от ранних к поздним')}" style="--run-count:${runs.length}">${runs.map(({ score, created }) => {
        const date = new Date(created);
        const label = Number.isFinite(date.getTime()) ? ui(` on ${matchDate.format(date)}`, ` · ${russianMatchDate.format(date)}`) : '';
        return `<li><span class="sprint-history-track" aria-hidden="true"><span style="--fill:${100 * (score / max)}%"></span></span><strong>${formatScore(score)}</strong><span class="visually-hidden"> ${ui('points', 'очк.')}${escape(label)}</span></li>`;
      }).join('')}</ol>
      <div class="sprint-history-axis" aria-hidden="true"><span>${ui('Oldest', 'Раньше')}</span><span>${ui('Latest', 'Недавно')}</span></div>
    </section>`;
  }

  function backupSource(profileId) {
    const key = backupSourcePrefix + profileId;
    let source = backupSources.get(key);
    try { source ||= localStorage.getItem(key); } catch { /* The current session keeps its backup ID. */ }
    if (!source) {
      source = newId();
      backupSources.set(key, source);
      try { localStorage.setItem(key, source); } catch { /* The current session keeps its backup ID. */ }
    }
    return source;
  }

  function localProgressSave(profile) {
    const source = backupSource(profile.id);
    const records = [...readScoreEntries()].filter(([key, record]) => playerId(record) === profile.id &&
      (!key.startsWith(`${scorePrefix}account-`) || record.cloudEdited))
      .map(([key, { cloudEdited, ...record }]) => [key, record]);
    const daily = new Set(records.filter(([, record]) => record.mode === 'daily').map(([, record]) => record.scope).filter(validDate));
    const attemptPrefix = dailyAttemptKey('', profile.id);
    const includeAttempt = key => { if (key?.startsWith(attemptPrefix) && validDate(key.slice(attemptPrefix.length))) daily.add(key.slice(attemptPrefix.length)); };
    sessionDailyAttempts.forEach(includeAttempt);
    try { for (let index = 0; index < localStorage.length; index++) includeAttempt(localStorage.key(index)); }
    catch { /* Recorded challenge dates are still available. */ }
    const examples = course.map(unit => [unit.id, readGuidedProgress(unit.id, profile.id).saved]).filter(([, save]) => save?.updated);
    const loadout = battle && readBattleLoadout(profile.id);
    const { trophyClaims, trophyRewardClaims } = readPassClaims(profile.id);
    return { version: 1, source, profile, records, review: reviewQueue(profile.id),
      reviewUpdated: reviewVersion(profile.id), daily: [...daily], examples,
      ...(trophyClaims.length && { trophyClaims }),
      ...(trophyRewardClaims.length && { trophyRewardClaims }),
      ...(loadout?.updated && { battle: loadout }) };
  }

  function accountScoreKey(prefix, source, key) {
    return key.startsWith(prefix) ? key : `${prefix}${source}:${key.slice(scorePrefix.length)}`;
  }

  function recoverAccountProgress(account, progress) {
    const id = accountProfileId(account);
    if (checkedAccountSaves.has(id) || online.account?.id !== account.id) return;
    checkedAccountSaves.add(id);
    if (pendingProgress(id)) return;
    const local = localProgressSave(activeProfile());
    const saves = progress?.saves || [];
    const prefix = `${scorePrefix}account-${account.id}:`;
    const remoteRecords = new Map();
    let remoteLoadout;
    for (const save of saves) {
      for (const [sourceKey, record] of save.records) {
        const key = accountScoreKey(prefix, save.source, sourceKey);
        if (advancesProgress(record, remoteRecords.get(key))) remoteRecords.set(key, record);
      }
      if (battle) remoteLoadout = battle.mergeLoadouts(remoteLoadout, save.battle);
    }
    const remoteClaims = mergeTrophyClaims(...saves.map(save => save.trophyClaims));
    const missingRecord = local.records.some(([key, record]) => advancesProgress(record, remoteRecords.get(accountScoreKey(prefix, local.source, key))));
    const missingClaims = local.trophyClaims?.some(milestone => !remoteClaims.includes(milestone));
    const missingLoadout = battle && battle.mergeLoadouts(remoteLoadout, local.battle) !== remoteLoadout;
    if (missingRecord || missingClaims || missingLoadout) queueAccountProgress(id);
  }

  function useAccountProgress(requestAccount, progress, refresh = false) {
    const account = online.account;
    if (!account || account.id !== requestAccount?.id) return false;
    const id = accountProfileId(account);
    let changed = rememberDuelAdjustment(account.id, progress?.duel);
    const saves = progress?.saves || [];
    if (progress?.purchases || progress?.drops || progress?.bonusDrops || progress?.dailyRewards) {
      const purchases = Object.entries(progress.purchases || {});
      const rewards = battle?.dropInventory(progress.drops);
      changed = rememberShopInventory(id, [...purchases.map(([item]) => item), ...(rewards?.owned || [])],
        purchases.reduce((sum, [, price]) => sum + price, 0), progress.drops, progress.bonusDrops, progress.dailyRewards) || changed;
    }
    if (!saves.every(validProgressSave)) throw Error('A stored X rush save could not be opened.');
    restoringAccountProgress = true;
    try {
      const source = backupSource(id);
      const accountPrefix = `${scorePrefix}account-${account.id}:`;
      const thisDevicePrefix = `${accountPrefix}${source}:`;
      const existing = readScoreEntries();
      const originalLoadout = battle && readBattleLoadout(id);
      let loadout = originalLoadout;
      for (const save of saves) {
        for (const [sourceKey, record] of save.records) {
          const canonical = accountScoreKey(accountPrefix, save.source, sourceKey);
          const key = canonical.startsWith(thisDevicePrefix) ? scorePrefix + canonical.slice(thisDevicePrefix.length) : canonical;
          const previous = existing.get(key);
          if (advancesProgress(record, previous)) {
            const restored = { ...record, profileId: id, name: account.name, ...(record.practiceKey && { practiceKey: key }) };
            saveScore(restored, key);
            existing.set(key, restored);
            changed = true;
          }
        }
        save.daily.forEach(date => markDailyAttempt(date, id));
        restoreGuidedExamples(save, id);
        if (battle) loadout = battle.mergeLoadouts(loadout, save.battle);
      }
      if (loadout !== originalLoadout) {
        writeBattleLoadout(id, loadout);
        changed = true;
      }
      const mergedTrophyClaims = saveTrophyClaims(id, mergeTrophyClaims(...saves.map(save => save.trophyClaims)),
        mergeTrophyClaims(...saves.map(save => save.trophyRewardClaims)));
      const review = progress?.review || (saves.length ? { updated: progress.updated,
        questions: [...new Map(saves.flatMap(save => save.review).map(question => [questionKey(question), question])).values()].slice(-12) } : null);
      if (review && review.updated > reviewVersion(id)) {
        writeReviewQueue(id, review.questions, review.updated);
      }
      saveProfile({ id, name: account.name });
      selectProfile(id);
      if (mergedTrophyClaims) {
        updateCoinBalance(id);
        const pass = main.querySelector('.trophy-pass');
        if (pass?.dataset.profile === id) refreshTrophyPass(pass, id, trophiesFor(readScores(), id));
      }
      if (refresh && (changed || mergedTrophyClaims)) refreshAccountView(account);
      return Boolean(saves.length);
    } finally { restoringAccountProgress = false; }
  }

  function pendingProgress(id) {
    try { return pendingAccountProgress.get(id) || localStorage.getItem(accountDirtyPrefix + id); }
    catch { return pendingAccountProgress.get(id); }
  }

  function queueAccountProgress(id) {
    if (restoringAccountProgress || !id.startsWith('account:') || !online) return;
    const revision = newId();
    try {
      localStorage.setItem(accountDirtyPrefix + id, revision);
      pendingAccountProgress.delete(id);
    } catch { pendingAccountProgress.set(id, revision); }
    scheduleAccountProgress();
  }

  function scheduleAccountProgress() {
    if (accountProgressTimer !== undefined) return;
    const delay = Math.max(450, Math.max(accountNextSaveAt, accountRetryAt) - Date.now());
    accountProgressTimer = setTimeout(() => {
      accountProgressTimer = undefined;
      return syncAccountProgress();
    }, delay);
  }

  function accountSaveStatus(message) {
    const status = main.querySelector('#account-save-status');
    if (status) status.textContent = message;
  }

  async function syncAccountProgress(keepalive = false, force = false) {
    const account = online?.account;
    const id = accountProfileId(account);
    const revision = id && pendingProgress(id);
    if (!revision) return;
    if (postingAccountProgress && (!keepalive || postingAccountProgress.revision === revision)) return postingAccountProgress.request.catch(() => {});
    if (keepaliveAccountRevision === revision) return;
    if (!force && (accountRetryAt > Date.now() || (!keepalive && accountNextSaveAt > Date.now()))) {
      if (!keepalive) scheduleAccountProgress();
      return;
    }
    const save = localProgressSave(activeProfile());
    if (!validProgressSave(save)) {
      accountSaveStatus(ui('Account sync is pending. This browser has progress that needs to be repaired.', 'Синхронизация ожидает восстановления прогресса в этом браузере.'));
      return;
    }
    if (keepalive && new Blob([JSON.stringify(save)]).size > 60_000) return;
    accountSaveStatus(ui('Saving account progress…', 'Сохраняем прогресс в аккаунте…'));
    accountNextSaveAt = Date.now() + 1250;
    const request = online.progress(save, { accountId: account.id, keepalive });
    if (keepalive) keepaliveAccountRevision = revision;
    else postingAccountProgress = { revision, request };
    try {
      const progress = await request;
      accountRetryAt = 0;
      accountRetryDelay = 0;
      if (!keepalive && !run && online.account?.id === account.id) {
        useAccountProgress(account, progress, true);
      }
      if (pendingProgress(id) === revision) {
        pendingAccountProgress.delete(id);
        try { localStorage.removeItem(accountDirtyPrefix + id); } catch { /* A repeated save is safe. */ }
        accountSaveStatus(ui('Progress saved to your account.', 'Прогресс сохранён в аккаунте.'));
      }
    } catch (error) {
      const retryable = !error.status || error.status === 429 || error.status >= 500;
      if (retryable && online.account?.id === account.id) {
        accountRetryDelay = error.status === 429 ? (error.retryAfter || 60_000) : Math.min(60_000, Math.max(2_000, accountRetryDelay * 2));
        accountRetryAt = Date.now() + accountRetryDelay;
        scheduleAccountProgress();
      }
      accountSaveStatus(retryable ? ui('Progress sync pending. X rush will retry automatically.', 'Синхронизация отложена. X rush повторит попытку автоматически.')
        : requestMessage(error, 'Couldn’t sync your progress.', 'Не удалось синхронизировать прогресс.'));
    }
    finally {
      if (keepalive && keepaliveAccountRevision === revision) keepaliveAccountRevision = undefined;
      if (postingAccountProgress?.request === request) postingAccountProgress = undefined;
      const pending = pendingProgress(id);
      if (pending && pending !== revision && !keepalive) scheduleAccountProgress();
    }
  }

  function refreshAccountView(account) {
    if (visibleScreen?.view === 'profile') refreshVisibleProfile();
    else if (visibleScreen?.view === 'battle-collection' && collectionProfileId === accountProfileId(account)) {
      if (document.activeElement?.closest?.('.battle-name-form')) return;
      const control = document.activeElement?.closest?.('.battle-collection [data-action]');
      const { action, item, type, slot } = control?.dataset || {};
      const focus = action === 'battle-edit-slot' ? `[data-action="battle-edit-slot"][data-slot="${slot}"]`
        : action === 'battle-equip' ? `[data-action="battle-equip"][data-item="${item}"]${slot === undefined ? ':not([data-slot])' : `[data-slot="${slot}"]`}`
        : action === 'battle-tab' ? `[data-action="battle-tab"][data-type="${type}"]`
        : ['battle-back', 'battle-prestige', 'battle-cancel-badge'].includes(action) ? `[data-action="${action}"]` : undefined;
      showBattleCollection(collectionProfileId, { keepPosition: true, focus });
    } else if (visibleScreen?.page === 'learn' && visibleScreen.view === 'learn') showLearn();
    else refreshLocalScores({ storageArea: localStorage });
  }

  function refreshAccountProgress() {
    const account = online?.account;
    if (!account || run || readingAccountProgress) return;
    readingAccountProgress = online.progress().then(progress => {
      if (run || online.account?.id !== account.id) return;
      useAccountProgress(account, progress);
      recoverAccountProgress(account, progress);
      refreshAccountView(account);
    }).catch(() => {
      accountSaveStatus(ui('Using the copy on this browser. Account sync will retry when you reconnect.', 'Используется копия в браузере. Синхронизация продолжится при подключении.'));
    }).finally(() => {
      readingAccountProgress = undefined;
      syncAccountProgress();
    });
  }

  function accountMarkup() {
    const account = online.account;
    if (account) {
      return `<h2 id="online-account-title">${ui('X rush account', 'Аккаунт X rush')}</h2><p>${ui('Signed in as', 'Вы вошли как')} <strong>${escape(account.name)}</strong>. ${ui('Your personal stats and progress sync across devices.', 'Статистика и прогресс синхронизируются между устройствами.')}</p>
        <p id="account-save-status" role="status">${pendingProgress(accountProfileId(account)) ? ui('Account sync pending…', 'Ожидаем синхронизации…') : ui('Account sync is on.', 'Синхронизация включена.')}</p>
        <form data-form="online-account"><button type="submit" class="button secondary">${ui('Sign out', 'Выйти')}</button><p class="account-message" role="status"></p></form>`;
    }
    const registering = accountMode === 'register';
    const currentName = registering ? activeProfile().name : '';
    const username = currentName === 'You' || currentName === 'Player' ? '' : newProfileName(currentName);
    return `<h2 id="online-account-title" tabindex="-1">${registering ? ui('Create an X rush account', 'Создать аккаунт X rush') : ui('Sign in to X rush', 'Войти в X rush')}</h2><p>${ui('Post your Sprint and Daily scores to the global rankings.', 'Публикуйте свои результаты спринта и задания дня в мировом рейтинге.')}</p>
      <form class="setup-form account-form" data-form="online-account">
        ${registering ? `<label for="account-name">${ui('Username', 'Имя игрока')}</label>
        <input id="account-name" name="name" type="text" value="${escape(username)}" maxlength="${profileNameLimit}" required>` : ''}
        <label for="account-email">${ui('Gmail address', 'Адрес Gmail')}</label>
        <input id="account-email" name="email" type="email" placeholder="${ui('you@gmail.com', 'primer@gmail.com')}" autocomplete="username" maxlength="160" required>
        <label for="account-password">${ui('X rush password', 'Пароль X rush')}</label>
        <input id="account-password" name="password" type="password" autocomplete="${registering ? 'new-password' : 'current-password'}" maxlength="128"${registering ? ` minlength="8" pattern=".*[0-9].*" title="${ui('At least 8 characters and one number', 'Не менее 8 символов и одной цифры')}" aria-describedby="account-hint"` : ''} required>
        ${registering ? `<p id="account-hint">${ui('Choose a separate password with at least 8 characters, including one number.', 'Придумайте отдельный пароль из 8 или более символов, включая хотя бы одну цифру.')}</p>` : ''}
        <div class="account-actions"><button type="submit" class="button primary">${registering ? ui('Create account', 'Создать аккаунт') : ui('Sign in', 'Войти')}</button>
          <button type="button" class="text-button" data-action="switch-account-mode">${registering ? ui('Already have an account?', 'Уже есть аккаунт?') : ui('Create an account', 'Создать аккаунт')}</button></div>
        <p class="account-message" role="status"></p>
      </form>`;
  }

  function showSignIn(returnTo = 'home') {
    if (!online || online.account) return;
    accountMode = 'login';
    const back = { 'online-duel': ui('← Back to Online Duel', '← К онлайн-дуэли'), shop: ui('← Back to Shop', '← В магазин'), home: ui('← Back to arcade', '← В главное меню') };
    render(`<div class="narrow screen"><button type="button" class="back-link" data-action="${returnTo}">${back[returnTo]}</button>
      <section class="panel setup-panel account-panel" aria-labelledby="online-account-title">${accountMarkup()}</section>
    </div>`, { page: returnTo === 'shop' ? 'shop' : 'play', view: returnTo === 'home' ? 'sign-in' : `sign-in-${returnTo}`, depth: 1, focus: '#online-account-title' });
  }

  async function submitAccount(form, data) {
    const operation = online.account ? 'logout' : accountMode;
    const control = form.querySelector('button[type="submit"]');
    if (control.disabled) return;
    control.disabled = true;
    const message = form.querySelector('.account-message');
    try {
      if (operation === 'logout') {
        const posting = postingAccountProgress?.request;
        if (posting) await posting.catch(() => {});
        await syncAccountProgress(false, true);
        checkedAccountSaves.delete(accountProfileId(online.account));
      }
      const account = await online.authenticate(operation, operation === 'logout' ? {} : {
        email: data.get('email'), password: data.get('password'),
        ...(operation === 'register' && { name: data.get('name') }),
      });
      accountSessionChecked = true;
      refreshHomeSignIn();
      refreshInbox();
      if (operation === 'logout') {
        accountMode = 'login';
        if (activeProfileId.startsWith('account:')) selectProfile(primaryId);
      } else {
        accountNextSaveAt = accountRetryAt = accountRetryDelay = 0;
        useAccountProgress(account, null);
        try {
          const progress = await online.progress();
          useAccountProgress(account, progress);
          recoverAccountProgress(account, progress);
        } catch { refreshAccountProgress(); }
        syncAccountProgress();
      }
      if (form.isConnected) {
        if (visibleScreen?.view === 'sign-in-online-duel') openDuel();
        else if (visibleScreen?.view === 'sign-in-shop') loadShop();
        else if (visibleScreen?.view === 'sign-in') showHome();
        else showProfile();
      }
      announce(account ? ui(`Signed in as ${account.name}.`, `Вы вошли как ${account.name}.`) : ui('Signed out of X rush.', 'Вы вышли из X rush.'));
    } catch (error) {
      message.textContent = requestMessage(error, 'Couldn’t update your account.', 'Не удалось выполнить действие с аккаунтом. Попробуйте ещё раз.');
      control.disabled = false;
    }
  }

  async function saveAccountName(form, wanted) {
    const submit = form.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    try {
      const account = await online.rename(wanted);
      const profile = { id: accountProfileId(account), name: account.name };
      saveProfile(profile);
      refreshSavedName(form, profile);
      announce(ui('Account name saved.', 'Имя аккаунта сохранено.'));
    } catch (error) {
      const input = form.elements.namedItem('name');
      const message = requestMessage(error, 'Couldn’t save your name.', 'Не удалось сохранить имя.');
      input.setCustomValidity(message);
      input.reportValidity();
      announce(message);
    } finally { submit.disabled = false; }
  }

  function refreshSavedName(form, profile) {
    if (visibleScreen?.view === 'battle-collection' && collectionProfileId === profile.id) {
      const input = main.querySelector('#battle-player-name');
      if (input && (form.isConnected || newProfileName(input.value) === profile.name)) input.value = input.dataset.savedName = profile.name;
      showBattleCollection(profile.id, { keepPosition: true, focus: form.isConnected ? '#battle-player-name' : null });
    } else if (visibleScreen?.view === 'profile' && activeProfile().id === profile.id) showProfile();
  }

  function refreshVisibleProfile() {
    const screen = visibleScreen;
    const refresh = () => {
      if (visibleScreen === screen && !document.activeElement?.closest?.('form, details')) showProfile({ refresh: true });
    };
    const crest = main.querySelector('.profile-prestige-intro');
    const playing = crest?.getAnimations?.({ subtree: true }).filter(animation => animation.playState === 'running');
    if (playing?.length) Promise.allSettled(playing.map(animation => animation.finished)).then(refresh);
    else refresh();
  }

  function showProfile({ refresh = false } = {}) {
    stopRun();
    const records = readScores();
    const profiles = readProfiles(records);
    const profile = activeProfile(profiles);
    const history = records.filter(record => playerId(record) === profile.id && record.mode !== 'onlineDuel');
    const rankedRuns = history.filter(record => visibleRankedModes.includes(record.mode));
    const bestRuns = personalBestRuns(rankedRuns);
    const rankedByDate = [...rankedRuns].sort((a, b) => (b.created || 0) - (a.created || 0));
    const recentSprints = rankedByDate.filter(record => record.mode === 'sprint' && record.score >= 0).slice(0, 7).reverse();
    const stats = collectSkills(history);
    const prestige = prestigeProgress(records, profile.id);
    const revealPrestige = visibleScreen?.view !== 'profile' || shownProfileCard?.id !== profile.id || shownProfileCard?.level !== prestige.level;
    shownProfileCard = { id: profile.id, level: prestige.level };
    const played = records.filter(record => record.trophyTopUp !== true);
    const modeTrophies = Object.keys(modes).map(mode => [mode, trophiesFor(played.filter(record => record.mode === mode), profile.id)]);
    const archivedTrophies = trophiesFor(played.filter(record => record.mode === 'duel'), profile.id);
    if (archivedTrophies) modeTrophies.push(['duel', archivedTrophies]);
    const duelStats = profile.id.startsWith('account:') ? duelAdjustment(profile.id) : null;
    const activity = profileActivity(history, duelStats?.games);
    if (duelStats) modeTrophies.push(['onlineDuel', duelStats.trophies]);
    const topUp = prestige.trophies - trophiesFor(played, profile.id);
    if (topUp) modeTrophies.push(['topUp', topUp]);
    const bests = lessonBests(records, profile.id);
    const cleared = course.filter(unit => bests.get(unit.id) >= 4).length;
    const bestDaily = bestRuns.find(record => record.mode === 'daily')?.correct || 0;
    const milestones = [
      { title: ui('Five in a row', 'Пять подряд'), icon: 'bolt', value: activity.streak, target: 5 },
      { title: ui('Perfect Daily', 'Задание дня без ошибок'), icon: 'calendar', value: bestDaily, target: 10 },
      { title: ui('Algebra path cleared', 'Курс алгебры пройден'), icon: 'target', value: cleared, target: course.length },
      { title: ui('Algebra Final cleared', 'Итоговая проверочная пройдена'), icon: 'trophy', value: bests.get(capstone.id) || 0, target: capstone.passMark },
      { title: ui('First prestige', 'Первый престиж'), icon: 'trophy', value: prestige.trophies, target: trophiesPerPrestige },
    ];
    render(`<div class="narrow screen profile-screen"><button type="button" class="back-link" data-action="home">${ui('← Back to arcade', '← В главное меню')}</button>
      <section class="panel setup-panel profile-panel">
        ${battle ? `<div class="profile-battle-card">${battleCardMarkup(profile, records, { profileView: true, revealPrestige })}
          <button type="button" class="button secondary profile-card-edit" data-action="battle-collection" data-profile="${escape(profile.id)}" aria-label="${ui('Edit battle card', 'Изменить боевую карточку')}" title="${ui('Edit battle card', 'Изменить боевую карточку')}">${icon('pencil')}</button></div>`
          : `<h1 data-view-title tabindex="-1">${escape(playerName(profile.name, profile.id))}</h1>`}
        ${profileStatsMarkup(activity)}
        ${typeof navigator.vibrate === 'function' ? `<button type="button" class="text-button haptics-button" data-action="haptics"></button>` : ''}
      </section>
      ${languageSettingsMarkup()}
      ${online ? `<section class="panel setup-panel account-panel" aria-labelledby="online-account-title">${accountMarkup()}</section>` : ''}
      ${prestigePanel(prestige, playerName(profile.name, profile.id), modeTrophies)}
      <div class="trophy-rates" aria-label="${ui('Base trophies per correct answer', 'Базовые трофеи за верный ответ')}">${Object.entries(trophyRates).map(([level, value]) => `<span data-level="${level}">${levelText(level)} · <strong>${value}</strong> ${ui('ranked', 'рейтинг')} / <strong>${trophyReward(level, 'practice')}</strong> ${ui('practice', 'тренировка')}</span>`).join('')}</div>
      ${queuePanel(profile.id)}
      ${profileRunsMarkup(bestRuns, ui('Personal bests', 'Личные рекорды'), 'personal-bests-title')}
      ${sprintHistoryMarkup(recentSprints)}
      ${profileRunsMarkup(rankedByDate.slice(0, 5), ui('Recent ranked runs', 'Недавние рейтинговые раунды'), 'recent-runs-title')}
      <section class="panel skill-report milestones"><h2>${ui('Milestones', 'Достижения')}</h2><div class="milestone-grid">${milestones.map(({ title, icon: pictogram, value, target }) => {
        const complete = value >= target;
        return `<div class="milestone${complete ? ' complete' : ''}"><span class="card-icon">${icon(pictogram)}</span><div><h3>${title}</h3>
          <progress aria-label="${title}" value="${Math.min(value, target)}" max="${target}"></progress>
          <p>${complete ? ui('Earned ✓', 'Получено ✓') : `${formatScore(value)} / ${formatScore(target)}`}</p></div></div>`;
      }).join('')}</div></section>
      <section class="panel skill-report"><h2>${ui('Skill practice', 'Тренировка навыков')}</h2><div class="skill-grid">${skills.map(skill => {
        const progress = stats.get(skill.id);
        const summary = progress?.tried ? ui(`${formatScore(progress.correct)} of ${formatScore(progress.tried)} correct`, `Верно: ${formatScore(progress.correct)} из ${formatScore(progress.tried)}`) : skillText(skill).description;
        const accuracy = progress?.tried ? `<progress class="skill-accuracy" aria-hidden="true" value="${progress.correct}" max="${progress.tried}"></progress>` : '';
        return `<button type="button" class="skill-button" data-action="start-practice" data-skill="${skill.id}"><strong>${skillText(skill).name}</strong><span>${summary}</span>${accuracy}${arrow}</button>`;
      }).join('')}</div></section>
    </div>`, { page: 'profile', focus: refresh ? null : undefined, scroll: !refresh });
    if (battle && revealPrestige && prestige.level) playSound('profile-prestige');
    updateHaptics();
  }

  function capstoneUnlocked(bests) {
    return course.every(unit => bests.get(unit.id) >= 4);
  }

  function availableLesson(id) {
    if (id !== capstone.id) return course.find(unit => unit.id === id);
    const records = readScores();
    const profile = activeProfile(readProfiles(records));
    if (capstoneUnlocked(lessonBests(records, profile.id))) return capstone;
  }

  function showLearn() {
    stopRun();
    const records = readScores();
    const profile = activeProfile(readProfiles(records));
    const bests = lessonBests(records, profile.id);
    const cleared = course.filter(unit => bests.get(unit.id) >= 4).length;
    const next = course.find(unit => !(bests.get(unit.id) >= 4));
    const finalBest = bests.get(capstone.id);
    const finalCleared = finalBest >= capstone.passMark;
    const finalStatus = finalCleared ? ui('Cleared ✓', 'Пройдено ✓') : ui(`${capstone.questionCount} mixed problems`, `Задач по разным темам: ${capstone.questionCount}`);
    const finalTarget = finalBest === undefined ? ui(`${capstone.passMark} correct to pass`, `Для зачёта: ${capstone.passMark} верных ответов`) : ui(`${finalBest}/${capstone.questionCount} personal best`, `Лучший результат: ${finalBest}/${capstone.questionCount}`);
    const recent = mostRecentCheckpoint(records, profile.id, bests);
    const example = course.map(unit => ({ unit, state: readGuidedProgress(unit.id, profile.id) }))
      .filter(({ state }) => state.step > 0 && !state.guide.check.choices[state.choice]?.correct)
      .sort((a, b) => b.state.updated - a.state.updated)[0];
    render(`<div class="narrow screen course-screen">
      <section class="panel setup-panel course-intro"><div class="setup-heading aqua"><span class="card-icon">${icon('target')}</span><h1 data-view-title tabindex="-1">${ui('Algebra Learning Path', 'Курс алгебры')}</h1><p>${ui('Open a chapter for a short lesson and a quick check. Get at least 4 of 5 answers correct to clear a chapter checkpoint.', 'В каждой главе есть короткий урок и проверка. Чтобы пройти главу, ответьте верно хотя бы на 4 задачи из 5.')}</p></div>
        <div class="course-progress"><progress value="${cleared}" max="${course.length}" aria-label="${ui('Chapters cleared', 'Пройденные главы')}"></progress><strong>${ui(`${cleared} / ${course.length} cleared`, `Глав пройдено: ${cleared} из ${course.length}`)}</strong></div>
        ${recent ? `<div class="course-resume"><div><strong>${chapterText(recent.unit).title}</strong><p>${checkpointPosition(recent.saved)}</p></div>${resumeCheckpointButton(recent.unit)}</div>` : ''}
        ${example ? `<div class="course-resume"><div><strong>${escape(example.state.guide.title)}</strong><p>${example.state.step === example.state.guide.steps.length ? quickCheckLabel() : stepLabel(example.state.step + 1, example.state.guide.steps.length)}</p></div><button class="button secondary" type="button" data-action="preview-lesson" data-unit="${example.unit.id}">${ui('Resume worked example →', 'Продолжить разбор →')}</button></div>` : ''}
      </section>
      ${queuePanel(profile.id)}
      <ol class="course-list">${course.map((unit, index) => {
        const best = bests.get(unit.id);
        const unfinished = unfinishedCheckpoint(records, profile.id, unit);
        const status = unfinished ? ui('Resume', 'Продолжить') : best >= 4 ? ui('Cleared', 'Пройдено') : unit === next ? ui('Up next', 'Далее') : '';
        return `<li><button type="button" class="course-unit${unit === next ? ' next-unit' : ''}${best >= 4 ? ' cleared-unit' : ''}" data-action="preview-lesson" data-unit="${unit.id}">
          <span class="unit-number">${best >= 4 ? '✓' : index + 1}</span><span class="unit-details"><strong>${chapterText(unit).title}</strong><span>${chapterText(unit).summary}</span></span>
          <span class="unit-status">${status}${best !== undefined ? ` <small>${ui(`${best}/5 best`, `Лучший: ${best}/5`)}</small>` : ''}</span>${arrow}
        </button></li>`;
      }).join('')}</ol>
      <section class="path-preview capstone-card" aria-labelledby="final-title"><span class="card-icon">${icon('trophy')}</span><div><h2 id="final-title">${chapterText(capstone).title}</h2>
        <p>${next ? ui('Clear all six chapters to unlock.', 'Пройдите все шесть глав, чтобы открыть итог.') : `${finalStatus} · ${finalTarget}`}</p></div>
        ${next ? '' : `<button class="button secondary" type="button" data-action="preview-lesson" data-unit="${capstone.id}">${ui('Open final →', 'Открыть итог →')}</button>`}</section>
    </div>`, { page: 'learn' });
  }

  function lessonExample(id, example) {
    const original = example === 'alternate' ? alternateExamples[id] : workedExamples[id];
    return language === 'ru' && russian ? russian.guide(id, example, original) : original;
  }

  function readGuidedProgress(id, profileId, requested) {
    const key = `${guidedProgressPrefix}${profileId}:${id}`;
    let saved = sessionGuidedProgress.get(key);
    if (!saved) {
      try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* Start at the first step. */ }
    }
    const example = (requested ?? saved?.example) === 'alternate' && alternateExamples[id] ? 'alternate' : 'main';
    const guide = lessonExample(id, example);
    const count = guide.steps.length;
    const attempt = saved?.attempts?.[example];
    const step = Number.isSafeInteger(attempt?.step) && attempt.step >= 0 && attempt.step <= count ? attempt.step : 0;
    const reached = Number.isSafeInteger(attempt?.reached) ? Math.min(count, Math.max(attempt.reached, step)) : step;
    const choice = Number.isSafeInteger(attempt?.choice) && guide.check.choices[attempt.choice] ? attempt.choice : undefined;
    return { key, profileId, example, guide, step, reached, choice, saved, updated: saved?.updated || 0 };
  }

  function saveGuidedProgress({ key, profileId, example, saved }, step, reached, choice) {
    const progress = { example, updated: Date.now(), attempts: { ...saved?.attempts, [example]: { step, reached, choice } } };
    writeGuidedProgress(key, progress);
    queueAccountProgress(profileId);
  }

  function writeGuidedProgress(key, progress) {
    try {
      localStorage.setItem(key, JSON.stringify(progress));
      sessionGuidedProgress.delete(key);
    } catch { sessionGuidedProgress.set(key, progress); }
  }

  function restoreGuidedExamples(save, profileId) {
    for (const [unit, progress] of save.examples || []) {
      if (!Object.hasOwn(workedExamples, unit)) continue;
      const { key, updated } = readGuidedProgress(unit, profileId);
      if (progress.updated > updated) writeGuidedProgress(key, progress);
    }
  }

  function motionMarkup({ before, terms, cancel }) {
    const pattern = terms.map(term => term.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')).join('|');
    const parts = before.split(new RegExp(`(${pattern})`, 'g'));
    return `<span class="guided-motion-before" aria-hidden="true">${parts.map((part, index) => index % 2
      ? `<span class="guided-motion-term${cancel ? ' cancels' : ''}">${escape(part)}</span>`
      : escape(part)).join('')}</span>`;
  }

  function guidedLessonMarkup(id, { step = 0, reached = step, choice: selected, example = 'main' } = {}, direction = '') {
    const guide = lessonExample(id, example);
    const count = guide.steps.length;
    const checking = step === count;
    const choice = guide.check.choices[selected];
    const title = checking ? guide.check.prompt : guide.steps[step].title;
    const rows = checking ? [guide.check] : guide.steps.slice(0, step + 1);
    const equations = rows.map(({ equation, highlight, motion }, index) => {
      const current = index === rows.length - 1;
      const math = current && highlight
        ? equation.split(highlight).map(escape).join(`<mark>${escape(highlight)}</mark>`)
        : escape(equation);
      if (current && motion && direction === 'next') {
        return `<li class="guided-equation current guided-transform">${motionMarkup(motion)}<span class="guided-motion-after">${math}</span></li>`;
      }
      return `<li class="guided-equation${current ? ' current' : ''}${current && direction ? ` slide-${direction}` : ''}">${math}</li>`;
    }).join('');
    const responses = checking ? `<div class="guided-choices" role="group" aria-label="${ui('Quick check answers', 'Варианты ответа')}">${guide.check.choices.map(({ value }, index) => `<button type="button" class="guided-choice" data-action="guide-answer" data-index="${index}" aria-pressed="${selected === index}"${selected === index ? ` data-response="${choice.correct ? 'correct' : 'retry'}"` : ''}${choice?.correct && selected !== index ? ' disabled' : ''}>${escape(value)}</button>`).join('')}</div>` : '';
    const feedback = checking && choice ? `<p class="guided-feedback ${choice.correct ? 'correct' : 'retry'}"><strong>${choice.correct ? ui('Correct!', 'Верно!') : ui('Try again', 'Попробуйте ещё раз')}</strong> ${escape(choice.note)}</p>` : '';
    const hint = checking && !choice?.correct && guide.check.hint ? `<details class="guided-hint"><summary>${ui('Show a hint', 'Показать подсказку')}</summary><p>${escape(guide.check.hint)}</p></details>` : '';
    const variants = `<div class="guided-variants" role="group" aria-label="${ui('Worked examples', 'Примеры с разбором')}">${['main', 'alternate'].map(name =>
      `<button type="button" class="guided-choice" data-action="guide-example" data-example="${name}" aria-pressed="${example === name}">${escape(topicText(lessonExample(id, name).topic))}</button>`).join('')}</div>`;
    const steps = `<ol class="guided-steps" aria-label="${ui('Worked example steps', 'Шаги разбора')}">${[...guide.steps, { title: quickCheckLabel() }].map(({ title }, index) =>
      `<li><button type="button" class="guided-step" data-action="guide-step" data-index="${index}" aria-label="${index === count ? title : `${ui('Step', 'Шаг')} ${index + 1}. ${escape(title)}`}"${step === index ? ' aria-current="step"' : ''}${index < reached ? ' data-visited' : ''}${index === count && reached < count - 1 ? ' disabled' : ''}>${index === count ? '✓' : index + 1}</button></li>`).join('')}</ol>`;
    const graph = guide.graph && !checking ? `<figure class="guided-graph"><div class="guided-plot"><canvas width="${graphWidth}" height="${graphHeight}" aria-hidden="true"></canvas><canvas class="guided-segments" width="${graphWidth}" height="${graphHeight}" aria-hidden="true"></canvas></div><figcaption>${escape(guide.steps[step].graphLabel)}</figcaption></figure>` : '';
    return `<div class="guided-heading"><div><h2>${ui('Worked example', 'Пример с разбором')}</h2><p>${escape(guide.title)}</p></div>
      <div class="guided-progress"><span>${checking ? quickCheckLabel() : stepLabel(step + 1, count)}</span><progress class="visually-hidden" aria-label="${ui('Worked example progress', 'Ход разбора')}" value="${step + 1}" max="${count + 1}"></progress>
        <span class="guided-progress-track" aria-hidden="true"><span style="--step-fill:${(step + 1) / (count + 1)}"></span></span></div></div>
      ${variants}${steps}<div class="guided-frame"><div class="guided-stage"${direction ? ` data-direction="${direction}"` : ''}>
        <div><ol class="guided-board" role="list" aria-label="${checking ? ui('Quick check problem', 'Задача для проверки') : ui('Equation steps', 'Шаги решения')}">${equations}</ol>${graph}</div>
        <div class="guided-note"><h3 class="guided-step-title" tabindex="-1">${escape(title)}</h3>${checking ? responses + feedback + hint : `<p>${escape(guide.steps[step].note)}</p>`}</div></div></div>
      <div class="guided-actions">
        <button class="button secondary" type="button" data-action="guide-prev"${step === 0 ? ' disabled' : ''}>${ui('← Previous', '← Назад')}</button>
        ${checking ? `<button class="text-button" type="button" data-action="guide-restart">${ui('Restart example', 'Начать разбор заново')}</button>` : button(step === count - 1 ? ui('Try it →', 'Проверить себя →') : `${escape(guide.steps[step + 1].title)} →`, 'guide-next', 'primary')}
        ${guide.steps[step]?.motion ? `<button type="button" class="text-button guided-replay" data-action="guide-replay">${ui('Replay change', 'Повторить преобразование')}</button>` : ''}
        ${checking && choice?.correct ? `<button class="button primary" type="button" data-action="start-topic-practice" data-unit="${id}" data-topic="${escape(guide.topic)}">${ui('Practice this topic →', 'Тренировать тему →')}</button>` : ''}
      </div>`;
  }

  function updateGuidedLesson(action, answerIndex, keepStepFocus = false) {
    const panel = main.querySelector('#guided-lesson');
    if (!panel) return;
    const { unit } = panel.dataset;
    const profileId = panel.dataset.profile || activeProfileId;
    const state = readGuidedProgress(unit, profileId, action === 'example' ? answerIndex : panel.dataset.example);
    const { guide, example } = state;
    const previous = Number(panel.dataset.step);
    const previousExample = panel.dataset.example || 'main';
    const count = guide.steps.length;
    let { step, reached, choice: selected } = state;
    if (action === 'answer') {
      if (step !== count || !guide.check.choices[answerIndex] || guide.check.choices[selected]?.correct) return;
      selected = answerIndex;
    } else if (action === 'restart') {
      step = 0;
      reached = 0;
      selected = undefined;
    } else if (action === 'step') {
      if (!Number.isSafeInteger(answerIndex) || answerIndex < 0 || answerIndex > count ||
        (answerIndex === count && reached < count - 1) || answerIndex === step) return;
      step = answerIndex;
    } else if (action === 'next' || action === 'prev') {
      step += action === 'next' ? 1 : -1;
      if (step < 0 || step > count) return;
    } else if (action === 'example' && example === previousExample) return;
    panel.dataset.step = step;
    panel.dataset.example = example;
    reached = Math.max(step, reached);
    if (action !== 'replay') saveGuidedProgress(state, step, reached, selected);
    const direction = example !== previousExample || step > previous || action === 'replay' ? 'next' : step < previous ? 'prev' : '';
    const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const before = motion ? panel.querySelector('.guided-frame')?.getBoundingClientRect().height : 0;
    const oldTrack = motion && panel.querySelector('.guided-progress-track');
    const oldFill = oldTrack && oldTrack.firstElementChild.getBoundingClientRect().width / oldTrack.getBoundingClientRect().width;
    const hintOpen = panel.querySelector('.guided-hint')?.open;
    panel.innerHTML = guidedLessonMarkup(unit, { step, reached, choice: selected, example }, direction);
    if (hintOpen && action === 'answer') {
      const hint = panel.querySelector('.guided-hint');
      if (hint) hint.open = true;
    }
    const frame = panel.querySelector('.guided-frame');
    if (before && frame?.animate) {
      const after = frame.getBoundingClientRect().height;
      if (Math.abs(before - after) > 2) frame.animate([{ height: `${before}px` }, { height: `${after}px` }],
        { duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
    const fill = panel.querySelector('.guided-progress-track > span');
    if (Number.isFinite(oldFill) && fill?.animate && step !== previous) {
      fill.animate([{ transform: `scaleX(${oldFill})` }, { transform: `scaleX(${(step + 1) / (count + 1)})` }],
        { duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
    drawGuidedGraph(panel, guide, step, motion && direction === 'next' && step <= previous + 1);
    if (action === 'answer') {
      const choice = guide.check.choices[selected];
      panel.querySelector('[data-action="guide-answer"][aria-pressed="true"]')?.focus({ preventScroll: true });
      announce(`${choice.correct ? ui('Correct.', 'Верно.') : ui('Try again.', 'Попробуйте ещё раз.')} ${choice.note}`);
      if (choice.correct) showLessonCelebration(ui('Lesson complete!', 'Урок пройден!'), guide.title);
    } else {
      const checking = step === count;
      const active = guide.steps[step];
      const focus = action === 'example' ? '[data-action="guide-example"][aria-pressed="true"]' : action === 'replay' ? '[data-action="guide-replay"]'
        : action === 'step' || keepStepFocus ? '.guided-step[aria-current="step"]'
        : step < count && action !== 'restart' ? `[data-action="guide-${step === 0 ? 'next' : action}"]` : '.guided-step-title';
      panel.querySelector(focus)?.focus({ preventScroll: true });
      announce(checking ? `${quickCheckLabel()}. ${guide.check.prompt} ${guide.check.equation}` : `${stepLabel(step + 1, count)}. ${active.title}. ${active.equation}. ${active.note}`);
    }
    const updated = panel.querySelector(action === 'answer' ? '.guided-feedback' : '.guided-equation.current');
    if (updated && !lessonCelebration.open) {
      const { top, bottom } = updated.getBoundingClientRect();
      if (top < 0 || bottom > window.innerHeight) updated.scrollIntoView({ block: 'nearest', behavior: motion ? 'smooth' : 'auto' });
    }
  }

  function drawGuidedGraph(panel, guide, step, animate = false) {
    const active = guide?.steps[step];
    if (!guide?.graph || !active) return;
    const canvas = panel?.querySelector('.guided-graph canvas');
    drawQuestionGraph(canvas, guide.graph);
    const segments = active.graphSegments || 0;
    if (!canvas || !segments) return;
    const overlay = panel.querySelector('.guided-segments');
    overlay.width = canvas.width;
    overlay.height = canvas.height;
    const context = overlay.getContext('2d');
    if (!context) return;
    context.scale(overlay.width / graphWidth, overlay.height / graphHeight);
    const [[x1, y1], [x2, y2]] = guide.graph.points;
    const left = graphWidth / 2 + x1 * graphStep;
    const right = graphWidth / 2 + x2 * graphStep;
    const base = graphHeight / 2 - y1 * graphStep;
    const top = graphHeight / 2 - y2 * graphStep;
    const from = guide.steps[step - 1]?.graphSegments || 0;
    function segment(x, y, endX, endY, color) {
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(endX, endY);
      context.strokeStyle = color;
      context.lineWidth = 3;
      context.lineCap = 'round';
      context.stroke();
    }
    function paint(completion) {
      context.clearRect(0, 0, graphWidth, graphHeight);
      const run = segments === 2 ? 1 : completion;
      segment(left, base, left + (right - left) * run, base, '#94f3db');
      if (segments === 2) segment(right, base, right, base + (top - base) * completion, '#ffdc9b');
    }
    if (!animate || segments <= from) {
      paint(1);
      return;
    }
    const started = performance.now();
    function draw(now) {
      if (!overlay.isConnected) return;
      const fraction = Math.max(0, Math.min(1, (now - started) / 360));
      paint(1 - (1 - fraction) ** 3);
      if (fraction < 1) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  function showLesson(unit, example) {
    stopRun();
    const final = unit === capstone;
    const label = final ? ui('FINAL CHECKPOINT', 'ИТОГОВАЯ ПРОВЕРКА') : ui(`CHAPTER ${course.indexOf(unit) + 1}`, `ГЛАВА ${course.indexOf(unit) + 1}`);
    const text = chapterText(unit);
    const records = readScores();
    const profile = activeProfile(readProfiles(records));
    const saved = unfinishedCheckpoint(records, profile.id, unit);
    const best = lessonBests(records, profile.id).get(unit.id);
    const total = unit.questionCount || 5;
    const passMark = unit.passMark || 4;
    const worked = final ? null : readGuidedProgress(unit.id, profile.id, example);
    const startLabel = saved ? ui('Resume checkpoint', 'Продолжить проверочную') : best !== undefined ? ui('Replay checkpoint', 'Повторить проверочную') : ui(`Start ${total}-question checkpoint`, `Начать проверочную · ${total} задач`);
    render(`<div class="narrow screen"><button type="button" class="back-link" data-action="learn">${ui('← All chapters', '← Все главы')}</button>
      <section class="panel setup-panel">
        <div class="setup-heading aqua"><span class="card-icon">${icon(final ? 'trophy' : 'target')}</span><span class="setup-meta">${label}</span><h1 data-view-title tabindex="-1">${text.title}</h1><p>${text.summary}</p></div>
        ${final ? `<p class="lesson-source final-pass">${ui(`Get ${unit.passMark} of ${unit.questionCount} correct to complete the path.`, `Решите ${unit.passMark} задач из ${unit.questionCount}, чтобы пройти курс.`)}</p>` : `<section id="guided-lesson" class="guided-lesson" data-unit="${unit.id}" data-profile="${escape(profile.id)}" data-step="${worked.step}" data-example="${worked.example}" aria-label="${ui('Worked example', 'Пример с разбором')}">${guidedLessonMarkup(unit.id, worked)}</section>
          <details class="chapter-rules"><summary>${ui('Key rules', 'Основные правила')}</summary><ul>${text.rules.map(rule => `<li>${rule}</li>`).join('')}</ul></details>
          <p class="lesson-source">${ui('Grade 7 Algebra', 'Алгебра, 7 класс')} · ${[...new Set([workedExamples[unit.id].section, alternateExamples[unit.id].section])].join(ui(' and ', ' и '))} · ${ui('Chapter pp.', 'Стр.')} ${unit.pages}</p>`}
        ${best === undefined ? '' : `<p class="lesson-best">${ui('Personal best', 'Лучший результат')} <strong>${best}/${total}</strong> · ${best >= passMark ? ui('Cleared ✓', 'Пройдено ✓') : ui(`${passMark} correct to clear`, `Для зачёта: ${passMark} верных ответов`)}</p>`}
        <div class="lesson-actions"><button class="button primary" type="button" data-action="start-lesson" data-unit="${unit.id}">${icon('bolt')} ${startLabel} ${arrow}</button>
          ${final ? '' : `<button class="button secondary" type="button" data-action="start-warmup" data-unit="${unit.id}">${ui('Warm up · 3 problems', 'Разминка · 3 задачи')}</button>`}</div>
        ${final ? '' : `<details class="chapter-topics"><summary>${ui('Practice a topic', 'Тренировка по темам')}</summary><ul>${unit.topics.map(topic => `<li><button class="text-button" type="button" data-action="start-topic-practice" data-unit="${unit.id}" data-topic="${escape(topic)}">${escape(topicText(topic))} →</button></li>`).join('')}</ul></details>`}
      </section>
    </div>`, { page: 'learn', view: unit.id, depth: 1 });
    if (worked) drawGuidedGraph(main.querySelector('#guided-lesson'), worked.guide, worked.step);
  }

  function dailyWeekMarkup(records, profileId) {
    const now = today();
    const { current, longest } = dailyStreak(records, profileId, now);
    const end = Date.parse(`${now}T00:00:00Z`);
    const dates = new Map(Array.from({ length: 7 }, (_, index) => {
      const date = new Date(end - (6 - index) * dayMs);
      return [date.toISOString().slice(0, 10), date];
    }));
    const bests = new Map();
    for (const record of records) {
      if (record.mode !== 'daily' || !dates.has(record.scope) || playerId(record) !== profileId) continue;
      const best = bests.get(record.scope);
      if (!best || compare('daily', record, best) < 0) bests.set(record.scope, record);
    }
    return `<section class="daily-week" aria-labelledby="daily-week-title"><h2 id="daily-week-title">${ui('Last 7 days', 'Последние 7 дней')}</h2><div class="daily-days">${[...dates].map(([scope, date]) => {
      const best = bests.get(scope);
      const summary = best ? ui(`Best ${best.correct} of 10 correct`, `Рекорд: ${best.correct} из 10`) : ui('Unplayed', 'Нет результата');
      return `<button type="button" class="daily-day${best ? ' played' : ''}" data-action="pick-daily" data-day="${scope}" aria-label="${formatDate(scope)} UTC. ${summary}" aria-pressed="${scope === dailyDate}"${scope === now ? ' aria-current="date"' : ''}><small>${ui(weekday, russianWeekday).format(date)}</small><strong>${date.getUTCDate()}</strong><span>${best ? `${best.correct}/10` : '—'}</span></button>`;
    }).join('')}</div><div class="daily-streak${current ? ' active-streak' : ''}"><span>${icon('bolt')} ${ui('Daily streak', 'Серия дней')} <strong>${formatScore(current)}${ui(current === 1 ? ' day' : ' days', '')}</strong></span><span>${ui('Best', 'Рекорд')} <strong>${formatScore(longest)}</strong></span></div>
      <p class="daily-streak-tip">${ui('Get at least one correct on consecutive challenge dates. Archived dates count.', 'Для серии решайте хотя бы одну задачу на каждую дату подряд. Прошедшие даты тоже учитываются.')}</p></section>`;
  }

  function refreshDailyCalendar(calendar, records, profileId) {
    const markup = dailyWeekMarkup(records, profileId);
    if (calendar.outerHTML === markup) return;
    const focusedDay = calendar.contains(document.activeElement) ? document.activeElement.dataset.day : null;
    calendar.outerHTML = markup;
    if (focusedDay) {
      const focused = main.querySelector(`.daily-day[data-day="${focusedDay}"]`) || main.querySelector('#daily-date');
      focused?.focus({ preventScroll: true });
    }
  }

  function refreshDailyDate() {
    const now = today();
    if (now !== observedDailyDate) {
      observedDailyDate = now;
      const card = main.querySelector('[data-action="today-daily"] .card-meta');
      const calendar = main.querySelector('.daily-week');
      if (card || calendar) {
        const records = readScores();
        const profile = activeProfile(readProfiles(records));
        if (card) card.textContent = dailyCardLabel(records, profile.id, now);
        if (calendar) refreshDailyCalendar(calendar, records, profile.id);
      }
      const dateField = main.querySelector('#daily-date, #ranking-date');
      if (dateField) dateField.max = now;
      if (calendar) refreshDailyCoinDrop(activeProfile().id);
    }
    clearTimeout(dailyRefreshTimer);
    const midnight = Date.parse(`${now}T00:00:00Z`) + dayMs;
    dailyRefreshTimer = setTimeout(refreshDailyDate, Math.max(100, midnight - Date.now()));
  }

  function selectDailyInSetup(day) {
    if (!validDate(day)) return;
    dailyDate = day;
    document.querySelector('#daily-date').value = day;
    document.querySelector('.setup-meta').textContent = `${formatDate(day)} · UTC`;
    const records = readScores();
    const profiles = readProfiles(records);
    const profile = activeProfile(profiles);
    main.querySelector('#daily-target').innerHTML = paceMarkup(dailyPaceTarget(day, profile.id, records, profiles), null);
    main.querySelector('#daily-invite-target').innerHTML = dailyInviteMarkup(day);
    refreshDailyStart(day, profile.id, records);
    for (const tile of main.querySelectorAll('.daily-day')) {
      tile.setAttribute('aria-pressed', String(tile.dataset.day === day));
    }
  }

  const dailyAttemptKey = (date, id) => `${dailyAttemptPrefix}${id}:${date}`;
  const dailyAttemptOwner = profileId => accountProfileId(online?.account) || profileId;

  function usedDailyAttempt(date, id, records) {
    const key = dailyAttemptKey(date, id);
    try { if (localStorage.getItem(key)) return true; } catch { /* The current session keeps its attempts. */ }
    return sessionDailyAttempts.has(key) || records.some(record => record.mode === 'daily' && record.scope === date && playerId(record) === id);
  }

  function markDailyAttempt(date, id) {
    const key = dailyAttemptKey(date, id);
    sessionDailyAttempts.add(key);
    try { localStorage.setItem(key, 'used'); } catch { /* The current session keeps its attempts. */ }
    queueAccountProgress(id);
  }

  function dailyStartMarkup(used, message = '') {
    const label = used ? ui('Attempt used', 'Попытка использована') : `${ui('Start 60-second challenge', 'Начать задание на 60 секунд')} ${arrow}`;
    const note = used ? ui('You’ve already played this challenge date.', 'Вы уже играли в задание за эту дату.') : ui('One attempt for this challenge date.', 'На каждую дату даётся одна попытка.');
    return `<button type="submit" class="button primary"${used ? ' disabled' : ''}>${icon('bolt')} ${label}</button>
      <p class="daily-start-note" role="status">${escape(message || note)}</p>`;
  }

  function dailyCoinDropMarkup(profileId) {
    if (dailyDate !== today()) return '';
    const earned = shopInventories.get(profileId)?.dailyRewards.includes(dailyDate);
    const message = earned ? ui('Today’s coin drop collected', 'Сегодняшние монеты получены')
      : online?.account ? ui('Solve at least one problem to earn today’s coins.', 'Решите хотя бы одну задачу, чтобы получить монеты.')
      : ui('Sign in before playing to earn today’s coins.', 'Войдите перед игрой, чтобы получить монеты.');
    return `<p class="daily-coin-drop"><img src="${coinAsset}" width="28" height="28" alt="">
      <span><strong>${ui(`Daily coin drop · +${dailyCoinReward} coins`, `Монеты дня · +${dailyCoinReward}`)}</strong><small>${message}</small></span></p>`;
  }

  function refreshDailyCoinDrop(profileId) {
    const reward = main.querySelector('#daily-coin-drop');
    if (reward) reward.innerHTML = dailyCoinDropMarkup(profileId);
  }

  function refreshDailyStart(date, id, records, message) {
    if (date !== dailyDate) return;
    const controls = main.querySelector('#daily-start');
    if (controls) controls.innerHTML = dailyStartMarkup(usedDailyAttempt(date, dailyAttemptOwner(id), records), message);
    refreshDailyCoinDrop(id);
  }

  function showSetup(mode) {
    stopRun();
    const back = `<button type="button" class="back-link" data-action="home">${ui('← Back to arcade', '← В главное меню')}</button>`;
    let content;
    if (mode === 'daily') {
      const records = readScores();
      const profiles = readProfiles(records);
      const profile = activeProfile(profiles);
      const target = dailyPaceTarget(dailyDate, profile.id, records, profiles);
      content = `${panelHeading(mode, 'calendar', 'lime', ui('Solve as many of ten problems as you can in 60 seconds. Most correct wins, and time breaks a tie.', 'Решите как можно больше задач из десяти за 60 секунд. Побеждает тот, у кого больше верных ответов. При равном счёте решает время.'), `<span class="setup-meta">${formatDate(dailyDate)} · UTC</span>`)}
        <div id="daily-coin-drop">${dailyCoinDropMarkup(profile.id)}</div>
        ${dailyWeekMarkup(records, profile.id)}
        <div id="daily-target" aria-live="polite">${paceMarkup(target, null)}</div>
        <div id="daily-invite-target">${dailyInviteMarkup(dailyDate)}</div>
        <form data-form="daily" class="setup-form">
          <label for="daily-date">${ui('Challenge date (UTC)', 'Дата задания (UTC)')}</label><input id="daily-date" name="day" type="date" min="0001-01-01" max="${today()}" value="${dailyDate}" required>
          <div id="daily-start">${dailyStartMarkup(usedDailyAttempt(dailyDate, dailyAttemptOwner(profile.id), records))}</div>
        </form>
        <div class="panel-links"><button class="text-button" type="button" data-action="daily-scores">${ui('Daily rankings →', 'Рейтинг дня →')}</button><button class="text-button" type="button" data-action="share-day">${ui('Share this challenge ↗', 'Поделиться заданием ↗')}</button></div>
        <details class="daily-invite"><summary>${ui('Open a Daily invite', 'Открыть приглашение')}</summary><form data-form="daily-invite" class="setup-form">
          <label for="daily-invite">${ui('Invite message or date', 'Текст приглашения или дата')}</label><textarea id="daily-invite" name="invite" rows="2" maxlength="1200" placeholder="YYYY-MM-DD" required></textarea>
          <button type="submit" class="button secondary">${ui('Use this date →', 'Выбрать эту дату →')}</button>
        </form></details>`;
    } else if (mode === 'practice') {
      const records = readScores();
      const profile = activeProfile(readProfiles(records));
      const topics = focusTopics(profile, records).map(id => skillText(skills.find(skill => skill.id === id)).name);
      content = `${panelHeading(mode, 'target', 'aqua', ui('Choose what to work on. Get a hint or reveal the steps anytime.', 'Выберите тему. В любой момент можно открыть подсказку или разобрать решение.'))}
        <section class="path-preview focus-preview" aria-labelledby="focus-preview-title"><span class="card-icon">${icon('bolt')}</span><div>
          <h2 id="focus-preview-title">${ui('Focus set', 'Подборка для тренировки')}</h2><p>${ui('6 questions', '6 задач')} · ${topics.join(' · ')}</p>
        </div>${button(ui('Start focus set →', 'Начать подборку →'), 'start-focus', 'primary')}</section>
        <section class="practice-selection" aria-labelledby="practice-difficulty"><h2 id="practice-difficulty">${ui('Difficulty', 'Сложность')}</h2><div class="practice-levels">${practiceLevels.map((level, tier) => `<button type="button" class="skill-button" data-action="start-tier-practice" data-tier="${tier}" data-level="${level}"><strong>${levelText(level)}</strong><span>${ui(`${trophyReward(level, mode)} base trophies`, `Базовая награда: ${trophyReward(level, mode)} троф.`)}</span></button>`).join('')}</div>
        <p class="practice-streak-rule">${ui(`Every ${practiceStreak.threshold} correct in a row adds a +${practiceStreak.bonusStep}% trophy bonus, up to +${practiceStreak.maxBonus}%.`, `Каждые ${practiceStreak.threshold} верных ответа подряд добавляют +${practiceStreak.bonusStep}% к награде, максимум +${practiceStreak.maxBonus}%.`)}</p></section>
        <section class="practice-selection" aria-labelledby="practice-skills"><h2 id="practice-skills">${ui('Skills', 'Навыки')}</h2><div class="skill-grid">${skills.map(skill => `<button type="button" class="skill-button" data-action="start-practice" data-skill="${skill.id}"><strong>${skillText(skill).name}</strong><span>${skillText(skill).description}</span>${arrow}</button>`).join('')}</div></section>`;
    }
    render(`<div class="narrow screen">${back}<section class="panel setup-panel">${content}</section></div>`, { view: `${mode}-setup`, depth: 1 });
  }

  function multiplier(streak) { return Math.min(5, 1 + Math.floor(Math.max(0, streak - 1) / 3)); }

  function getQuestion() {
    if (run.deck) return run.deck[run.history.length];
    const practice = run.mode === 'practice';
    const tier = practice ? run.practiceTier : Math.min(2, Math.floor(run.history.length / 4));
    const sprint = run.mode === 'sprint';
    const windowSize = sprint ? sprintTopicWindow(run.onlineRun?.seed) : 5;
    const recentTopics = sprint || practice ? run.history.slice(-windowSize).map(entry => entry.question.name) : [];
    if (practice) recentTopics.push(...run.history.filter(entry => entry.question.wordProblem).slice(-10).map(entry => entry.question.name));
    const typed = sprint && run.sprintTyping;
    if (sprint && run.onlineRun) return rankedSprintQuestion(run.onlineRun.seed, run.seen, run.history.length, recentTopics, { typed });
    return nextQuestion(Math.random, run.seen, { tier, skill: run.skill, topic: run.topic, sprint, practice, sprintVersion: 7, typed, recentTopics });
  }

  function keepTimedRun() {
    if (!run?.scoreKey) return;
    const { started, seen, feedback, ...state } = run;
    const snapshot = {
      state: { ...state, seen: [...seen] },
      route: location.pathname + location.search,
      savedAt: Date.now(),
      elapsed: performance.now() - started,
      draft: document.querySelector('#answer')?.value || '',
    };
    try { sessionStorage.setItem(timedRunKey, JSON.stringify(snapshot)); }
    catch { /* The current run stays playable without reload recovery. */ }
  }

  function resumeTimedRun() {
    let snapshot;
    try { snapshot = JSON.parse(sessionStorage.getItem(timedRunKey)); }
    catch { return false; }
    if (!snapshot || snapshot.route !== location.pathname + location.search) return false;
    const { state, savedAt, elapsed, draft } = snapshot;
    const pending = state?.finishing;
    const validPending = !pending || (Number.isFinite(pending.elapsed) && pending.elapsed >= 0 && ['wrong', 'finish'].includes(pending.soundEffect));
    const usableQuestion = question => typeof question?.expression === 'string'
      && typeof question.instruction === 'string' && Object.hasOwn(trophyRates, question.level)
      && (!question.choices || Array.isArray(question.choices));
    const valid = state && visibleRankedModes.includes(state.mode)
      && typeof state.scoreKey === 'string' && state.scoreKey.startsWith(scorePrefix)
      && typeof state.profileId === 'string' && typeof state.scope === 'string' && usableQuestion(state.question)
      && Array.isArray(state.seen) && Array.isArray(state.history) && state.history.every(entry =>
        ['correct', 'wrong', 'skipped'].includes(entry?.type) && usableQuestion(entry.question))
      && (state.mode === 'sprint' || (Array.isArray(state.deck) && state.deck.every(usableQuestion)
        && (state.deck.length > state.history.length || (pending && state.deck.length === state.history.length))))
      && validPending
      && Number.isFinite(savedAt) && Number.isFinite(elapsed) && elapsed >= 0;
    if (!valid) return false;
    if (state.mode === 'daily') dailyDate = state.scope;
    const { sprintRival: legacyRival, ...saved } = state;
    const sprintRivals = Array.isArray(saved.sprintRivals) ? saved.sprintRivals : legacyRival ? [legacyRival] : [];
    run = { ...saved, sprintRivals, seen: new Set(state.seen), feedback: null,
      started: performance.now() - elapsed - Math.max(0, Date.now() - savedAt) };
    if (run.mode === 'daily') {
      const owner = run.onlineRun?.accountId ? `account:${run.onlineRun.accountId}` : run.profileId;
      markDailyAttempt(run.scope, owner);
      if (run.inviteTarget?.scope === run.scope) sharedDailyTarget = run.inviteTarget;
    }
    if (hasSavedScore(run.scoreKey)) {
      showScores(state.mode);
      announce(ui('This run has already been recorded.', 'Этот раунд уже записан.'));
      return true;
    }
    if (pending) {
      run.finishing = null;
      finish(pending.elapsed, pending.soundEffect);
      return true;
    }
    if (usesCountdown(run.mode) && performance.now() - run.started >= duration) {
      finish(duration);
      return true;
    }
    showGame();
    if (run && !run.finishing) {
      const input = document.querySelector('#answer');
      if (input && typeof draft === 'string') input.value = draft;
      keepTimedRun();
      timer = setInterval(updateClock, 80);
      announce(ui('Run resumed. The clock kept running.', 'Раунд продолжен. Таймер не останавливался.'));
    }
    return true;
  }

  async function startRanked(mode, options = {}) {
    if (mode === 'daily') return startDaily(options);
    if (!online) return start(mode, options);
    if (startingRanked) return;
    const screen = visibleScreen;
    startingRanked = true;
    try {
      await online.ready;
      await readingAccountProgress;
      const account = online.account;
      if (account) {
        announce(ui('Starting a globally ranked run.', 'Запускаем раунд мирового рейтинга.'));
        try {
          const onlineRun = await online.start(mode);
          options.onlineRun = { ...onlineRun, accountId: account.id };
        } catch (error) {
          const reason = requestMessage(error, 'Couldn’t start a ranked run.', 'Не удалось начать рейтинговый раунд.');
          options.onlineNotice = `${reason} ${ui('This run will count on this browser.', 'Результат сохранится в этом браузере.')}`;
        }
      }
      if (screen !== visibleScreen) return;
      start(mode, options);
      if (options.onlineNotice) announce(options.onlineNotice);
    } finally { startingRanked = false; }
  }

  function dailyRequestId(date, accountId) {
    const key = `${dailyRequestPrefix}${accountId}:${date}`;
    let requestId = pendingDailyRequests.get(key);
    try { requestId ||= sessionStorage.getItem(key); } catch { /* Retry within this page. */ }
    if (!requestId) {
      requestId = newId();
      pendingDailyRequests.set(key, requestId);
      try { sessionStorage.setItem(key, requestId); } catch { /* Retry within this page. */ }
    }
    return requestId;
  }

  function startDaily(options) {
    const date = dailyDate;
    let profile = options.profile || activeProfile();
    const screen = visibleScreen;
    const currentScreen = () => visibleScreen === screen && dailyDate === date;
    function available(owner) {
      if (!currentScreen()) return false;
      const records = readScores();
      if (!usedDailyAttempt(date, owner, records)) return true;
      refreshDailyStart(date, profile.id, records);
      announce(ui('You have already used your attempt for this challenge date.', 'Вы уже использовали попытку за эту дату.'));
      return false;
    }
    function enter(owner, ticket) {
      const reveal = () => {
        if (!available(owner)) return;
        markDailyAttempt(date, owner);
        const remaining = ticket ? Math.max(0, ticket.remaining - (performance.now() - ticket.receivedAt)) : duration;
        start('daily', { ...options, profile, onlineRun: ticket, elapsed: duration - remaining });
      };
      return navigator.locks?.request ? withStorageLock(dailyAttemptKey(date, owner), reveal) : reveal();
    }
    if (startingRanked) return;
    if (!online) return enter(profile.id);
    startingRanked = true;
    return online.ready.then(async () => {
      await readingAccountProgress;
      const account = online.account;
      if (account) profile = activeProfile();
      const owner = dailyAttemptOwner(profile.id);
      if (!available(owner)) return;
      if (!account) return enter(owner);
      announce(ui('Starting your Daily attempt.', 'Запускаем задание дня.'));
      try {
        const ticket = await online.start('daily', date, dailyRequestId(date, account.id));
        if (currentScreen() && online.account?.id === account.id) {
          return enter(owner, { ...ticket, accountId: account.id, receivedAt: performance.now() });
        }
      } catch (error) {
        if (error.status === 409) markDailyAttempt(date, owner);
        if (currentScreen()) {
          const message = error.status === 409
            ? ui(error.message, 'Вы уже использовали попытку за эту дату.')
            : ui(error.message, 'Не удалось запустить задание. Попробуйте ещё раз.');
          refreshDailyStart(date, profile.id, readScores(), message);
          announce(message);
        }
      }
    }).finally(() => { startingRanked = false; });
  }

  function start(mode, options = {}) {
    stopRun();
    const scope = mode === 'daily' ? dailyDate : '';
    const records = readScores();
    const profiles = readProfiles(records);
    const profile = options.profile || activeProfile(profiles);
    const { lesson, warmup, review, focusSet, skill, practiceTier, topic, chapter } = options;
    const badgeBaseline = battle && mode === 'practice' ? battle.earnedBadges(records, profile.id, today()) : [];
    const checkpoint = lesson ? unfinishedCheckpoint(records, profile.id, lesson) : null;
    const saved = checkpoint?.practiceKey.startsWith(scorePrefix) ? checkpoint : null;
    const sprintStandings = mode === 'sprint' ? standingsFor('sprint', '', records) : [];
    const sprintBest = sprintStandings.find(player => player.id === profile.id)?.record.score || 0;
    const sprintRivals = sprintStandings.filter(player => player.id !== profile.id && player.record.score > sprintBest).reverse()
      .map(({ id, record }) => ({ score: record.score, name: playerName(profiles.find(player => player.id === id)?.name || record.name, id) }));
    let deck = review || null;
    if (scope) deck = challenge(`${mode}:${scope}`);
    else if (lesson) deck = saved?.checkpoint.deck || lessonDeck(lesson);
    else if (warmup) deck = lessonDeck({ topics: warmup.warmupTopics || warmup.topics.slice(0, 3), questionCount: 3 });
    else if (focusSet) deck = focusDeck(focusTopics(profile, records));
    run = {
      mode, scope, name: profile.name, profileId: profile.id, badgeBaseline, onlineRun: options.onlineRun, onlineNotice: options.onlineNotice, skill, practiceTier, lesson, warmup, topic, chapter, review: Boolean(review), focusSet: Boolean(focusSet), deck,
      seen: new Set(), history: [],
      score: 0, sprintBest, sprintRivals, rival: mode === 'daily' ? dailyPaceTarget(scope, profile.id, records, profiles) : null,
      inviteTarget: mode === 'daily' && sharedDailyTarget?.scope === scope ? sharedDailyTarget : null,
      correct: 0, trophies: 0, skillStats: {}, streak: 0, longest: 0, feedback: null, revealed: false, hint: false,
      practiceKey: mode === 'practice' ? `${scorePrefix}${newId()}` : null, prestigeUnlocked: 0,
      scoreKey: mode === 'practice' ? null : `${scorePrefix}${newId()}`,
      keypad: keypadPreference ?? matchMedia('(pointer: coarse)').matches,
    };
    if (saved) {
      const { history, streak } = saved.checkpoint;
      Object.assign(run, { history: [...history], streak, practiceKey: saved.practiceKey,
        correct: saved.correct, trophies: saved.trophies, longest: saved.longest, skillStats: { ...saved.skillStats } });
    }
    run.question = getQuestion();
    run.started = performance.now() - (options.elapsed || 0);
    window.scrollTo(0, 0);
    if (usesCountdown(mode) && options.elapsed >= duration) {
      finish(duration);
      return;
    }
    showGame();
    if (run?.scoreKey) {
      keepTimedRun();
      timer = setInterval(updateClock, 80);
    }
    playSound('start');
  }

  function updateClock() {
    if (run?.spamUntil && answerTime() >= run.spamUntil) updateSpamWarning(false);
    if (!run || run.mode === 'practice' || run.finishing) return;
    const elapsed = performance.now() - run.started;
    const clock = document.querySelector('#game-clock');
    if (elapsed >= duration) {
      finish(duration);
      return;
    }
    const remaining = Math.ceil((duration - elapsed) / 1000);
    const urgent = remaining <= 10;
    const countdown = remaining <= 3;
    const warning = countdown ? 3 : urgent ? 10 : 0;
    if (warning && run.timerWarning !== warning) {
      run.timerWarning = warning;
      announce(ui(`${remaining} ${remaining === 1 ? 'second' : 'seconds'} left.`, `Осталось времени: ${remaining} сек.`));
    }
    if (countdown && run.lastCountdownCue !== remaining) {
      run.lastCountdownCue = remaining;
      playSound(`countdown-${remaining}`);
    }
    if (clock) {
      clock.textContent = clockText(remaining);
      const timeCard = clock.closest('.hud-stat');
      timeCard.classList.toggle('urgent', urgent);
      timeCard.classList.toggle('countdown', countdown);
      const track = document.querySelector('#time-bar');
      track?.classList.toggle('urgent-track', urgent);
      track?.style.setProperty('--remaining', (duration - elapsed) / duration);
    }
  }

  function clockText(value) {
    return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
  }

  function hud(label, value, pictogram, id = '') {
    return `<div class="hud-stat">${icon(pictogram)}<span><span class="hud-label">${label}</span><strong${id ? ` id="${id}"` : ''}>${value}</strong></span></div>`;
  }

  function sparks(count) {
    const particles = Array.from({ length: count }, (_, index) => {
      const angle = 2 * Math.PI * index / count;
      const radius = 30 + index % 4 * 13;
      return `<i style="--dx:${Math.round(Math.cos(angle) * radius)}px;--dy:${Math.round(Math.sin(angle) * radius)}px;--spin:${index * 47}deg"></i>`;
    });
    return `<span class="sparks" aria-hidden="true">${particles.join('')}</span>`;
  }

  function finishConfetti(theme, count) {
    const confetti = Array.from({ length: count }, (_, index) => {
      const direction = index % 2 ? 1 : -1;
      const spread = 32 + index * 29 % 80;
      return `<i style="--dx:${direction * spread};--lift:${42 + index * 19 % 84}px;--fall:${48 + index * 11 % 82}px;--spin:${direction * (155 + index * 43 % 460)}deg;--delay:${index % 12 * 20}ms;--hang:${990 + index * 83 % 540}ms"></i>`;
    }).join('');
    return `<div class="finish-confetti" data-confetti="${theme}" aria-hidden="true">${confetti}</div>`;
  }

  function showLessonCelebration(title, detail, finale = false) {
    lessonCelebration.innerHTML = `${finishConfetti(finale ? 'final' : 'lesson', finale ? 64 : 48)}
      <div class="lesson-celebration-art" aria-hidden="true"><span class="lesson-celebration-medal">${icon('trophy')}</span>${sparks(12)}</div>
      <h2 id="lesson-celebration-title">${escape(title)}</h2><p>${escape(detail)}</p>
      <button class="button primary" type="button" data-action="close-lesson-celebration" autofocus>${ui('Continue', 'Продолжить')} ${arrow}</button>`;
    lessonCelebration.showModal();
    playSound(finale ? 'graduate' : 'lesson-complete');
  }

  function prestigeUnlock(level) {
    return `<div class="prestige-unlock">${prestigeBadge(level)}${sparks(12)}<strong>${ui(`Prestige ${formatScore(level)} unlocked!`, `Открыт престиж ${formatScore(level)}!`)}</strong></div>`;
  }

  function prestigeStageMarkup(level, particles) {
    return `<span class="prestige-stage" aria-hidden="true">
      <span class="prestige-orbit"></span><span class="prestige-shockwave"></span><span class="prestige-flare"></span>
      <span class="prestige-emblem prestige-emblem-reveal" style="--digits:${String(level).length};--badge-hue:${prestigeHue(level)}deg;--previous-badge-hue:${prestigeHue(level - 1)}deg">
        <span class="prestige-out">${level - 1}</span><span class="prestige-in">${level}</span>
      </span>
      ${sparks(particles)}
    </span>`;
  }

  function showPrestigeReveal(level, withMusic = sound) {
    if (!Number.isSafeInteger(level) || level < 1) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const impact = reduced ? 0 : prestigeBuildSeconds;
    stopPrestigeMusic();
    prestigeDialog.dataset.level = level;
    prestigeDialog.classList.toggle('still', reduced);
    prestigeDialog.style.setProperty('--prestige-impact', `${impact}s`);
    prestigeDialog.innerHTML = `<div class="prestige-sky" aria-hidden="true"><div class="prestige-rays"></div></div>
      <p class="eyebrow prestige-kicker">${ui('Prestige unlocked', 'Открыт новый престиж')}</p>
      ${prestigeStageMarkup(level, 24)}
      <div class="prestige-reveal-copy"><h2 id="prestige-reveal-title">${ui('Prestige', 'Престиж')} <strong>${formatScore(level)}</strong></h2>
      <p>${formatScore(level * trophiesPerPrestige)} ${ui('trophy milestone', 'трофеев накоплено')}</p></div>
      <div class="prestige-reveal-actions">
        ${button(ui('Replay with music', 'Повторить с музыкой'), 'replay-prestige')}
        <button class="button primary" type="button" data-action="close-prestige" autofocus>${ui('Continue', 'Продолжить')} ${arrow}</button>
      </div>`;
    if (prestigeDialog.open) prestigeDialog.querySelector('[autofocus]').focus();
    else prestigeDialog.showModal();
    if (withMusic) playPrestigeMusic(prestigeBuildSeconds);
  }

  function streakStrip(streak, trophies, feedback, mode) {
    const filled = streak ? (streak - 1) % 3 + 1 : 0;
    const pips = [0, 1, 2].map(index => `<i class="${index < filled ? 'filled' : ''}"></i>`).join('');
    const bonus = mode === 'practice' ? practiceBonus(streak) : 0;
    const boost = bonus ? ` · +${bonus}% ${ui('trophies', 'трофеев')}` : feedback?.boost ? ui(` · ${feedback.boost}× next`, ` · далее ${feedback.boost}×`) : '';
    const comboLabel = feedback?.lostCombo ? ui('Streak broken', 'Серия прервана') : ui(`${streak} streak${boost}`, `Серия: ${streak}${boost}`);
    const state = feedback?.combo ? ' activated' : feedback?.lostCombo ? ' broken' : '';
    const trophyLabel = mode === 'practice' ? ui('Trophies earned in this practice session', 'Трофеи за эту тренировку') : ui('Trophies to collect at the end of the run', 'Трофеи за этот раунд');
    return `<div class="streak-strip">
      <span class="combo-meter${state}${boost ? ' boosted' : ''}">${icon('bolt')}<strong>${comboLabel}</strong><span class="combo-pips" aria-hidden="true">${pips}</span>${feedback?.combo ? sparks(8) : ''}</span>
      <span class="run-trophies${feedback?.type === 'correct' ? ' trophy-pop' : ''}" title="${trophyLabel}">${icon('trophy')} +${formatScore(trophies)} ${ui('trophies', 'троф.')}</span>
    </div>`;
  }

  function sprintTargetMarkup({ score, sprintBest, sprintRivals, feedback }) {
    const sprintRival = sprintRivals.find(rival => rival.score >= score) || sprintRivals.at(-1);
    const target = sprintRival?.score || sprintBest;
    if (!target) return '';
    const beaten = score > target;
    const matched = score === target;
    const passed = feedback?.passedSprintRival;
    const celebrate = sprintRival ? passed : feedback?.beatSprintBest;
    const player = sprintRival?.name;
    let label = `${ui('Personal best', 'Личный рекорд')} · ${formatScore(target)}`;
    if (player) label = beaten ? ui(`Passed ${player}!`, `Вы обошли игрока ${player}!`) : matched ? ui(`Matched ${player}`, `Ничья с игроком ${player}`) : ui(`Chase ${player} · ${formatScore(target)}`, `Цель: ${player} · ${formatScore(target)}`);
    else if (matched || beaten) label = beaten ? ui('Personal best beaten!', 'Личный рекорд побит!') : ui('Personal best matched', 'Личный рекорд повторён');
    const description = player ? ui(`Progress toward ${player}’s score`, `Прогресс до результата игрока ${player}`) : ui('Progress toward your personal best', 'Прогресс до личного рекорда');
    const milestone = passed && !beaten ? `<strong>${escape(ui(`Passed ${passed}!`, `Вы обошли игрока ${passed}!`))}</strong> · ` : '';
    return `<div class="sprint-target${beaten ? ' beaten' : matched ? ' matched' : ''}${celebrate ? ' best-burst' : ''}"><progress value="${Math.min(score, target)}" max="${target}" aria-label="${escape(description)}"></progress><span class="sprint-target-label">${milestone}${escape(label)}</span>${celebrate ? sparks(8) : ''}</div>`;
  }

  function answerControl(question, choices) {
    if (run.revealed) {
      const last = run.deck && run.history.length === run.deck.length;
      const activity = run.warmup ? 'warm-up' : run.focusSet ? 'focus' : run.review ? 'review' : 'checkpoint';
      const label = last ? ui(`See ${activity} results →`, 'Посмотреть результат →') : ui('Next problem →', 'Следующая задача →');
      return `<div class="worked ${run.feedback.type}"><strong>${run.feedback.text}</strong>${mistakeMarkup(run.history.at(-1))}<p>${escape(question.explanation)}</p></div>${button(label, 'next-practice', 'primary')}`;
    }
    if (choices) return `<div class="choices" role="group" aria-label="${ui('Answer choices', 'Варианты ответа')}">${choices.map((choice, index) => `<button type="button" class="choice" data-action="choose" data-index="${index}" aria-keyshortcuts="${index + 1}"><kbd aria-hidden="true">${index + 1}</kbd><span>${escape(choice)}</span></button>`).join('')}</div>`;
    return typedAnswerControl(question, run.keypad);
  }

  function typedAnswerControl(question, keypad, form = 'answer') {
    const keys = ['1', '2', '3', '−', '4', '5', '6', '/', '7', '8', '9', ',', '.', '0', '⌫'];
    const keyLabels = { '−': ui('Minus', 'Минус'), '/': ui('Fraction slash', 'Дробная черта'), ',': ui('Comma', 'Запятая'), '.': ui('Decimal point', 'Десятичная точка'), '⌫': ui('Backspace', 'Удалить последний символ') };
    const placeholder = Array.isArray(question.answer) ? ui('e.g. 2, −3', 'Например: 2, −3') : ui('Answer', 'Ответ');
    return `<div class="answer-entry"><form id="answer-form" class="answer-form" data-form="${form}" novalidate><label class="visually-hidden" for="answer">${ui('Your answer', 'Ваш ответ')}</label><input id="answer" name="answer" type="text" inputmode="${keypad ? 'none' : 'text'}" placeholder="${placeholder}" aria-describedby="question-instruction question-expression" aria-errormessage="answer-error" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="64" required><button type="submit" class="button primary">${ui('Submit', 'Ответить')} <span aria-hidden="true">↵</span></button><p class="answer-error" id="answer-error" hidden></p></form>
      <div class="keypad" id="keypad" role="group" aria-label="${ui('Answer keypad', 'Клавиатура для ответа')}"${keypad ? '' : ' hidden'}>${keys.map(key => `<button type="button" data-action="key" data-key="${key}"${keyLabels[key] ? ` aria-label="${keyLabels[key]}"` : ''}>${key}</button>`).join('')}<button class="keypad-submit" type="submit" form="answer-form">${ui('Submit', 'Ответить')}</button></div></div>`;
  }

  function drawQuestionGraph(canvas, { slope, intercept, points = [], lines = [{ slope, intercept }] }, solution) {
    if (!canvas) return;
    const density = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    canvas.width = Math.round(graphWidth * density);
    canvas.height = Math.round(graphHeight * density);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(canvas.width / graphWidth, canvas.height / graphHeight);
    const center = graphWidth / 2;
    const middle = graphHeight / 2;
    const step = graphStep;
    const edge = step * 5.5;
    const line = (x1, y1, x2, y2, color, width = 1) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (let tick = -5; tick <= 5; tick++) {
      const x = center + tick * step;
      const y = middle - tick * step;
      const color = tick === 0 ? '#aaa0c5' : '#4b3b64';
      line(x, middle - edge, x, middle + edge, color, tick === 0 ? 2 : 1);
      line(center - edge, y, center + edge, y, color, tick === 0 ? 2 : 1);
      if (!tick) continue;
      ctx.fillStyle = '#d1c5e0';
      ctx.fillText(tick, x, middle + edge + 15);
      ctx.fillText(tick, center - edge - 13, y + 4);
    }
    ctx.fillText('x', center + edge + 10, middle + 4);
    ctx.fillText('y', center + 10, middle - edge - 4);
    ctx.save();
    ctx.beginPath();
    ctx.rect(center - edge, middle - edge, 2 * edge, 2 * edge);
    ctx.clip();
    for (const [index, plotted] of lines.entries()) {
      const { slope: m, intercept: b } = plotted;
      ctx.setLineDash(index ? [7, 5] : []);
      line(center - edge, middle + m * edge - b * step,
        center + edge, middle - m * edge - b * step, index ? '#8df4bb' : '#a98bff', 3);
    }
    ctx.restore();
    ctx.font = 'bold 14px system-ui, sans-serif';
    for (const [index, [x, y]] of points.entries()) {
      const pointX = center + x * step;
      const pointY = middle - y * step;
      ctx.beginPath();
      ctx.arc(pointX, pointY, 5, 0, 2 * Math.PI);
      ctx.fillStyle = '#c9fb96';
      ctx.fill();
      ctx.fillText(index ? 'B' : 'A', pointX + 10, pointY - 9);
    }
    if (solution) {
      ctx.beginPath();
      ctx.arc(center + solution[0] * step, middle - solution[1] * step, 7, 0, 2 * Math.PI);
      ctx.fillStyle = '#171223';
      ctx.fill();
      ctx.strokeStyle = '#c9fb96';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  function graphMarkup(question, { revealed, reviewing = false }) {
    const interactive = !revealed && !reviewing && run?.mode !== 'sprint' && question.graph.lines && Array.isArray(question.answer);
    const descriptionId = reviewing ? '' : ' id="question-expression"';
    return `<figure class="question-graph"><div class="graph-frame"><canvas width="${graphWidth}" height="${graphHeight}" aria-hidden="true"${interactive ? ' class="graph-picker" data-action="pick-point"' : ''}></canvas>
      ${interactive ? '<span class="graph-selection" aria-hidden="true" hidden><span class="graph-marker"></span></span>' : ''}</div><figcaption${descriptionId}>${escape(question.expression)}</figcaption>
      ${interactive ? `<small class="graph-tip">${ui('Tap or click a point to enter its coordinates.', 'Нажмите на точку, чтобы ввести её координаты.')}</small>` : ''}</figure>`;
  }

  function functionTableMarkup(rows, description, reviewing = false) {
    const descriptionId = reviewing ? '' : ' id="question-expression"';
    return `<table class="function-table"><caption class="visually-hidden"${descriptionId}>${ui('Inputs and outputs.', 'Аргументы и значения.')} ${escape(description)}</caption>
      <thead><tr><th scope="col">${ui('Input x', 'Аргумент x')}</th><th scope="col">${ui('Output f(x)', 'Значение f(x)')}</th></tr></thead>
      <tbody>${rows.map(row => `<tr>${row.map(value => `<td>${formatScore(value)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }

  function stackedFraction(numerator, denominator) {
    return `<span class="equation-fraction"><span>${escape(numerator)}</span><span>${escape(denominator)}</span></span>`;
  }

  function questionExpression(question, { revealed = false, reviewing = false } = {}) {
    if (question.graph) return graphMarkup(question, { revealed, reviewing });
    if (question.table) return functionTableMarkup(question.table, question.expression, reviewing);
    const descriptionId = reviewing ? '' : ' id="question-expression"';
    if (question.wordProblem) return `<p class="question-story"${descriptionId}>${escape(question.expression)}</p>`;
    if (question.fractionEquation) {
      const { numerator, denominator, right } = question.fractionEquation;
      return `<div class="equation fraction-equation"${descriptionId} role="img" aria-label="${escape(ui(`${numerator} in parentheses divided by ${denominator} equals ${right}`, `Выражение ${numerator} в скобках, делённое на ${denominator}, равно ${right}`))}">` +
        `${stackedFraction(numerator, denominator)}<span>= ${escape(right)}</span></div>`;
    }
    const fractionProblem = question.expression.match(/^([−-]?\d+)\/(\d+) ([+−-]) (\([−-]?\d+\/\d+\)|[−-]?\d+\/\d+)$/);
    if (fractionProblem) {
      const [, leftTop, leftBottom, operator, right] = fractionProblem;
      const [rightTop, rightBottom] = right.replace(/[()]/g, '').split('/');
      const rightFraction = stackedFraction(rightTop, rightBottom);
      const rightGroup = right.startsWith('(') ? `<span class="fraction-group">(${rightFraction})</span>` : rightFraction;
      const description = ui(`${leftTop} over ${leftBottom} ${operator === '+' ? 'plus' : 'minus'} ${rightTop} over ${rightBottom}`,
        `${leftTop} делённое на ${leftBottom} ${operator === '+' ? 'плюс' : 'минус'} ${rightTop} делённое на ${rightBottom}`);
      return `<div class="equation fraction-equation"${descriptionId} role="img" aria-label="${description}">${stackedFraction(leftTop, leftBottom)}<span>${operator}</span>${rightGroup}</div>`;
    }
    const style = question.wordData ? ' word-data' : question.expression.length > 27 ? ' long-equation' : '';
    return `<div class="equation${style}"${descriptionId}>${escape(question.expression)}</div>`;
  }

  function hintMarkup(question, visible) {
    const extra = question.nextHint ? `<button class="text-button" type="button" data-action="more-hint" aria-expanded="false" aria-controls="hint-next">${ui('Show next hint', 'Следующая подсказка')}</button><p id="hint-next" hidden>${escape(question.nextHint)}</p>` : '';
    return `<div class="hint" id="hint-text"${visible ? '' : ' hidden'}><p>${escape(question.hint)}</p>${extra}</div>`;
  }

  function pickGraphPoint(canvas, event) {
    const bounds = canvas.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width - .5) * graphWidth / graphStep;
    const y = (.5 - (event.clientY - bounds.top) / bounds.height) * graphHeight / graphStep;
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) >= 5.5 || Math.abs(y) >= 5.5) return;
    const [column, row] = [Math.round(x), Math.round(y)];
    const input = document.querySelector('#answer');
    const selection = main.querySelector('.graph-selection');
    input.value = `${column}, ${row}`;
    setAnswerError(input);
    selection.style.setProperty('--point-x', `${50 + 100 * column * graphStep / graphWidth}%`);
    selection.style.setProperty('--point-y', `${50 - 100 * row * graphStep / graphHeight}%`);
    selection.hidden = false;
    announce(ui(`Selected x = ${column}, y = ${row}.`, `Выбрана точка x = ${column}, y = ${row}.`));
  }

  function clearGraphSelection() {
    const selection = main.querySelector('.graph-selection');
    if (selection) selection.hidden = true;
  }

  function practiceLabel({ practiceTier, skill, topic }) {
    if (topic) return topicText(topic);
    return practiceTier === undefined ? skillText(skills.find(item => item.id === skill)).name : ui(`${practiceLevels[practiceTier]} practice`, `Тренировка · ${levelText(practiceLevels[practiceTier])}`);
  }

  function showGame() {
    const { mode, history, score, rival, streak, correct, trophies, feedback, hint, revealed, lesson, warmup, chapter, review, focusSet } = run;
    const sprint = mode === 'sprint';
    const question = questionText(run.question);
    const limitReached = sprint && history.length >= sprintAnswerLimit;
    const choices = sprint ? (run.sprintTyping ? undefined : sprintChoices(run.question).map(translatedAnswer)) : question.choices;
    const instructionText = sprint ? question.instruction.replace(/\s+(?:Enter |Separate them with |Введите ).+\.$/u, '') : question.instruction;
    const paused = mode === 'practice';
    const questionReward = revealed ? feedback.earned : trophyReward(question.level, mode, streak);
    const rewardLabel = questionReward ? ` · ${revealed ? '+' : ''}${questionReward} ${ui('trophies', 'троф.')}` : '';
    const openPractice = paused && !run.deck;
    const levelLabel = levelText(question.level);
    const questionNumber = history.length + (revealed ? 0 : 1);
    const showPlayer = !paused && run.profileId !== activeProfileId;
    const title = `${modes[mode]}${showPlayer ? ` · ${escape(playerName(run.name, run.profileId))}` : ''}`;
    const heading = lesson ? chapterText(lesson).title : (warmup ? ui(`Warm-up · ${warmup.title}`, `Разминка · ${chapterText(warmup).title}`) : focusSet ? ui('Focus set', 'Подборка для тренировки') : review ? ui('Missed problem review', 'Повторение задач') : openPractice ? practiceLabel(run) : title);
    const back = warmup ? `<button class="back-link" type="button" data-action="preview-lesson" data-unit="${warmup.id}">${ui('← Back to chapter', '← К главе')}</button>`
      : `<button class="back-link" type="button" data-action="${openPractice ? 'finish-practice' : lesson || review ? 'learn' : focusSet ? 'practice' : 'home'}">${openPractice ? ui('✓ Finish practice', '✓ Завершить тренировку') : ui('← Leave run', '← Выйти из раунда')}</button>`;
    const scoreHud = sprint ? hud(ui('Score', 'Очки'), formatScore(score), 'trophy', 'sprint-score') : hud(ui('Correct', 'Верно'), correct, 'target');
    const scoreGain = sprint && feedback?.type === 'correct' ? ` score-gain${feedback.multiplied ? ' multiplied' : ''}` : '';
    const countdown = usesCountdown(mode);
    const clockHud = hud(countdown ? ui('Time left', 'Осталось времени') : ui('Time', 'Время'), countdown ? '01:00' : '00:00', 'clock', 'game-clock');
    const questionHud = hud(ui('Problem', 'Задача'), run.deck ? `${questionNumber} / ${run.deck.length}` : questionNumber, 'gamepad');
    const progress = run.deck?.map((_, index) => {
      const state = history[index]?.type || (!revealed && index === history.length ? 'current' : '');
      return `<span class="${state}"></span>`;
    }).join('');
    const streakHud = hud(ui('Next multiplier', 'Следующий множитель'), `${multiplier(streak + 1)}×`, 'bolt');
    const feedbackText = feedback && !revealed ? `<span class="feedback ${feedback.type}">${feedback.text}</span>` : '';
    const tools = revealed || limitReached ? '' : `<div class="question-tools">
      ${paused ? `<button class="text-button" type="button" data-action="hint" aria-expanded="${hint}" aria-controls="hint-text">${hint ? ui('Hide hint', 'Скрыть подсказку') : ui('Show hint', 'Показать подсказку')}</button>` : ''}
      ${choices ? `<span class="keyboard-tip">${ui('Press <kbd>1</kbd>–<kbd>4</kbd> to answer', 'Нажмите <kbd>1</kbd>–<kbd>4</kbd>, чтобы ответить')}</span>` : `<button class="text-button" type="button" data-action="keypad" aria-expanded="${run.keypad}" aria-controls="keypad">${run.keypad ? ui('Hide keypad', 'Скрыть клавиатуру') : ui('Show keypad', 'Показать клавиатуру')}</button>`}
      <button class="text-button skip-question" type="button" data-action="skip">${paused ? ui('Reveal answer', 'Показать ответ') : ui('Skip →', 'Пропустить →')}</button>
    </div>`;
    const focus = revealed ? '[data-action="next-practice"]' : limitReached || choices || (run.keypad && matchMedia('(pointer: coarse)').matches) ? '[data-view-title]' : '#answer';
    const split = history.at(-1);
    const pace = Number.isFinite(split?.elapsed) ? { correct, elapsed: split.elapsed, number: history.length } : null;
    render(`<section class="game-screen narrow screen" aria-label="${lesson || warmup || chapter || review || focusSet ? heading : modes[mode]}">
      <div class="game-top">${back}<span class="game-mode">${heading}${run.onlineRun ? `<small>${ui('Global run', 'Мировой рейтинг')}</small>` : run.onlineNotice ? `<small>${ui('Browser score', 'Локальный результат')}</small>` : ''}</span></div>
      <div class="game-status">
        <div class="game-hud${paused ? '' : ' timed'}${scoreGain}"><div class="hud">${paused ? questionHud + scoreHud : (sprint ? clockHud + scoreHud + streakHud : questionHud + scoreHud + clockHud)}</div>
        ${countdown ? '<div class="timer-track" id="time-bar" aria-hidden="true"><div></div></div>' : ''}</div>
        ${sprint ? sprintTargetMarkup(run) : ''}
        ${progress ? `<div class="challenge-progress" style="--questions:${run.deck.length}" aria-hidden="true">${progress}</div>` : ''}
        ${paceMarkup(rival, pace)}
        ${streakStrip(streak, trophies, feedback, mode)}
        ${feedback?.prestigeUnlocked ? prestigeUnlock(feedback.prestigeUnlocked) : ''}
      </div>
      <div class="question-card panel ${feedback ? `flash-${feedback.type}` : ''}${feedback?.combo ? ' combo-flash' : ''}">
        <div class="question-top"><span class="level-tag" data-level="${escape(question.level)}">${escape(levelLabel)}${rewardLabel}</span>${feedbackText}<span class="question-topic">${escape(question.name)}</span></div>
        <h1 class="question-instruction" id="question-instruction" data-view-title tabindex="-1" aria-describedby="question-expression">${escape(instructionText)}</h1>
        ${questionExpression(question, { revealed })}
        ${paused && !revealed ? hintMarkup(question, hint) : ''}
        ${limitReached ? `<p role="status">${ui('Answer limit reached. Your score will save when time runs out.', 'Достигнут предел ответов. Результат сохранится, когда время истечёт.')}</p>` : `
          ${run.sprintTyping ? `<p class="answer-error">${ui('Repeated choice detected. Type your answers to finish the Sprint.', 'Обнаружены повторные нажатия. Вводите ответы до конца спринта.')}</p>` : ''}
          ${answerControl(question, choices)}<p class="answer-error" id="answer-spam" role="status"${run.spamUntil > answerTime() ? '' : ' hidden'}>${run.spamUntil > answerTime() ? spamWarning() : ''}</p>${tools}`}
      </div>
      ${sprint ? `<p class="game-rule">${ui('Every 3 correct answers in a row boosts the next answer’s points, up to 5×.', 'За каждые три верных ответа подряд множитель следующего ответа растёт до 5×.')}</p>` : ''}
    </section>`, { focus, page: lesson || warmup || chapter || review ? 'learn' : 'play', view: `${mode}-game`, depth: 2, scroll: false });
    if (question.graph) drawQuestionGraph(main.querySelector('.question-graph canvas'), question.graph);
    const instruction = !revealed && main.querySelector('.question-instruction');
    if (instruction) {
      const { top, bottom } = instruction.getBoundingClientRect();
      const clipped = top < 0 || bottom > window.innerHeight;
      if (clipped || (sprint && feedback?.type === 'wrong')) {
        instruction.closest('.question-card').scrollIntoView({ block: clipped ? 'start' : 'nearest', behavior: sprint ? 'instant' : 'auto' });
      }
    }
    updateClock();
  }

  function chooseAnswer(index) {
    if (!run || run.revealed || run.sprintTyping) return;
    const choices = run.mode === 'sprint' ? sprintChoices(run.question) : run.question.choices;
    const value = choices?.[index];
    if (value !== undefined) submitAnswer(value, false, index);
  }

  const answerTime = () => Math.floor(performance.now() - run.started);
  const spamWarning = () => ui('Slow down. Repeated answers are paused for a moment.', 'Не спешите. Повторные ответы временно приостановлены.');

  function updateSpamWarning(visible) {
    const warning = document.querySelector('#answer-spam');
    if (warning) {
      warning.hidden = !visible;
      warning.textContent = visible ? spamWarning() : '';
    }
    if (!visible) {
      run.spamUntil = 0;
      run.spamAttempt = null;
    }
  }

  function expireSpamWarning(current) {
    if (run !== current || !current.spamUntil) return;
    const remaining = current.spamUntil - answerTime();
    if (remaining > 0) setTimeout(() => expireSpamWarning(current), remaining);
    else updateSpamWarning(false);
  }

  function submitAnswer(value, skipped = false, choice) {
    if (!run || run.revealed || run.submitting || run.finishing) return;
    if (run.mode === 'sprint' && run.history.length >= sprintAnswerLimit) return;
    const at = answerTime();
    const attempt = skipped ? null : answerAttempt(value, choice, at);
    if (run.spamUntil > at) {
      if (attempt && run.spamAttempt && (attempt.value === run.spamAttempt.value
        || (choice !== undefined && choice === run.spamAttempt.choice))) run.spamUntil = at + answerSpamWindow;
      return;
    }
    if (run.spamUntil) updateSpamWarning(false);
    if (attempt) {
      const recent = recentAnswers(run.answerAttempts || [], at);
      if (repeatsAnswer(recent, attempt)) {
        const current = run;
        run.spamUntil = at + answerSpamWindow;
        run.spamAttempt = attempt;
        if (/^v[67]:/.test(run.onlineRun?.seed)) run.blockedAnswer ??= { index: run.history.length, at, value: String(value) };
        updateSpamWarning(true);
        keepTimedRun();
        setTimeout(() => expireSpamWarning(current), answerSpamWindow);
        return;
      }
      run.answerAttempts = [...recent, attempt];
    }
    if (run.mode !== 'practice' || !navigator.locks?.request) {
      recordAnswer(value, skipped, at, choice);
      return;
    }
    const pending = run;
    pending.submitting = true;
    withStorageLock(progressLockName(pending.profileId), () => { if (run === pending) recordAnswer(value, skipped, at, choice); })
      .finally(() => { pending.submitting = false; });
  }

  function recordAnswer(value, skipped, answeredAt, choice) {
    const elapsed = run.scoreKey ? performance.now() - run.started : null;
    if (usesCountdown(run.mode) && elapsed >= duration) {
      finish(duration);
      return;
    }
    const checkpointRecords = run.lesson ? readScores() : null;
    if (checkpointRecords) {
      const saved = checkpointRecords.find(record => record.practiceKey === run.practiceKey);
      const active = unfinishedCheckpoint(checkpointRecords, run.profileId, run.lesson);
      if ((saved && saved.total !== run.history.length) || (active && active.practiceKey !== run.practiceKey)) {
        const lesson = run.lesson;
        announce(ui('This checkpoint advanced in another tab. Open it again to continue.', 'Проверочная продолжена в другой вкладке. Откройте её снова, чтобы продолжить.'));
        showLesson(lesson);
        return;
      }
    }
    const question = run.question;
    const correct = !skipped && matches(question, value);
    const type = correct ? 'correct' : skipped ? 'skipped' : 'wrong';
    const oldStreak = run.streak;
    const correctAnswer = translatedAnswer(displayAnswer(question));
    const display = escape(correctAnswer);
    run.streak = correct ? oldStreak + 1 : 0;
    run.longest = Math.max(run.longest, run.streak);
    const sprint = run.mode === 'sprint';
    let startedTyping = false;
    if (sprint && choice !== undefined && (!run.onlineRun || run.onlineRun.seed?.startsWith('v7:'))) {
      run.sprintChoices = [...(run.sprintChoices || []).slice(-5), { choice, correct }];
      if (sprintNeedsTyping(run.sprintChoices, choice)) {
        run.sprintTyping = true;
        startedTyping = true;
      }
    }
    const factor = multiplier(run.streak);
    const nextFactor = multiplier(run.streak + 1);
    const boost = sprint && correct && nextFactor > factor ? nextFactor : 0;
    const points = correct ? pointsPerSolve * factor : 0;
    const beatSprintBest = run.sprintBest > 0 && run.score <= run.sprintBest && run.score + points > run.sprintBest;
    const passedSprintRival = sprint && correct ? run.sprintRivals.findLast(rival => run.score <= rival.score && run.score + points > rival.score)?.name : null;
    const practice = run.mode === 'practice';
    const earned = correct ? trophyReward(question.level, run.mode, oldStreak) : 0;
    if (correct) {
      run.score += points;
      run.correct++;
      run.trophies += earned;
    }
    const skill = run.skillStats[question.skill] || { correct: 0, tried: 0 };
    run.skillStats[question.skill] = { correct: skill.correct + Number(correct), tried: skill.tried + 1 };
    const combo = correct && run.streak % 3 === 0;
    const lostCombo = !correct && oldStreak >= 3;
    const correction = practice ? (skipped ? ui('Answer revealed', 'Ответ показан') : ui('Incorrect. Correct answer', 'Неверно. Правильный ответ'))
      : (skipped ? ui('Skipped', 'Пропущено') : ui('Previous answer', 'Предыдущий ответ'));
    const text = correct ? (sprint ? `+${points} · ${factor > 1 ? `${factor}×` : ui('Correct', 'Верно')}` : ui('Correct!', 'Верно!')) : `${correction} · ${display}`;
    run.feedback = { type, text, combo, boost, beatSprintBest, passedSprintRival, multiplied: sprint && correct && factor > 1, lostCombo, earned };
    run.history.push({ question, type, value, answeredAt, elapsed: elapsed === null ? undefined : Math.round(elapsed / 10) * 10,
      practiceTrophies: practice && correct ? earned : undefined });
    if (type === 'wrong') vibrateWrongAnswer(lostCombo);
    const lastQuestion = run.deck && run.history.length === run.deck.length;
    const scoreMessage = sprint ? ui(` ${points} points.`, ` Очки: ${points}.`) + (boost ? ui(` ${boost}× on the next correct answer.`, ` Следующий верный ответ: ${boost}×.`) : '') : '';
    const nextBonus = practice && !lastQuestion && practiceBonus(run.streak) > practiceBonus(oldStreak) ? ui(` Next correct answer earns ${practiceBonus(run.streak)}% more trophies.`, ` За следующий верный ответ: +${practiceBonus(run.streak)}% трофеев.`) : '';
    const streakMessage = lostCombo ? ui(' Streak broken.', ' Серия прервана.') : '';
    const success = combo ? ui(`Correct! ${run.streak} in a row.`, `Верно! Серия: ${run.streak}.`) : ui('Correct!', 'Верно!');
    const message = correct ? `${success} ${ui(`${earned} trophies.`, `Трофеи: ${earned}.`)}${scoreMessage}${nextBonus}`
      : `${skipped ? ui('Skipped.', 'Пропущено.') : ui('Incorrect.', 'Неверно.')} ${ui('Answer is', 'Правильный ответ:')} ${correctAnswer}.${streakMessage}`;
    if (run.mode === 'practice') {
      updateReviewQueue(run.profileId, [run.history.at(-1)]);
      if (lastQuestion && run.lesson === capstone && run.correct >= capstone.passMark) {
        run.firstFinalClear = !(lessonBests(checkpointRecords, run.profileId).get(capstone.id) >= capstone.passMark);
      }
      const before = correct ? prestigeProgress(checkpointRecords || readScores(), run.profileId).level : 0;
      saveScore({ mode: 'practice', name: run.name, profileId: run.profileId, correct: run.correct, trophies: run.trophies,
        longest: run.longest, skillStats: { ...run.skillStats }, score: 0, lessonId: run.lesson?.id,
        total: run.history.length, updated: Date.now(), practiceKey: run.practiceKey, lessonComplete: Boolean(run.lesson && lastQuestion),
        checkpoint: run.lesson && !lastQuestion ? { deck: run.deck, history: [...run.history], streak: run.streak } : undefined }, run.practiceKey);
      if (correct) {
        const after = prestigeProgress(readScores(), run.profileId).level;
        if (after > before) {
          run.prestigeUnlocked = after;
          run.feedback.prestigeUnlocked = after;
        }
      }
      run.revealed = true;
      const unlocked = run.feedback.prestigeUnlocked;
      if (!skipped && !unlocked) playSound(combo ? 'combo' : type);
      const tip = type === 'wrong' ? mistakeTip(question, value) : null;
      const localizedTip = tip && (language === 'ru' ? russian?.mistake(tip, question) : tip);
      announce(unlocked ? `${message} ${ui(`Prestige ${unlocked} unlocked!`, `Открыт престиж ${unlocked}!`)}` : localizedTip ? `${message} ${localizedTip}` : message);
      showGame();
      if (unlocked) showPrestigeReveal(unlocked);
    } else if (lastQuestion) {
      announce(message);
      finish(elapsed, type === 'wrong' ? 'wrong' : 'finish');
    } else {
      const milestone = passedSprintRival ? ui(`Passed ${passedSprintRival}!`, `Вы обошли игрока ${passedSprintRival}!`)
        : beatSprintBest ? ui('Personal best beaten!', 'Личный рекорд побит!') : '';
      if (!skipped) playSound(milestone ? 'finish' : combo ? 'combo' : type, sprint && correct && !milestone ? factor : 1);
      const notice = startedTyping ? ui(' Repeated choice detected. Type your answers to finish the Sprint.', ' Обнаружены повторные нажатия. Вводите ответы до конца спринта.') : '';
      announce(milestone ? `${message}${notice} ${milestone}` : message + notice);
      if (!sprint || run.history.length < sprintAnswerLimit) run.question = getQuestion();
      showGame();
      keepTimedRun();
    }
  }

  function finish(elapsed, soundEffect = 'finish') {
    if (!run?.scoreKey || run.finishing) return;
    const ending = run;
    ending.finishing = { elapsed, soundEffect };
    if (navigator.locks?.request) {
      keepTimedRun();
      withStorageLock(progressLockName(ending.profileId), () => saveRankedRun(ending));
    } else saveRankedRun(ending);
  }

  function saveRankedRun(ending) {
    const { mode, scope, name, profileId, history, score, correct, longest, trophies, skillStats, scoreKey, rival, finishing, inviteTarget } = ending;
    if (hasSavedScore(scoreKey)) {
      if (run === ending) {
        showScores(mode);
        announce(ui('This run has already been recorded.', 'Этот раунд уже записан.'));
      }
      return;
    }
    const record = { mode, scope, name, profileId, score, correct, trophies, skillStats, total: mode === 'daily' ? ending.deck.length : history.length, elapsed: Math.round(finishing.elapsed / 10) * 10, longest, created: Date.now(),
      splits: mode === 'sprint' ? undefined : runSplits(history) };
    const previous = readScores();
    const oldBest = recordsFor(mode, scope, previous).find(row => playerId(row) === profileId);
    const recordSet = correct > 0 && (!oldBest || compare(mode, record, oldBest) < 0);
    const stored = saveScore(record, scoreKey);
    updateReviewQueue(profileId, history);
    if (run !== ending) return;
    const saved = readScores();
    const prestige = prestigeProgress(saved, profileId);
    const unlocked = prestige.level > prestigeProgress(previous, profileId).level;
    const previousRank = standingsFor(mode, scope, previous).find(player => player.id === profileId)?.rank;
    const perfect = mode === 'daily' && record.total === 10 && correct === record.total;
    const newBadges = battle ? earnedSince(saved, profileId, battle.earnedBadges(previous, profileId, today())) : [];
    let streakExtended = 0;
    if (mode === 'daily' && correct > 0 && !(oldBest?.correct > 0)) {
      const day = today();
      const currentStreak = dailyStreak(saved, profileId, day).current;
      if (currentStreak > dailyStreak(previous, profileId, day).current) streakExtended = currentStreak;
    }
    result = { ...record, history, recordSet, stored, prestige, unlocked, perfect, newBadges, streakExtended, oldBest, rival, inviteTarget, previousRank, standings: standingsFor(mode, scope, saved),
      timedOutQuestion: mode === 'sprint' || (mode === 'daily' && history.length < ending.deck.length) ? ending.question : null };
    stopRun();
    if (!unlocked) playSound(perfect ? 'perfect' : finishing.soundEffect);
    if (unlocked) announce(ui(`Prestige ${prestige.level} unlocked!`, `Открыт престиж ${prestige.level}!`));
    result.globalStatus = visibleRankedModes.includes(mode) && online ? ending.onlineNotice || (ending.onlineRun
      ? ui('Posting score to global rankings…', 'Отправляем результат в мировой рейтинг…')
      : ui('Sign in before your next run to enter the global rankings.', 'Войдите перед следующим раундом, чтобы попасть в мировой рейтинг.')) : '';
    showResult();
    if (ending.onlineRun && online) {
      const current = result;
      online.submit(ending.onlineRun.accountId, {
        ticket: ending.onlineRun.ticket,
        answers: history.map(entry => entry.type === 'skipped' ? null : String(entry.value)),
        ...(/^v[67]:/.test(ending.onlineRun.seed) && { answerTimes: history.map(entry => entry.answeredAt) }),
        ...(ending.blockedAnswer && { blockedAnswer: ending.blockedAnswer }),
        elapsed: record.elapsed,
      }, (message, receipt) => {
        current.globalStatus = requestMessage({ message }, 'Couldn’t post your score to global rankings.', 'Не удалось отправить результат в мировой рейтинг.');
        const notice = main.querySelector('#global-score-status');
        if (result === current && notice) notice.textContent = current.globalStatus;
        if (receipt?.fairPlayWarning && online.account?.id === ending.onlineRun.accountId) refreshInbox();
        if (receipt?.dailyRewards) {
          rememberShopInventory(profileId, [], 0, {}, [], receipt.dailyRewards);
          if (online.account?.id === ending.onlineRun.accountId) refreshDailyCoinDrop(profileId);
          current.coinDrop = receipt.dailyRewards.includes(scope);
          const reward = main.querySelector('#daily-coin-result');
          if (result === current && reward && current.coinDrop) reward.innerHTML = dailyCoinResultMarkup();
        }
      });
    }
  }

  function reviewMarkup(history) {
    const missing = history.filter(entry => entry.type !== 'correct');
    if (!missing.length) {
      return history.length ? `<p class="clean-run">${ui('Every answer was correct.', 'Все ответы верны.')}</p>` : '';
    }
    return `<details class="review panel"><summary>${ui('Review missed problems', 'Разбор пропущенных задач и ошибок')} <span>${missing.length}</span></summary>${missing.map(entry => {
      const { question, type, value } = entry;
      const outcome = type === 'skipped' ? ui('Skipped', 'Пропущено') : ui(`You entered ${value}`, `Ваш ответ: ${translatedAnswer(value)}`);
      const display = questionText(question);
      return reviewItemMarkup(display, outcome, mistakeMarkup(entry));
    }).join('')}</details>`;
  }

  function reviewItemMarkup(question, outcome = '', tip = '') {
    return `<div class="review-item"><p class="review-prompt">${escape(question.instruction)}</p>${questionExpression(question, { reviewing: true })}
      <p>${outcome ? `${escape(outcome)} · ` : ''}<span>${ui('Answer', 'Ответ:')} ${escape(displayAnswer(question))}</span></p>${tip}<p>${escape(question.explanation)}</p></div>`;
  }

  function drawReviewGraphs(history, timedOutQuestion) {
    const questions = history.filter(entry => entry.type !== 'correct' && entry.question.graph).map(entry => entry.question);
    if (timedOutQuestion?.graph) questions.push(timedOutQuestion);
    main.querySelectorAll('.review-item canvas').forEach((canvas, index) => {
      const { graph, answer } = questions[index];
      drawQuestionGraph(canvas, graph, graph.lines && Array.isArray(answer) ? answer : undefined);
    });
  }

  function mistakeMarkup(entry) {
    const tip = entry?.type === 'wrong' ? mistakeTip(entry.question, entry.value) : null;
    if (!tip) return '';
    if (language === 'ru') {
      const localized = russian?.mistake(tip, entry.question);
      return localized ? `<p class="mistake-note">${escape(localized)}</p>` : '';
    }
    return `<p class="mistake-note">${escape(tip)}</p>`;
  }

  function workedExampleButton(history, profileId, preferredChapter) {
    if (profileId !== activeProfileId) return '';
    const chapter = preferredChapter || course.find(unit => history.some(({ question }) => unit.topics.includes(question.name)));
    if (!chapter) return '';
    const matching = ['main', 'alternate'].find(variant => history.some(entry => lessonExample(chapter.id, variant)?.topic === entry.question.name));
    return `<button class="button secondary" type="button" data-action="preview-lesson" data-unit="${chapter.id}"${matching ? ` data-example="${matching}"` : ''} aria-label="${ui(`Open ${chapter.title} worked example`, `Открыть разбор по главе «${chapterText(chapter).title}»`)}">${ui('Worked example →', 'Пример с разбором →')}</button>`;
  }

  function practiceSuggestion(history, profileId, lesson) {
    const missed = new Map();
    for (const entry of history) {
      if (entry.type === 'correct') continue;
      const skill = entry.question.skill;
      missed.set(skill, (missed.get(skill) || 0) + 1);
    }
    const [id, count] = [...missed].sort((a, b) => b[1] - a[1])[0] || [];
    const skill = skills.find(item => item.id === id);
    if (!skill) return '';
    const questions = history.filter(entry => entry.type !== 'correct' && entry.question.skill === id);
    const topic = questions[0].question.name;
    const chapter = lesson === capstone ? course.find(unit => unit.topics.includes(topic)) : lesson;
    const topicPractice = chapter?.topics.includes(topic);
    const title = topicPractice ? topicText(topic) : ui(`Practice ${skill.name.toLowerCase()}`, `Тренировка · ${skillText(skill).name}`);
    const summary = topicPractice ? chapterText(chapter).title : ui(`${count} missed in this skill.`, `Ошибок или пропусков: ${count}.`);
    const primary = topicPractice
      ? `<button class="button secondary" type="button" data-action="start-topic-practice" data-unit="${chapter.id}" data-topic="${escape(topic)}">${ui('Practice this topic →', 'Тренировать тему →')}</button>`
      : `<button class="button secondary" type="button" data-action="start-practice" data-skill="${id}" data-profile="${escape(profileId)}">${ui('Practice this skill →', 'Тренировать навык →')}</button>`;
    return `<section class="path-preview" aria-label="${ui('Suggested practice', 'Рекомендуемая тренировка')}"><span class="card-icon">${icon('target')}</span><div><h2>${escape(title)}</h2><p>${escape(summary)}</p></div><span class="path-actions">${primary}${workedExampleButton(questions, profileId, chapter)}</span></section>`;
  }

  function sprintScoreBreakdown(history, score) {
    let streak = 0;
    const hits = new Map();
    for (const { type } of history) {
      streak = type === 'correct' ? streak + 1 : 0;
      if (!streak) continue;
      const factor = multiplier(streak);
      hits.set(factor, (hits.get(factor) || 0) + 1);
    }
    const rows = [...hits.entries()].map(([factor, count]) => ({ factor, count, points: pointsPerSolve * factor * count }));
    if (!rows.length || rows.reduce((total, row) => total + row.points, 0) !== score) return '';
    return `<details class="award-breakdown points-award">
      <summary><strong>${ui('Sprint points', 'Очки спринта')}</strong><span>${ui('Breakdown', 'Подробнее')}</span></summary>
      <ul>${rows.map(({ factor, count, points }) => `<li><span>${ui(`${factor}× multiplier`, `Множитель ${factor}×`)} <small>${ui(`${count} ${count === 1 ? 'solve' : 'solves'}`, `Решено: ${count}`)}</small></span><strong>+${formatScore(points)}</strong></li>`).join('')}</ul>
    </details>`;
  }

  function trophyAward(history, trophies) {
    const award = `${icon('trophy')} <strong>+${formatScore(trophies)} ${ui('trophies', 'троф.')}</strong>`;
    const { tiers, streakBonus } = trophyBreakdown(history);
    if (!tiers.length || tiers.reduce((total, tier) => total + tier.trophies, streakBonus) !== trophies) {
      return `<p class="result-trophies">${award}</p>`;
    }
    return `<details class="award-breakdown trophy-award">
      <summary><span class="result-trophies">${award}</span><span>${ui('Breakdown', 'Подробнее')}</span></summary>
      <ul>${tiers.map(tier => `<li data-level="${tier.level}"><span>${levelText(tier.level)} <small>${tier.count} × ${tier.rate}</small></span><strong>+${formatScore(tier.trophies)}</strong></li>`).join('')}
      ${streakBonus ? `<li class="trophy-streak-bonus"><span>${ui('Streak bonus', 'Бонус за серию')}</span><strong>+${formatScore(streakBonus)}</strong></li>` : ''}</ul>
    </details>`;
  }

  function trophyCollection(history, trophies, prestige, name) {
    const flights = trophies ? `<span class="trophy-flight" aria-hidden="true">${icon('trophy').repeat(Math.min(10, 4 + Math.ceil(trophies / 80)))}</span>` : '';
    return `<div class="trophy-collection">${trophyAward(history, trophies)}${prestigePanel(prestige, name, undefined, true)}${flights}</div>`;
  }

  function animateTrophyCollection(prestige, trophies, { afterDialog = false, done } = {}) {
    const collection = main.querySelector('.trophy-collection');
    const track = collection?.querySelector('.prestige-track');
    const previous = prestigeStats(Math.max(0, prestige.trophies - trophies));
    if (!track?.animate || previous.trophies >= prestige.trophies || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      done?.();
      return;
    }

    const award = collection.querySelector('.result-trophies .icon');
    const flights = [...collection.querySelectorAll('.trophy-flight .icon')];
    const heading = collection.querySelector('.prestige-head h2');
    const badge = collection.querySelector('.prestige-emblem');
    const total = collection.querySelector('.prestige-total strong');
    const caption = collection.querySelector('.prestige-caption');
    const [progress, percent, remaining] = caption.children;
    const threshold = (previous.level + 1) * trophiesPerPrestige;
    const crosses = prestige.level > previous.level;
    const travel = 490;
    const stagger = 72;
    const firstLaunch = 170;
    const firstLanding = firstLaunch + travel;
    const lastLanding = firstLanding + (flights.length - 1) * stagger;
    const fillTime = lastLanding - firstLanding + 220;
    const rollTime = crosses ? fillTime * 0.6 : fillTime;
    const holdTime = crosses ? 150 : 0;
    let frame;
    let animations = [];

    function display(state) {
      const level = prestigeLabel(state.level);
      if (heading.textContent !== level) {
        heading.textContent = level;
        badge.firstElementChild.textContent = state.level;
        badge.style.setProperty('--digits', String(state.level).length);
        badge.style.setProperty('--badge-hue', `${prestigeHue(state.level)}deg`);
      }
      track.value = state.progress;
      total.textContent = formatScore(state.trophies);
      progress.textContent = `${formatScore(state.progress)} / ${formatScore(trophiesPerPrestige)}`;
      percent.textContent = formatPrestigePercent(state.progress / trophiesPerPrestige);
      remaining.textContent = prestigeRemaining(state);
    }

    function stateAt(elapsed) {
      if (crosses && elapsed >= rollTime && elapsed < rollTime + holdTime) {
        return { trophies: threshold, level: previous.level, progress: trophiesPerPrestige, remaining: 0 };
      }
      const afterRoll = crosses && elapsed >= rollTime + holdTime;
      const start = afterRoll ? threshold : previous.trophies;
      const end = crosses && !afterRoll ? threshold : prestige.trophies;
      const fraction = afterRoll ? (elapsed - rollTime - holdTime) / (fillTime - rollTime) : elapsed / rollTime;
      return prestigeStats(start + Math.floor((end - start) * Math.max(0, Math.min(1, fraction))));
    }

    function start() {
      const origin = collection.getBoundingClientRect();
      const source = award.getBoundingClientRect();
      const destination = track.getBoundingClientRect();
      const x = source.left + source.width / 2 - origin.left;
      const y = source.top + source.height / 2 - origin.top;
      const landingY = destination.top + destination.height / 2 - origin.top;
      const position = (left, top, scale, angle) => `translate(${left}px, ${top}px) translate(-50%, -50%) rotate(${angle}deg) scale(${scale})`;
      animations = flights.map((flight, index) => {
        const progress = stateAt(index * stagger).progress / trophiesPerPrestige;
        const landingX = destination.left - origin.left + Math.max(7, Math.min(destination.width - 7, destination.width * progress));
        const fan = (index % 2 ? 1 : -1) * (37 + index * 3);
        return flight.animate([
          { transform: position(x, y, .65, 0), opacity: 0 },
          { transform: position(x + fan, y - 15, 1.18, fan / 2), opacity: 1, offset: .32 },
          { transform: position(landingX, landingY, .42, 0), opacity: .9, offset: .94 },
          { transform: position(landingX, landingY, .2, 0), opacity: 0 }
        ], { delay: firstLaunch + index * stagger, duration: travel, easing: 'cubic-bezier(.36,.03,.62,1)' });
      });
      animations.push(track.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)', offset: .25 }, { filter: 'brightness(1)' }],
        { delay: firstLanding, duration: fillTime + holdTime }));
      const started = performance.now();
      function tick(now) {
        const elapsed = now - started - firstLanding;
        if (elapsed < fillTime + holdTime) {
          if (elapsed >= 0) display(stateAt(elapsed));
          frame = requestAnimationFrame(tick);
          return;
        }
        display(prestige);
        cancelTrophyCollection = undefined;
        done?.();
      }
      frame = requestAnimationFrame(tick);
    }

    display(previous);
    cancelTrophyCollection = () => {
      if (frame !== undefined) cancelAnimationFrame(frame);
      animations.forEach(animation => animation.cancel());
      lessonCelebration.removeEventListener('close', start);
    };
    if (afterDialog && lessonCelebration.open) lessonCelebration.addEventListener('close', start, { once: true });
    else start();
  }

  function showLessonResult() {
    const { lesson, history, correct, trophies, name, profileId, prestigeUnlocked, firstFinalClear, badgeBaseline } = run;
    const final = lesson === capstone;
    const passMark = lesson.passMark || 4;
    const cleared = correct >= passMark;
    const records = readScores();
    const bests = lessonBests(records, profileId);
    const prestige = prestigeProgress(records, profileId);
    const best = bests.get(lesson.id) ?? correct;
    const checkpointCleared = best >= passMark;
    const upcoming = course.find(unit => !(bests.get(unit.id) >= 4));
    const finalCleared = bests.get(capstone.id) >= capstone.passMark;
    const next = checkpointCleared && !final ? upcoming || (finalCleared ? null : capstone) : null;
    const badges = badgeRewardMarkup(earnedSince(records, profileId, badgeBaseline), profileId);
    const title = cleared ? final ? ui('Algebra Final cleared!', 'Итог по алгебре пройден!') : ui('Chapter cleared!', 'Глава пройдена!') : ui('Checkpoint complete', 'Проверочная завершена');
    const finalWin = final && cleared;
    const panelStyle = finalWin ? ' final-clear' : cleared ? ' high-score' : '';
    const primary = next
      ? `<button class="button primary" type="button" data-action="preview-lesson" data-unit="${next.id}">${next === capstone ? ui('Open Algebra Final →', 'Открыть итог →') : ui('Next chapter →', 'Следующая глава →')}</button>`
      : finalWin ? button(ui('View profile →', 'Открыть профиль →'), 'profile', 'primary') : button(ui('All chapters →', 'Все главы →'), 'learn', 'primary');
    stopRun();
    render(`<div class="narrow screen results"><button type="button" class="back-link" data-action="learn">${ui('← All chapters', '← Все главы')}</button>
      <section class="panel result-panel${panelStyle}">
        ${!cleared ? finishConfetti('lesson', 24) : ''}
        <span class="result-medal" aria-hidden="true">${icon(cleared ? 'trophy' : 'target')}</span><p class="eyebrow">${chapterText(lesson).title}</p>
        <h1 data-view-title tabindex="-1">${title}</h1>
        <p class="result-value">${correct}<span>/${history.length}</span></p><p class="result-label">${checkpointCleared ? ui('Correct answers', 'Верные ответы') : ui(`Get ${passMark} correct to clear this checkpoint`, `Для зачёта нужно верных ответов: ${passMark}`)}</p>
        ${best > correct ? `<p class="lesson-best">${ui('Personal best', 'Лучший результат')} <strong>${best}/${history.length}</strong>${checkpointCleared ? ui(' · Cleared ✓', ' · Пройдено ✓') : ''}</p>` : ''}
        ${badges}
        ${trophyCollection(history, trophies, prestige, playerName(name, profileId))}
        ${prestigeUnlocked ? prestigeUnlock(prestigeUnlocked) : ''}
        <div class="result-actions">
          ${primary}
          <button class="button secondary" type="button" data-action="start-lesson" data-unit="${lesson.id}">${ui('Try again', 'Попробовать ещё раз')}</button>
        </div>
      </section>${reviewMarkup(history)}${queuePanel(profileId, history)}${practiceSuggestion(history, profileId, lesson)}</div>`, { page: 'learn', view: 'lesson-result', depth: 3 });
    drawReviewGraphs(history);
    if (cleared) showLessonCelebration(title, ui(`${lesson.title} · ${correct}/${history.length} correct`, `${chapterText(lesson).title} · Верно: ${correct}/${history.length}`), firstFinalClear);
    animateTrophyCollection(prestige, trophies, { afterDialog: cleared });
  }

  function showPracticeResult() {
    const { history, correct, trophies, name, profileId, warmup, chapter, topic, focusSet, review, skill, practiceTier, prestigeUnlocked, badgeBaseline } = run;
    if (!history.length) {
      if (warmup || chapter) showLesson(warmup || chapter);
      else showSetup('practice');
      return;
    }
    const records = readScores();
    const prestige = prestigeProgress(records, profileId);
    const cleared = correct === history.length;
    const badges = badgeRewardMarkup(earnedSince(records, profileId, badgeBaseline), profileId);
    const eyebrow = warmup ? chapterText(warmup).title : focusSet ? ui('Focus set', 'Подборка для тренировки') : review ? ui('Missed problem review', 'Повторение задач') : practiceLabel(run);
    const activity = warmup ? 'warm-up' : focusSet ? 'focus set' : review ? 'review' : 'practice';
    const title = `${cleared ? 'Perfect ' : ''}${activity}${cleared ? '!' : ' complete'}`;
    const heading = ui(title[0].toUpperCase() + title.slice(1), cleared ? 'Все задачи решены!' : warmup ? 'Разминка завершена' : review ? 'Повторение завершено' : 'Тренировка завершена');
    const fromChapter = warmup || chapter;
    const back = fromChapter ? `<button type="button" class="back-link" data-action="preview-lesson" data-unit="${fromChapter.id}">${ui('← Back to chapter', '← К главе')}</button>`
      : `<button type="button" class="back-link" data-action="${review ? 'learn' : 'practice'}">← ${review ? ui('All chapters', 'Все главы') : modes.practice}</button>`;
    let replay;
    if (warmup) replay = `<button type="button" class="button primary" data-action="start-lesson" data-unit="${warmup.id}">${unfinishedCheckpoint(records, profileId, warmup) ? ui('Resume checkpoint →', 'Продолжить проверочную →') : ui('Start checkpoint →', 'Начать проверочную →')}</button>`;
    else if (chapter) replay = `<button type="button" class="button primary" data-action="start-topic-practice" data-unit="${chapter.id}" data-topic="${escape(topic)}">${ui('Practice this topic again →', 'Повторить тему →')}</button>`;
    else if (focusSet) replay = button(ui('Play another focus set →', 'Ещё одна подборка →'), 'start-focus', 'primary');
    else if (review) {
      const remaining = Math.min(reviewBatchSize, reviewQueue(profileId).length);
      replay = remaining ? `<button class="button primary" type="button" data-action="start-review" data-profile="${escape(profileId)}">${ui(`Review ${remaining} more →`, `Повторить ещё ${remaining} →`)}</button>` : button(ui('Back to learning path →', 'Вернуться к курсу →'), 'learn', 'primary');
    }
    else replay = `<button class="button primary" type="button" ${practiceTier === undefined ? `data-action="start-practice" data-skill="${skill}"` : `data-action="start-tier-practice" data-tier="${practiceTier}"`} data-profile="${escape(profileId)}">${ui('Practice again →', 'Тренироваться ещё →')}</button>`;
    const example = fromChapter || review ? '' : workedExampleButton(cleared ? history : history.filter(entry => entry.type !== 'correct'), profileId);
    stopRun();
    render(`<div class="narrow screen results">${back}
      <section class="panel result-panel${cleared ? ' high-score' : ''}">
        ${finishConfetti('practice', cleared ? 48 : 34)}
        <span class="result-medal" aria-hidden="true">${icon(cleared ? 'trophy' : 'target')}</span><p class="eyebrow">${eyebrow}</p>
        <h1 data-view-title tabindex="-1">${heading}</h1>
        <p class="result-value">${correct}<span>/${history.length}</span></p><p class="result-label">${review ? ui('Problems recovered', 'Задач исправлено') : ui('Correct answers', 'Верные ответы')}</p>
        ${badges}
        ${trophyCollection(history, trophies, prestige, playerName(name, profileId))}
        ${prestigeUnlocked ? prestigeUnlock(prestigeUnlocked) : ''}
        <div class="result-actions">${replay}${example}</div>
      </section>${reviewMarkup(history)}${queuePanel(profileId, history)}</div>`, { page: fromChapter || review ? 'learn' : 'play', view: 'practice-result', depth: 3 });
    drawReviewGraphs(history);
    animateTrophyCollection(prestige, trophies);
  }

  function dailyCoinResultMarkup() {
    return `<span class="daily-coin-drop result-coin-drop"><img src="${coinAsset}" width="28" height="28" alt="">
      <strong>${ui(`+${dailyCoinReward} coins · Daily drop`, `+${dailyCoinReward} монет · Награда дня`)}</strong></span>`;
  }

  function showResult() {
    const { mode, score, correct, longest, elapsed, total, history, recordSet, stored, name, prestige, unlocked, perfect, streakExtended, trophies, oldBest, rival, inviteTarget, timedOutQuestion } = result;
    const sprint = mode === 'sprint';
    const daily = mode === 'daily';
    const accuracy = accuracyOf(result);
    const resultValue = sprint ? formatScore(score) : `${correct}<span>/${total}</span>`;
    const label = sprint ? ui('Total score', 'Всего очков') : perfect && recordSet ? ui('Correct answers · New personal best', 'Верные ответы · Новый личный рекорд') : ui('Correct answers', 'Верные ответы');
    const soloFirst = result.standings[0]?.id === result.profileId && result.standings[1]?.rank !== 1;
    const headline = perfect ? ui('Perfect Daily!', 'Задание дня выполнено без ошибок!') : recordSet
      ? (soloFirst ? ui('New high score!', 'Новый рекорд!') : ui('New personal best!', 'Новый личный рекорд!')) : ui('Run complete', 'Раунд завершён');
    const celebrate = recordSet || perfect;
    const best = Math.max(oldBest?.score || 0, score);
    const accuracyHud = hud(ui('Accuracy', 'Точность'), `${accuracy}%`, 'target');
    const bestStreakHud = hud(ui('Best streak', 'Лучшая серия'), longest, 'bolt');
    const metrics = sprint ? accuracyHud + bestStreakHud + hud(ui('Personal best', 'Личный рекорд'), formatScore(best), 'trophy')
      : accuracyHud + hud(ui('Time', 'Время'), seconds(elapsed), 'clock') + bestStreakHud;
    const primary = daily ? button(ui('Choose another date →', 'Выбрать другую дату →'), 'daily', 'primary')
      : button(`${icon('bolt')} ${ui('Play again', 'Играть снова')} ${arrow}`, 'retry-ranked', 'primary');
    const secondary = button(ui('View rankings →', 'Смотреть рейтинг →'), `${mode}-scores`);
    const confetti = daily ? finishConfetti('daily', perfect ? 58 : 40) : finishConfetti('sprint', recordSet ? 54 : 38);
    render(`<div class="narrow screen results ranked-results"><button type="button" class="back-link" data-action="home">${ui('← Back to arcade', '← В главное меню')}</button>
      <section class="panel result-panel${celebrate ? ' high-score' : ''}${perfect ? ' perfect-result' : ''}">
        ${confetti}
        <div class="ranked-result-head${celebrate ? ' record-flash' : ''}">
          <span class="result-medal" aria-hidden="true">${icon(celebrate ? 'trophy' : 'bolt')}</span>
          <div><p class="eyebrow">${modes[mode]}</p><h1 data-view-title tabindex="-1">${headline}</h1></div>
          <div><p class="result-value">${resultValue}</p><p class="result-label">${label}</p></div>
        </div>
        ${badgeRewardMarkup(result.newBadges || [], result.profileId)}
        ${trophyCollection(history, trophies, prestige, playerName(name, result.profileId))}
        ${unlocked ? prestigeUnlock(prestige.level) : ''}
        <div class="hud result-stats">${metrics}</div>
        ${result.globalStatus ? `<p class="global-score-status" id="global-score-status" role="status">${escape(result.globalStatus)}</p>` : ''}
        ${daily ? `<div id="daily-coin-result" role="status">${result.coinDrop ? dailyCoinResultMarkup() : ''}</div>` : ''}
        ${streakExtended ? `<p class="daily-streak daily-streak-result">${icon('bolt')} ${ui(`${formatScore(streakExtended)}-day Daily streak`, `Серия дней: ${formatScore(streakExtended)}`)}</p>` : ''}
        <div class="result-actions">${primary}${secondary}
          <button class="text-button" type="button" data-action="share-result">${sprint ? ui('Share score', 'Поделиться счётом') : ui('Share result', 'Поделиться результатом')} ↗</button>
        </div>
        ${stored ? '' : `<p class="storage-notice">${ui('Browser storage is unavailable. This score lasts until you close or reload the page.', 'Хранилище браузера недоступно. Результат сохранится до закрытия или обновления страницы.')}</p>`}
      </section>
      ${reviewMarkup(history)}
      ${queuePanel(result.profileId, history)}
      ${timedOutQuestion ? `<details class="review panel"><summary>${ui('Problem when time ran out', 'Последняя задача')}</summary>${reviewItemMarkup(questionText(timedOutQuestion))}</details>` : ''}
      <details class="review panel ranked-result-details"><summary>${ui('Run details', 'Подробности раунда')}</summary>
        ${rankProgress(result)}
        ${paceMarkup(rival, { correct, elapsed })}
        ${sharedDailyPace(inviteTarget, { correct, elapsed })}
        ${sprint ? sprintScoreBreakdown(history, score) : ''}
        ${questionTimesMarkup(result)}
        ${practiceSuggestion(history, result.profileId)}
      </details></div>`, { view: 'ranked-result', depth: 3 });
    drawReviewGraphs(history, timedOutQuestion);
    animateTrophyCollection(prestige, trophies, { done: unlocked ? () => showPrestigeReveal(prestige.level) : undefined });
  }

  function rankIsTied(rows, index) {
    const { rank } = rows[index];
    return rows[index - 1]?.rank === rank || rows[index + 1]?.rank === rank;
  }

  function rankProgress(current) {
    const { standings: rows, mode, profileId: activeId, previousRank, oldBest } = current;
    const ownIndex = rows.findIndex(row => row.id === activeId);
    if (ownIndex < 0) return '';
    const own = rows[ownIndex];
    const tied = rankIsTied(rows, ownIndex);
    const kept = oldBest && compare(mode, current, oldBest) >= 0;
    const rankLabel = kept ? tied ? ui('Best rank tied at', 'Лучшее место разделено') : ui('Best rank', 'Лучшее место')
      : tied ? ui('Tied for', 'Место разделено') : ui('Rank', 'Место');
    const label = `${rankLabel} #${formatScore(own.rank)} ${ui('of', 'из')} ${formatScore(rows.length)}`;
    const moved = previousRank > own.rank ? `<span class="rank-gain">↑ ${ui('From', 'С')} #${formatScore(previousRank)}</span>` : '';
    const ahead = rows[own.rank - 2];
    let target = '';
    if (ahead) {
      const { record, rank } = ahead;
      const higherAccuracy = record.correct < record.total ? ui(' or get more correct', ' или решите больше задач') : '';
      const timeGoal = validTime(record.elapsed) ? `${ui(' in under ', ' быстрее чем за ')}${seconds(record.elapsed)}${higherAccuracy}` : '';
      const goal = mode === 'sprint' ? ui(`Beat ${formatScore(record.score)} points`, `Наберите больше ${formatScore(record.score)} очков`)
        : `${ui('Get', 'Решите')} ${record.correct}/${record.total}${timeGoal}`;
      target = `<small>${ui('To pass', 'Чтобы обойти')} #${formatScore(rank)} · ${goal}</small>`;
    }
    const best = kept ? `<small>${ui('Saved best', 'Личный рекорд')} · ${mode === 'sprint' ? `${formatScore(oldBest.score)} ${ui('points', 'очк.')}` : `${oldBest.correct}/${oldBest.total} · ${seconds(oldBest.elapsed)}`}</small>` : '';
    const scope = mode === 'sprint' && sprintPeriod === 'week' ? `<small>${ui('All-time standings', 'Рейтинг за всё время')}</small>` : '';
    return `<div class="rank-progress">${scope}<div><strong>${label}</strong>${moved}</div>${best}${target}</div>`;
  }

  function rankingProfileButton(name, id, activeId) {
    return `<button type="button" class="score-profile-link" data-action="ranked-profile" data-profile="${escape(id)}" title="${ui('View player profile', 'Открыть профиль игрока')}">${escape(name)}<span aria-hidden="true"> →</span>${id === activeId ? `<span class="visually-hidden"> ${ui('(current player)', '(текущий игрок)')}</span>` : ''}</button>`;
  }

  function scoreboardTable(rows, mode, profiles, activeId, totals) {
    if (!rows.length) {
      return `<div class="empty-board"><span class="record-icon">${icon('trophy')}</span><h2>${ui('No scores yet', 'Результатов пока нет')}</h2><p>${ui('Finish a real run to take the top spot.', 'Завершите раунд, чтобы занять первое место.')}</p>${button(ui('Play now →', 'Играть →'), mode, 'primary')}</div>`;
    }
    const ownIndex = rows.findIndex(row => row.id === activeId);
    const visible = ownIndex >= 20 ? [...rows.slice(0, 20), rows[ownIndex]] : rows.slice(0, 20);
    return `<div class="table-scroll"><table class="score-table"><thead><tr><th scope="col">${ui('Rank', 'Место')}</th><th scope="col">${ui('Player', 'Игрок')}</th><th scope="col">${mode === 'sprint' ? ui('Score', 'Очки') : ui('Correct', 'Верно')}</th><th scope="col">${mode === 'sprint' ? ui('Streak', 'Серия') : ui('Time', 'Время')}</th></tr></thead><tbody>${visible.map(({ record: row, id, rank }, index) => {
      const name = playerName(profiles.find(profile => profile.id === id)?.name || row.name, id);
      const level = prestigeStats(totals?.get(id) || 0).level;
      const gapCount = rows[index === 20 ? ownIndex : index].skipped ?? (ownIndex - 20);
      const gap = index === 20 && gapCount > 0 ? `<tr class="ranking-gap"><td colspan="4">${ui(`${formatScore(gapCount)} more ${gapCount === 1 ? 'player' : 'players'}`, `Пропущено строк: ${formatScore(gapCount)}`)}</td></tr>` : '';
      const tied = rows[index === 20 ? ownIndex : index].tied ?? rankIsTied(rows, index === 20 ? ownIndex : index);
      const rankText = tied ? `<span aria-hidden="true">${ui('T', '=')}${rank}</span><span class="visually-hidden">${ui('Tied for rank', 'Разделённое место')} ${rank}</span>` : rank;
      return `${gap}<tr${id === activeId ? ' class="own-score"' : ''}><td><span class="rank${rank === 1 ? ' first' : ''}">${rankText}</span></td><th scope="row"><span class="score-player">${totals ? `<span class="row-prestige" title="${prestigeLabel(level)}">${prestigeBadge(level)}<span class="visually-hidden">${prestigeLabel(level)}</span></span>` : ''}${rankingProfileButton(name, id, activeId)}</span></th><td>${mode === 'sprint' ? formatScore(row.score) : `${row.correct}/${row.total}`}</td><td>${mode === 'sprint' ? row.longest : seconds(row.elapsed)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }

  function rankingSections(mode) {
    const records = readScores();
    const profiles = readProfiles(records);
    const profile = activeProfile(profiles);
    const totals = trophiesByPlayer(records);
    if (mode === 'trophies') {
      const players = profiles.map(({ id, name }) => ({ id, name, trophies: totals.get(id) || 0 }));
      return { picker: '', links: '', table: trophyRankingTable(trophyStandings(players), profile.id), prestige: '' };
    }
    const prestige = prestigePanel(prestigeStats(totals.get(profile.id) || 0), playerName(profile.name, profile.id));
    const scope = mode === 'daily' ? dailyDate : '';
    const now = Date.now();
    const relevant = mode === 'sprint' && sprintPeriod === 'week' ? records.filter(record => record.created >= now - weekMs && record.created <= now) : records;
    const rows = standingsFor(mode, scope, relevant);
    const picker = mode === 'sprint'
      ? `<div class="ranking-date"><label for="ranking-period">${ui('Score period', 'Период рейтинга')}</label><select id="ranking-period"><option value="all"${sprintPeriod === 'all' ? ' selected' : ''}>${ui('All time', 'За всё время')}</option><option value="week"${sprintPeriod === 'week' ? ' selected' : ''}>${ui('Last 7 days', 'Последние 7 дней')}</option></select></div>`
      : `<div class="ranking-date"><label for="ranking-date">${ui('Challenge date (UTC)', 'Дата задания (UTC)')}</label><input id="ranking-date" type="date" min="0001-01-01" max="${today()}" value="${dailyDate}"></div>`;
    const links = rows.length && mode === 'daily' ? `<div class="panel-links"><button class="text-button" type="button" data-action="daily">${ui('Play this challenge →', 'Играть в это задание →')}</button></div>` : '';
    return { picker, links, table: scoreboardTable(rows, mode, profiles, profile.id, totals), prestige };
  }

  function trophyRankingTable(rows, activeId) {
    if (!rows.length) return `<div class="empty-board"><h2>${ui('No accounts yet', 'Аккаунтов пока нет')}</h2></div>`;
    return `<div class="table-scroll"><table class="score-table"><thead><tr><th scope="col">${ui('Rank', 'Место')}</th><th scope="col">${ui('Player', 'Игрок')}</th><th scope="col">${modes.trophies}</th></tr></thead><tbody>${rows.map(({ id, name, trophies, rank }, index) => {
      const level = prestigeStats(trophies).level;
      const rankText = rankIsTied(rows, index) ? `<span aria-hidden="true">${ui('T', '=')}${rank}</span><span class="visually-hidden">${ui('Tied for rank', 'Разделённое место')} ${rank}</span>` : formatScore(rank);
      return `<tr${id === activeId ? ' class="own-score"' : ''}><td><span class="rank${rank === 1 ? ' first' : ''}">${rankText}</span></td><th scope="row"><span class="score-player">${level ? `<span class="row-prestige" title="${prestigeLabel(level)}">${prestigeBadge(level)}</span>` : ''}${rankingProfileButton(playerName(name, id), id, activeId)}</span></th><td>${formatScore(trophies)}</td></tr>`;
    }).join('')}</tbody></table></div>`;
  }

  async function loadGlobalRankings() {
    const request = ++rankRequest;
    const target = main.querySelector('#rankings-rows');
    if (!target || !online) return;
    target.setAttribute('aria-busy', 'true');
    try {
      const { rows } = await online.rankings(board, dailyDate, sprintPeriod);
      if (request !== rankRequest || !target.isConnected) return;
      target.innerHTML = board === 'trophies' ? trophyRankingTable(rows, online.account?.id) : scoreboardTable(rows, board, [], online.account?.id, null);
    } catch (error) {
      if (request !== rankRequest || !target.isConnected) return;
      target.innerHTML = `<div class="empty-board"><p role="status">${escape(ui(error.message, 'Не удалось загрузить мировой рейтинг.'))}</p>${button(ui('Try again', 'Попробовать ещё раз'), 'reload-rankings')}</div>`;
    } finally {
      if (request === rankRequest) target.removeAttribute('aria-busy');
    }
  }

  function showScores(mode = board) {
    stopRun();
    board = mode;
    const { picker, links, table, prestige } = rankingSections(mode);
    render(`<div class="narrow screen"><button type="button" class="back-link" data-action="home">${ui('← Back to arcade', '← В главное меню')}</button>
      <div class="rankings-heading"><span class="card-icon">${icon('trophy')}</span><h1 data-view-title tabindex="-1">${ui('Rankings', 'Рейтинг')}</h1><p>${online ? ui('Worldwide standings', 'Мировой рейтинг') : ui('Scores on this browser', 'Результаты в этом браузере')}${mode === 'daily' ? ` · ${formatDate(dailyDate)} UTC` : ''}</p></div>
      <div id="rankings-prestige">${prestige}</div>
      <section class="panel leaderboard"><nav aria-label="${ui('Ranking modes', 'Режимы рейтинга')}" class="ranking-tabs">${rankingTabs.map(name => `<button type="button" data-action="${name}-scores" aria-pressed="${mode === name}">${modes[name]}</button>`).join('')}</nav><div id="rankings-picker">${picker}</div><div id="rankings-rows">${online ? `<p class="rankings-loading" role="status">${ui('Loading global rankings…', 'Загружаем мировой рейтинг…')}</p>` : table}</div></section>
      <div id="rankings-links">${online ? '' : links}</div>
    </div>`, { page: 'scores', view: mode, depth: rankingTabs.indexOf(mode) });
    if (online) loadGlobalRankings();
  }

  async function showRankedProfile(id) {
    const settings = { page: 'scores', view: 'ranked-profile', depth: rankingTabs.length };
    const page = content => `<div class="narrow screen profile-screen"><button type="button" class="back-link" data-action="back-to-rankings">${ui('← Back to rankings', '← К рейтингу')}</button>${content}</div>`;
    const heading = `<h1 data-view-title tabindex="-1">${ui('Player profile', 'Профиль игрока')}</h1>`;
    const display = (card, stats, bestRuns) => page(`<section class="panel setup-panel profile-panel">
      <div class="profile-battle-card">${card}</div>
      <h2 class="profile-lifetime-heading">${ui('All-time stats', 'Статистика за всё время')}</h2>${profileStatsMarkup(stats)}
      </section>${profileRunsMarkup(bestRuns, ui('Personal bests', 'Личные рекорды'), 'public-bests-title')}`);
    const unavailable = () => page(`<section class="panel setup-panel">${heading}
      <p role="status">${ui('Couldn’t load this player’s profile.', 'Не удалось загрузить профиль игрока.')}</p>
      <button type="button" class="button secondary" data-action="ranked-profile" data-profile="${escape(id)}">${ui('Try again', 'Попробовать ещё раз')}</button></section>`);
    if (!online) {
      const records = readScores();
      const profile = readProfiles(records).find(profile => profile.id === id);
      const history = records.filter(record => playerId(record) === id);
      const bestRuns = personalBestRuns(history.filter(record => visibleRankedModes.includes(record.mode)));
      const card = battle && profile ? battleCardMarkup(profile, records, { profileView: true })
        : `<h1 data-view-title tabindex="-1">${escape(playerName(profile?.name, id))}</h1>`;
      render(profile ? display(card, profileActivity(history), bestRuns) : unavailable(), settings);
      return;
    }
    render(page(`<section class="panel setup-panel">${heading}<p role="status">${ui('Loading profile…', 'Загружаем профиль…')}</p></section>`), settings);
    const screen = visibleScreen;
    try {
      const { card, stats, bestRuns } = await online.playerProfile(id, board, dailyDate);
      if (visibleScreen !== screen) return;
      const markup = battle ? equippedCardMarkup(card, { profileView: true, revealPrestige: true })
        : `<h1 data-view-title tabindex="-1">${escape(card.name)}</h1>`;
      render(display(markup, stats, bestRuns), { ...settings, scroll: false });
    } catch {
      if (visibleScreen === screen) render(unavailable(), { ...settings, scroll: false });
    }
  }

  function refreshRankings(rows) {
    const { links, table, prestige } = rankingSections(board);
    const scrollLeft = rows.querySelector('.table-scroll')?.scrollLeft || 0;
    rows.innerHTML = table;
    const scrollArea = rows.querySelector('.table-scroll');
    if (scrollArea) scrollArea.scrollLeft = scrollLeft;
    main.querySelector('#rankings-prestige').innerHTML = prestige;
    const actions = main.querySelector('#rankings-links');
    if (!actions.contains(document.activeElement)) actions.innerHTML = links;
  }

  function refreshLocalScores(event) {
    if (event.storageArea !== localStorage || (event.key && ![scorePrefix, profilePrefix, dailyAttemptPrefix, trophyClaimsPrefix, duelAdjustmentPrefix, guestDropPrefix].some(prefix => event.key.startsWith(prefix)))) return;
    if (event.key === duelAdjustmentPrefix + accountProfileId(online?.account) && visibleScreen?.view === 'profile'
      && !document.activeElement?.closest?.('form, details')) return showProfile();
    updateCoinBalance();
    if (event.key?.startsWith(guestDropPrefix)) {
      refreshDropButton(activeProfile().id);
      return;
    }
    if (event.key?.startsWith(trophyClaimsPrefix)) {
      const pass = main.querySelector('.trophy-pass');
      if (pass) refreshTrophyPass(pass, pass.dataset.profile, Number(pass.dataset.trophies));
      return;
    }
    const rows = main.querySelector('#rankings-rows');
    if (rows) {
      if (!online) refreshRankings(rows);
      return;
    }
    const home = main.querySelector('.hero-records');
    const dailyTarget = main.querySelector('#daily-target');
    if (!home && !dailyTarget) return;
    const records = readScores();
    const profiles = readProfiles(records);
    const profile = activeProfile(profiles);
    if (dailyTarget) {
      const markup = paceMarkup(dailyPaceTarget(dailyDate, profile.id, records, profiles), null);
      if (dailyTarget.innerHTML !== markup) dailyTarget.innerHTML = markup;
      refreshDailyCalendar(main.querySelector('.daily-week'), records, profile.id);
      refreshDailyStart(dailyDate, profile.id, records);
      return;
    }
    home.querySelector('[data-action="sprint-scores"]').innerHTML = homeBestMarkup(records, profile.id);
    const prestige = prestigeProgress(records, profile.id);
    home.querySelector('.hero-prestige').innerHTML = homePrestigeMarkup(prestige);
    refreshTrophyPass(main.querySelector('.trophy-pass'), profile.id, prestige.trophies);
    main.querySelector('.hero-player').textContent = homePlayerLabel(profile);
    main.querySelector('[data-action="today-daily"] .card-meta').textContent = dailyCardLabel(records, profile.id, today());
    const path = main.querySelector('#home-path');
    const pathMarkup = homePathMarkup(records, profile.id);
    if (path.innerHTML !== pathMarkup) {
      const focused = path.contains(document.activeElement);
      path.innerHTML = pathMarkup;
      if (focused) path.querySelector('button').focus({ preventScroll: true });
    }
  }

  function share(withResult) {
    const sprint = withResult && result.mode === 'sprint';
    const day = sprint ? null : withResult ? result.scope : dailyDate;
    const lines = [sprint ? ui('X rush Speed Sprint · 60 seconds', 'X rush · Спринт на 60 секунд')
      : ui(`X rush Daily Challenge · ${day} UTC`, `X rush · Задание дня · ${day} UTC`)];
    if (sprint) lines.push(ui(`${formatScore(result.score)} points · ${accuracyOf(result)}% accuracy · best streak ${result.longest}. Beat my score!`,
      `Очки: ${formatScore(result.score)} · Точность: ${accuracyOf(result)}% · Лучшая серия: ${result.longest}. Попробуй побить мой рекорд!`));
    else if (withResult) lines.push(ui(`${result.correct}/${result.total} correct in ${seconds(result.elapsed)}. Beat my run!`,
      `${result.correct}/${result.total} верных за ${seconds(result.elapsed)}. Попробуй побить мой результат!`));
    if (day) lines.push(`${ui('Set code', 'Код набора')} ${challengeCode(challenge(`daily:${day}`))}`);
    const url = new URL(location.href);
    const loopback = /(^|\.)localhost$/i.test(url.hostname) || url.hostname.startsWith('127.') || url.hostname === '[::1]';
    if (!loopback && (url.protocol === 'http:' || url.protocol === 'https:')) {
      url.search = '';
      url.hash = '';
      if (day) url.searchParams.set('daily', day);
      lines.push(url.href);
    } else {
      lines.push(sprint ? ui('Open X rush and choose Start Sprint to take a turn.', 'Открой X rush и выбери «Начать спринт».')
        : ui('Paste this invite under Open a Daily invite in X rush to play the same set.', 'Чтобы сыграть, вставь сообщение в раздел «Открыть приглашение» в задании дня.'));
    }
    const message = document.querySelector('#share-message');
    document.querySelector('#share-title').textContent = sprint ? ui('Share Sprint Score', 'Поделиться результатом спринта') : ui('Share Daily Challenge', 'Поделиться заданием дня');
    message.value = lines.join('\n');
    document.querySelector('[data-action="copy-share"]').textContent = ui('Copy message', 'Скопировать сообщение');
    document.querySelector('#share-dialog').showModal();
    message.select();
  }

  async function copyShare() {
    const field = document.querySelector('#share-message');
    try {
      await navigator.clipboard.writeText(field.value);
    } catch {
      field.focus();
      field.select();
      announce(ui('Select and copy the share message.', 'Выделите и скопируйте сообщение.'));
      return;
    }
    document.querySelector('[data-action="copy-share"]').textContent = ui('Copied!', 'Скопировано!');
    announce(ui('Message copied.', 'Сообщение скопировано.'));
  }

  function useDailyInvite(field) {
    const day = field.value.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
    if (!validDate(day)) {
      field.setCustomValidity(ui('Enter a Daily invite or a valid date up to today.', 'Вставьте приглашение или укажите сегодняшнюю или прошедшую дату.'));
      field.reportValidity();
      return;
    }
    const code = field.value.match(/(?:\bSet code|Код набора)\s+(\S+)/iu)?.[1];
    if (code && code.toUpperCase() !== challengeCode(challenge(`daily:${day}`))) {
      field.setCustomValidity(ui('This invite uses a different question set. Use the same version of X rush as your friend.', 'В приглашении другой набор задач. Откройте ту же версию X rush, что и ваш друг.'));
      field.reportValidity();
      return;
    }
    const score = code && field.value.match(/^([0-9]|10)\/10 (?:correct in|верных за) (\d+)[.,](\d{2})\s*(?:s|с)\./imu);
    if (score) {
      const elapsed = Number(score[2]) * 1000 + Number(score[3]) * 10;
      if (Number.isSafeInteger(elapsed)) sharedDailyTarget = { scope: day, correct: Number(score[1]), elapsed };
    }
    selectDailyInSetup(day);
    document.querySelector('.daily-invite').open = false;
    document.querySelector('#daily-date').focus();
    const date = new Date(`${day}T00:00:00Z`);
    announce(ui(`Selected the Daily Challenge for ${archiveDate.format(date)} UTC.`, `Выбрано задание за ${russianArchiveDate.format(date)} UTC.`));
  }

  function setAnswerError(input, message = '') {
    const error = document.querySelector('#answer-error');
    error.textContent = message;
    error.hidden = !message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  function keypadPress(key) {
    const answer = document.querySelector('#answer');
    const start = answer.selectionStart;
    const end = answer.selectionEnd;
    if (key === '⌫') {
      answer.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end');
    } else if (answer.value.length - (end - start) < answer.maxLength) {
      answer.setRangeText(key, start, end, 'end');
    }
    setAnswerError(answer);
    clearGraphSelection();
    answer.focus({ preventScroll: true });
  }

  function getKeypad() {
    return keypadPreference ?? matchMedia('(pointer: coarse)').matches;
  }

  const duel = online?.duel && battle && globalThis.RushDuel?.create({
    online, main, render, icon, button, escape, formatScore, card: equippedCardMarkup,
    equation: questionExpression, answerEntry: typedAnswerControl, setAnswerError, clockText, announce, playSound, getKeypad,
    rememberAdjustment: rememberDuelAdjustment, trophyTotal: account => trophiesFor(readScores(), accountProfileId(account)), newId, ui, questionText, requestMessage,
    async syncProgress() {
      await readingAccountProgress;
      await syncAccountProgress();
    },
  });

  function openDuel() {
    stopRun();
    duel?.open();
  }

  function navigateFromRun(navigate) {
    if (duel?.visible) {
      if (!duel.atStake) {
        duel.leave(navigate);
        return;
      }
      if (leaveRunDialog.open) return;
      pendingRunNavigation = () => duel.leave(navigate);
      const description = document.querySelector('#leave-run-description');
      if (description) description.textContent = ui('Leaving after the countdown counts as a loss and can cost trophies.', 'Выход после отсчёта считается поражением и может стоить трофеев.');
      leaveRunDialog.showModal();
      return;
    }
    if (!run?.scoreKey) {
      navigate();
      return;
    }
    if (run.finishing || leaveRunDialog.open) return;
    pendingRunNavigation = navigate;
    const description = document.querySelector('#leave-run-description');
    if (description) description.textContent = run.mode === 'daily'
      ? ui('Leaving ends this attempt and discards its score and trophies. You can play again on another challenge date.', 'Выход завершит попытку. Очки и трофеи не сохранятся. Можно сыграть в задание другого дня.')
      : ui('The clock keeps running. Leaving early discards this run’s score and trophies.', 'Таймер продолжает идти. Если выйти сейчас, очки и трофеи не сохранятся.');
    leaveRunDialog.showModal();
  }

  function keepPlaying() {
    pendingRunNavigation = null;
    leaveRunDialog.close();
    const target = document.querySelector('#answer') || document.querySelector('#question-instruction');
    target?.focus({ preventScroll: true });
  }

  const actions = {
    home: () => navigateFromRun(showHome), scores: () => navigateFromRun(showScores),
    profile: () => navigateFromRun(showProfile), learn: () => navigateFromRun(showLearn),
    shop: () => navigateFromRun(loadShop),
    inbox: openInbox,
    'close-inbox': () => inboxDialog?.close(),
    'read-inbox'(control) {
      if (control.disabled) return;
      control.disabled = true;
      refreshInbox(control.dataset.id);
    },
    'buy-shop-item': buyShopItem,
    'shop-category'(control) {
      shopCategory = control.dataset.category;
      main.querySelectorAll('[data-action="shop-category"]').forEach(button => {
        const selected = button === control;
        button.setAttribute('aria-pressed', String(selected));
        main.querySelector('#' + button.getAttribute('aria-controls')).hidden = !selected;
      });
    },
    'shop-sign-in': () => showSignIn('shop'),
    'claim-trophy': claimTrophyReward,
    'open-drops': () => showDrops(),
    'charge-drop': beginDrop,
    'close-drop': () => dropDialog.close(),
    'drop-collection'(control) {
      dropDialog.close();
      collectionTab = control.dataset.type;
      showBattleCollection(activeProfile().id, { slot: null });
    },
    'preview-prestige'() {
      const records = readScores();
      const profile = activeProfile(readProfiles(records));
      showPrestigeReveal(prestigeProgress(records, profile.id).level, true);
    },
    'replay-prestige': () => showPrestigeReveal(Number(prestigeDialog.dataset.level), true),
    'close-prestige'() {
      stopPrestigeMusic();
      prestigeDialog.close();
    },
    'keep-playing': keepPlaying,
    'confirm-leave-run'() {
      if (!leaveRunDialog.open || run?.finishing) return;
      const navigate = pendingRunNavigation;
      leaveRunDialog.close();
      navigate?.();
    },
    sound() {
      sound = !sound;
      if (!sound && battlePrestigePlaying) stopPrestigeMusic();
      try { localStorage.setItem(soundKey, sound ? 'on' : 'off'); } catch { /* Optional preference. */ }
      updateSound();
      if (sound) playSound('start');
    },
    haptics() {
      haptics = !haptics;
      try { localStorage.setItem(hapticsKey, haptics ? 'on' : 'off'); } catch { /* Optional preference. */ }
      updateHaptics();
    },
    'reload-rankings': loadGlobalRankings,
    'open-sign-in': () => showSignIn(),
    'online-duel': () => navigateFromRun(openDuel),
    'duel-sign-in': () => showSignIn('online-duel'),
    'duel-join': () => duel?.join(),
    'duel-cancel': () => duel?.leave(openDuel),
    'switch-account-mode'() {
      const email = main.querySelector('#account-email').value;
      accountMode = accountMode === 'login' ? 'register' : 'login';
      const panel = main.querySelector('.account-panel');
      panel.innerHTML = accountMarkup();
      const field = panel.querySelector('#account-email');
      field.value = email;
      field.focus({ preventScroll: true });
    },
    'sprint-scores': () => showScores('sprint'), 'daily-scores': () => showScores('daily'),
    'ranked-profile': control => showRankedProfile(control.dataset.profile),
    'back-to-rankings': () => showScores(),
    'trophies-scores': () => showScores('trophies'),
    'pick-daily': control => selectDailyInSetup(control.dataset.day),
    'clear-daily-invite'() {
      sharedDailyTarget = null;
      main.querySelector('#daily-invite-target').innerHTML = '';
      document.querySelector('#daily-date').focus();
      announce(ui('Invite target cleared.', 'Цель из приглашения удалена.'));
    },
    'run-standings'(control) {
      const { mode, scope } = control.dataset;
      if (!visibleRankedModes.includes(mode)) return;
      if (mode === 'sprint') selectSprintPeriod('all');
      if (mode === 'daily' && validDate(scope)) dailyDate = scope;
      showScores(mode);
    },
    'battle-back': () => showProfile(),
    'battle-collection'(control) {
      collectionTab = ['badge', 'background', 'title'].includes(control.dataset.type) ? control.dataset.type : 'card';
      showBattleCollection(control.dataset.profile, { slot: null });
    },
    'battle-tab'(control) {
      const { type } = control.dataset;
      if (!['card', 'background', 'badge', 'title'].includes(type)) return;
      collectionTab = type;
      showBattleCollection(control.dataset.profile, { slot: null, keepPosition: true, focus: `[data-action="battle-tab"][data-type="${collectionTab}"]` });
    },
    'battle-cancel-badge'() {
      const focus = `[data-action="battle-equip"][data-item="${pendingBadge}"]:not([data-slot])`;
      pendingBadge = '';
      showBattleCollection(collectionProfileId, { keepPosition: true, focus });
    },
    'battle-edit-slot': editBattleSlot,
    'battle-prestige': replayBattlePrestige,
    'battle-equip': equipBattleItem,
    'battle-name-color'(control) {
      const { color } = control.dataset;
      if (visibleScreen?.view !== 'battle-collection' || !Object.hasOwn(battle.nameColors, color)) return;
      const id = collectionProfileId;
      const previous = readBattleLoadout(id);
      if (color !== (previous.nameColor ?? 'white')) {
        writeBattleLoadout(id, battle.editLoadout(previous, 'nameColor', color, Date.now()));
        queueAccountProgress(id);
        announce(ui(`Name color set to ${colorLabel(color)}.`, `Цвет имени: ${colorLabel(color)}.`));
      }
      showBattleCollection(id, { keepPosition: true, focus: '.battle-name-colors summary' });
    },
    sprint: () => startRanked('sprint'), daily: () => showSetup('daily'), practice: () => showSetup('practice'),
    'today-daily'() { dailyDate = today(); showSetup('daily'); },
    'retry-ranked'() {
      const { mode, scope, profileId } = result;
      const profile = readProfiles().find(candidate => candidate.id === profileId);
      if (!profile) return;
      if (mode === 'daily') dailyDate = scope;
      startRanked(mode, { profile });
    },
    'start-focus': () => start('practice', { focusSet: true }),
    'finish-practice': showPracticeResult,
    'start-tier-practice'(control) {
      const { tier, profile: id } = control.dataset;
      const practiceTier = Number(tier);
      if (!Object.hasOwn(practiceLevels, practiceTier)) return;
      const profile = id ? readProfiles().find(candidate => candidate.id === id) : undefined;
      start('practice', { practiceTier, profile });
    },
    'start-practice'(control) {
      const { skill, profile: id } = control.dataset;
      const profile = id ? readProfiles().find(candidate => candidate.id === id) : undefined;
      start('practice', { skill, profile });
    },
    'start-topic-practice'(control) {
      const { unit, topic } = control.dataset;
      const chapter = availableLesson(unit);
      if (chapter?.topics.includes(topic)) start('practice', { topic, chapter });
    },
    'preview-lesson'(control) {
      const lesson = availableLesson(control.dataset.unit);
      if (lesson) showLesson(lesson, control.dataset.example);
    },
    'guide-example': control => updateGuidedLesson('example', control.dataset.example),
    'guide-step': control => updateGuidedLesson('step', Number(control.dataset.index)),
    'guide-replay': () => updateGuidedLesson('replay'),
    'guide-next': () => updateGuidedLesson('next'),
    'guide-prev': () => updateGuidedLesson('prev'),
    'guide-restart': () => updateGuidedLesson('restart'),
    'guide-answer': control => updateGuidedLesson('answer', Number(control.dataset.index)),
    'close-lesson-celebration': () => lessonCelebration.close(),
    'start-lesson'(control) {
      const lesson = availableLesson(control.dataset.unit);
      if (lesson) start('practice', { lesson });
    },
    'start-warmup'(control) {
      const warmup = course.find(unit => unit.id === control.dataset.unit);
      if (warmup) start('practice', { warmup });
    },
    'start-review'(control) {
      const profile = readProfiles().find(candidate => candidate.id === control.dataset.profile);
      if (!profile) return;
      const queued = reviewQueue(profile.id);
      const questions = control.dataset.questions ? new Set(JSON.parse(control.dataset.questions)) : null;
      const review = (questions ? queued.filter(question => questions.has(questionKey(question))) : queued).slice(0, reviewBatchSize);
      if (review.length) start('practice', { profile, review });
      else showLearn();
    },
    choose: control => chooseAnswer(Number(control.dataset.index)),
    skip: () => submitAnswer('', true),
    'next-practice'() {
      if (run.deck && run.history.length === run.deck.length) {
        if (run.lesson) showLessonResult();
        else showPracticeResult();
        return;
      }
      run.question = getQuestion();
      run.revealed = false;
      run.hint = false;
      run.feedback = null;
      showGame();
    },
    hint(control) {
      run.hint = !run.hint;
      control.setAttribute('aria-expanded', String(run.hint));
      control.textContent = run.hint ? ui('Hide hint', 'Скрыть подсказку') : ui('Show hint', 'Показать подсказку');
      document.querySelector('#hint-text').hidden = !run.hint;
      if (run.hint) announce(questionText(run.question).hint);
    },
    'more-hint'(control) {
      const step = document.querySelector('#hint-next');
      step.hidden = !step.hidden;
      control.setAttribute('aria-expanded', String(!step.hidden));
      control.textContent = step.hidden ? ui('Show next hint', 'Следующая подсказка') : ui('Hide next hint', 'Скрыть вторую подсказку');
      if (!step.hidden) announce(questionText(run.question).nextHint);
    },
    keypad(control) {
      keypadPreference = !(run?.keypad ?? getKeypad());
      if (run) run.keypad = keypadPreference;
      try { localStorage.setItem(keypadKey, keypadPreference ? 'on' : 'off'); } catch { /* Optional preference. */ }
      control.setAttribute('aria-expanded', String(keypadPreference));
      control.textContent = keypadPreference ? ui('Hide keypad', 'Скрыть клавиатуру') : ui('Show keypad', 'Показать клавиатуру');
      document.querySelector('#keypad').hidden = !keypadPreference;
      document.querySelector('#answer').inputMode = keypadPreference ? 'none' : 'text';
    },
    key: control => keypadPress(control.dataset.key),
    'pick-point': pickGraphPoint,
    sources: () => document.querySelector('#sources').showModal(),
    'close-dialog': () => document.querySelector('#sources').close(),
    'share-day': () => share(false), 'share-result': () => share(true), 'copy-share': copyShare,
    'close-share': () => document.querySelector('#share-dialog').close(),
  };

  document.addEventListener('click', event => {
    const control = event.target.closest('[data-action]');
    if (control) actions[control.dataset.action]?.(control, event);
  });

  function submitPlayerForm(form, data) {
    if (form.isConnected === false) return;
    const profiles = readProfiles();
    const name = data.get('name');
    const wanted = newProfileName(name);
    const duplicate = profiles.find(profile => nameKey(profile.name) === nameKey(wanted));
    const current = activeProfile(profiles);
    if (form.dataset.profile !== current.id) return;
    if (!wanted || (!online?.account && duplicate && duplicate.id !== current.id)) {
      const input = form.elements.namedItem('name');
      input.setCustomValidity(!wanted ? ui(`Enter a player name with 1 to ${profileNameLimit} characters.`, `Введите имя игрока длиной от 1 до ${profileNameLimit} символов.`)
        : ui('That player name is already in use.', 'Это имя игрока уже занято.'));
      input.reportValidity();
      return;
    }
    if (wanted === current.name) {
      refreshSavedName(form, current);
      return;
    }
    if (online?.account) {
      saveAccountName(form, wanted);
      return;
    }
    const profile = { ...current, name: wanted };
    saveProfile(profile);
    refreshSavedName(form, profile);
    announce(ui('Player name saved.', 'Имя игрока сохранено.'));
  }

  document.addEventListener('submit', event => {
    const form = event.target;
    const action = form.dataset.form;
    if (!action) return;
    event.preventDefault();
    if (action === 'answer' && (!run || run.revealed || run.submitting || run.finishing || form.isConnected === false)) return;
    const data = new FormData(form);
    if (action === 'online-account') {
      submitAccount(form, data);
    } else if (action === 'duel-answer') {
      duel?.answer(form, data.get('answer').trim());
    } else if (action === 'answer') {
      const value = data.get('answer').trim();
      if (validAnswerFormat(run.question, value)) {
        submitAnswer(value);
      } else {
        const message = Array.isArray(run.question.answer) ? ui('Enter two numbers, such as -4, 2.', 'Введите два числа через запятую, например -4, 2.')
          : ui('Enter a number or a fraction, such as -3 or 1/2.', 'Введите число или дробь, например -3 или 1/2.');
        const input = form.elements.namedItem('answer');
        setAnswerError(input, message);
        input.focus();
        announce(message);
      }
    } else if (action === 'daily') {
      const day = data.get('day');
      if (validDate(day)) { dailyDate = day; startRanked('daily'); }
    } else if (action === 'daily-invite') {
      useDailyInvite(form.elements.namedItem('invite'));
    } else if (action === 'rename-profile') {
      if (!navigator.locks?.request) submitPlayerForm(form, data);
      else withStorageLock('x-rush:profiles', () => submitPlayerForm(form, data));
    }
  });

  document.addEventListener('input', event => {
    if (event.target.name === 'answer') {
      setAnswerError(event.target);
      clearGraphSelection();
    }
    if (event.target.name === 'name' || event.target.name === 'invite') event.target.setCustomValidity('');
    if (event.target.id === 'battle-player-name') {
      const heading = main.querySelector('.battle-nameplate h2');
      const name = cleanName(event.target.value) || event.target.dataset.savedName;
      heading.textContent = heading.title = name;
      heading.closest('.battle-card').setAttribute('aria-label', `${name}’s battle card`);
    }
  });

  document.addEventListener('change', event => {
    if (event.target.id === 'profile-language') {
      const selected = event.target.value;
      if (selected !== 'en' && selected !== 'ru') return;
      language = selected;
      try { localStorage.setItem(languageKey, language); } catch { /* Keep the choice for this visit. */ }
      updateLanguage();
      showProfile({ refresh: true });
      main.querySelector('#profile-language')?.focus({ preventScroll: true });
    }
    if (event.target.id === 'daily-date') selectDailyInSetup(event.target.value);
    if (event.target.id === 'ranking-date' && validDate(event.target.value)) {
      dailyDate = event.target.value;
      showScores('daily');
      document.querySelector('#ranking-date').focus();
    }
    if (event.target.id === 'ranking-period') {
      selectSprintPeriod(event.target.value);
      showScores('sprint');
      document.querySelector('#ranking-period')?.focus();
    }
  });

  document.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (!run && !event.repeat && !event.altKey && !event.metaKey && !event.ctrlKey &&
      ['ArrowLeft', 'ArrowRight'].includes(event.key) && event.target.closest?.('.guided-steps')) {
      event.preventDefault();
      updateGuidedLesson(event.key === 'ArrowRight' ? 'next' : 'prev', undefined, true);
      return;
    }
    if (run && event.repeat && event.key === 'Enter' && event.target.closest?.('.game-screen')) {
      event.preventDefault();
      return;
    }
    if (!run || run.sprintTyping || (run.mode !== 'sprint' && !run.question.choices) || run.revealed || event.repeat || event.altKey || event.metaKey || event.ctrlKey || document.querySelector('dialog[open]')) return;
    if (!/^[1-4]$/.test(event.key) || !event.target.closest?.('.question-card') || event.target.closest('input, textarea, select, [contenteditable]')) return;
    event.preventDefault();
    chooseAnswer(Number(event.key) - 1);
  });

  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const board = event.target.closest?.('.guided-board');
    guidedSwipe = board ? { id: event.pointerId, board, x: event.clientX, y: event.clientY } : undefined;
  });
  document.addEventListener('pointercancel', event => {
    if (guidedSwipe?.id === event.pointerId) guidedSwipe = undefined;
  });
  document.addEventListener('pointerup', event => {
    if (!guidedSwipe || guidedSwipe.id !== event.pointerId) return;
    const { board, x, y } = guidedSwipe;
    guidedSwipe = undefined;
    if (!board.isConnected || lessonCelebration.open) return;
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.4) updateGuidedLesson(dx < 0 ? 'next' : 'prev');
  });

  leaveRunDialog.addEventListener('cancel', event => { event.preventDefault(); keepPlaying(); });
  dropDialog?.addEventListener('close', () => {
    if (dropDialog.open) return;
    clearTimeout(dropCharge?.timer);
    dropCharge = undefined;
    dropScreen = undefined;
  });
  prestigeDialog.addEventListener('close', () => { if (!prestigeDialog.open) stopPrestigeMusic(); });
  window.addEventListener('pagehide', () => {
    if (battlePrestigePlaying) stopPrestigeMusic();
    keepTimedRun();
    if (online) syncAccountProgress(true);
  });
  window.addEventListener('storage', refreshLocalScores);
  window.addEventListener('focus', refreshDailyDate);
  if (online) {
    online.ready.then(account => {
      accountSessionChecked = true;
      refreshHomeSignIn();
      refreshInbox();
      if (!account) return;
      if (!run) useAccountProgress(account, null);
      if (visibleScreen?.view === 'shop') loadShop();
      if (visibleScreen?.view === 'battle-collection' && route.has('collection') && collectionProfileId === primaryId) {
        showBattleCollection(undefined, { keepPosition: true });
      }
      refreshAccountProgress();
      if (account && main.querySelector('#daily-start')) {
        const records = readScores();
        refreshDailyStart(dailyDate, activeProfile(readProfiles(records)).id, records);
      }
    });
    window.addEventListener('focus', () => {
      if (visibleScreen?.page === 'scores') loadGlobalRankings();
      refreshAccountProgress();
      refreshInbox();
    });
    window.addEventListener('online', () => {
      accountRetryAt = 0;
      online.refreshSession().then(account => {
        accountSessionChecked = true;
        refreshHomeSignIn();
        refreshInbox();
        if (account && !run) useAccountProgress(account, null);
        refreshAccountProgress();
        syncAccountProgress();
      }).catch(() => { /* Keep the browser copy and pending changes. */ });
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (online) syncAccountProgress(true);
    } else if (document.visibilityState === 'visible') {
      refreshDailyDate();
      refreshAccountProgress();
    }
  });

  updateLanguage();
  refreshDailyDate();
  if (resumeTimedRun()) return;
  if (!route.size && duel?.resume()) return;
  if (validDate(sharedDate)) showSetup('daily');
  else if (battle && route.has('collection')) {
    const tabs = { avatar: 'card', cards: 'card', background: 'background', backgrounds: 'background', badges: 'badge', titles: 'title' };
    collectionTab = Object.hasOwn(tabs, route.get('collection')) ? tabs[route.get('collection')] : 'card';
    showBattleCollection();
  }
  else if (route.has('learn')) {
    const lesson = availableLesson(route.get('learn'));
    if (lesson) showLesson(lesson);
    else showLearn();
  }
  else showHome(false);
})();
