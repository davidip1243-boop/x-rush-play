(() => {
  'use strict';

  const { playerId, dailyStreak, lessonBests, trophiesFor, trophiesPerPrestige } = RushProgress;

  const defaultAvatar = 'algebra-detective';
  const cards = [
    { id: defaultAvatar, name: 'Algebra Detective', rarity: 'common' },
    { id: 'raccoon-professor', name: 'Professor Raccoon', rarity: 'common' },
    { id: 'lunch-tray-knight', name: 'Lunch Tray Knight', rarity: 'common', badge: 'first-solve' },
    { id: 'pigeon-ceo', name: 'Pigeon CEO', rarity: 'rare', badge: 'high-score-setter' },
    { id: 'grandma-glitch', name: 'Grandma Glitch', rarity: 'rare', badge: 'combo-spark' },
    { id: 'orbit-mailroom', name: 'Orbit Mailroom', rarity: 'epic', badge: 'daily-ace' },
    { id: 'toaster-mage', name: 'Toaster Mage', rarity: 'epic', badge: 'three-day-run' },
    { id: 'snail-speedrunner', name: 'Snail Speedrunner', rarity: 'rare', badge: 'chapter-clear' },
    { id: 'disco-deepsea', name: 'Disco Deep Sea', rarity: 'legendary', badge: 'algebra-grad' },
    { id: 'capybara-coach', name: 'Coach Capybara', rarity: 'legendary', badge: 'first-prestige' },
    { id: 'variable-owl', name: 'Variable Owl', rarity: 'rare', price: 250 },
    { id: 'plus-gecko', name: 'Plus Gecko', rarity: 'common', price: 100 },
    { id: 'digit-alchemist', name: 'Digit Alchemist', rarity: 'epic', price: 500 },
    { id: 'orbit-magpie', name: 'Orbit Magpie', rarity: 'legendary', price: 850 },
    { id: 'matrix-monarch', name: 'Matrix Monarch', rarity: 'legendary', price: 1000 },
    { id: 'chalk-sheep', name: 'Chalk Sheep', rarity: 'common', price: 125 },
    { id: 'slope-jay', name: 'Slope Jay', rarity: 'rare', price: 375 },
    { id: 'cube-axolotl', name: 'Cube Axolotl', rarity: 'epic', price: 700 },
    { id: 'axiom-dragon', name: 'Axiom Dragon', rarity: 'legendary', price: 1000 },
  ];
  const backgrounds = [
    { id: 'after-hours-arcade', name: 'Number Line', rarity: 'common' },
    { id: 'chalkstorm', name: 'Collect Like Terms', rarity: 'common' },
    { id: 'neon-rooftops', name: 'Linear Functions', rarity: 'common', badge: 'first-solve' },
    { id: 'moonbase-cafeteria', name: 'Balanced Equations', rarity: 'rare', badge: 'high-score-setter' },
    { id: 'frozen-grid', name: 'Coordinate Plane', rarity: 'rare', badge: 'combo-spark' },
    { id: 'volcanic-glass', name: 'Powers of Two', rarity: 'epic', badge: 'daily-ace' },
    { id: 'pocket-jungle', name: 'Factor Forest', rarity: 'epic', badge: 'three-day-run' },
    { id: 'paper-comet', name: 'Parabola', rarity: 'rare', badge: 'chapter-clear' },
    { id: 'circuit-reef', name: 'Systems of Equations', rarity: 'legendary', badge: 'algebra-grad' },
    { id: 'sunset-library', name: 'Quadratic Roots', rarity: 'legendary', badge: 'first-prestige' },
    { id: 'inequality-zone', name: 'Inequality Zone', rarity: 'common', price: 150 },
    { id: 'absolute-value', name: 'Absolute Value', rarity: 'rare', price: 400 },
    { id: 'radical-runway', name: 'Radical Runway', rarity: 'rare', price: 200 },
    { id: 'cubic-current', name: 'Cubic Current', rarity: 'rare', price: 350 },
    { id: 'reciprocal-rift', name: 'Reciprocal Rift', rarity: 'epic', price: 600 },
    { id: 'discriminant-trio', name: 'Discriminant Trio', rarity: 'legendary', price: 850 },
    { id: 'quartic-valley', name: 'Quartic Valley', rarity: 'epic', price: 700 },
    { id: 'inverse-mirror', name: 'Inverse Mirror', rarity: 'legendary', price: 950 },
    { id: 'slope-station', name: 'Slope Station', rarity: 'common', price: 150 },
    { id: 'step-switch', name: 'Step Switch', rarity: 'common', price: 225 },
    { id: 'vertex-shift', name: 'Vertex Shift', rarity: 'rare', price: 325 },
    { id: 'log-lantern', name: 'Log Lantern', rarity: 'epic', price: 550 },
    { id: 'geometric-comet', name: 'Geometric Comet', rarity: 'epic', price: 725 },
    { id: 'conic-crown', name: 'Conic Crown', rarity: 'legendary', price: 950 },
  ];
  const badges = [
    { id: 'first-solve', name: 'First Solve', rarity: 'common', goal: 'Answer your first problem correctly in any mode.' },
    { id: 'high-score-setter', name: 'High Score Setter', rarity: 'rare', goal: 'Score at least 1,000 points in one Speed Sprint.' },
    { id: 'combo-spark', name: 'Combo Spark', rarity: 'rare', goal: 'Get six answers right in a row in one run.' },
    { id: 'daily-ace', name: 'Daily Ace', rarity: 'epic', goal: 'Get 10 out of 10 in a Daily Challenge.' },
    { id: 'three-day-run', name: 'Three-Day Run', rarity: 'epic', goal: 'Get at least one Daily answer right on three consecutive UTC challenge dates.' },
    { id: 'chapter-clear', name: 'Chapter Clear', rarity: 'rare', goal: 'Clear any Learning Path chapter checkpoint with four correct answers.' },
    { id: 'algebra-grad', name: 'Algebra Grad', rarity: 'legendary', goal: 'Pass the Algebra Final with at least ten correct answers.' },
    { id: 'first-prestige', name: 'First Prestige', rarity: 'legendary', goal: 'Earn 10,000 lifetime trophies across all modes.' },
  ];
  const nameColors = Object.freeze({
    white: { label: 'White', hex: '#f7f1ff' },
    gold: { label: 'Gold', hex: '#ffe09a' },
    mint: { label: 'Mint', hex: '#a1f3cc' },
    ice: { label: 'Ice blue', hex: '#a9eaff' },
    lilac: { label: 'Lilac', hex: '#d7bcff' },
    rose: { label: 'Rose', hex: '#ffb8db' },
  });
  const titles = [
    { id: 'unbroken', name: 'Unbroken', target: 3, goal: 'Hit a streak of 12 correct answers in three Speed Sprints.',
      goalRu: 'Наберите серию из 12 верных ответов в трёх спринтах.' },
    { id: 'perfect-circuit', name: 'Perfect Circuit', target: 7, goal: 'Score 10/10 on seven different Daily Challenges.',
      goalRu: 'Наберите 10 из 10 в семи разных заданиях дня.' },
    { id: 'proof-complete', name: 'Proof Complete', target: 12, goal: 'Get all 12 answers right on the Algebra Final.',
      goalRu: 'Дайте 12 верных ответов на финальном задании по алгебре.' },
    { id: 'chalk-phantom', name: 'Chalk Phantom', rarity: 'rare' },
    { id: 'glitch-in-the-grid', name: 'Glitch in the Grid', rarity: 'epic' },
    { id: 'neon-myth', name: 'Neon Myth', rarity: 'legendary' },
  ];
  const collections = { card: cards, background: backgrounds, badge: badges };
  const assets = Object.fromEntries(Object.entries(collections).map(([type, items]) =>
    [type, Object.fromEntries(items.map(item => [item.id, `assets/battle/${type === 'background' ? 'algebra-' : ''}${item.id}.${type === 'badge' ? 'png' : 'jpg'}`]))]));
  const shopItems = [...cards, ...backgrounds].filter(item => item.price);
  const dropItems = [...shopItems, ...titles.filter(title => title.rarity)];
  const dropTiers = [
    { id: 'common', label: 'Common', ms: 0, cutoff: .48, coins: 10, chance: .2 },
    { id: 'rare', label: 'Rare', ms: 800, cutoff: .80, coins: 25, chance: .32 },
    { id: 'epic', label: 'Epic', ms: 1600, cutoff: .95, coins: 50, chance: .45 },
    { id: 'legendary', label: 'Legendary', ms: 2600, cutoff: 1, coins: 250, chance: .6 },
  ];
  const dropTier = ms => dropTiers.findLast(tier => ms >= tier.ms) || dropTiers[0];

  function randomDropStop(roll = Math.random()) {
    const index = dropTiers.findIndex(tier => roll < tier.cutoff);
    const tier = dropTiers[index];
    const previousCutoff = dropTiers[index - 1]?.cutoff ?? 0;
    const start = Math.max(450, tier.ms);
    const end = dropTiers[index + 1]?.ms ?? 3200;
    const fraction = (roll - previousCutoff) / (tier.cutoff - previousCutoff);
    return start + Math.min(end - start - 1, Math.floor(fraction * (end - start)));
  }

  function rollDrop(ms, owned, random = Math.random) {
    const tier = dropTier(ms);
    const pool = dropItems.filter(item => item.rarity === tier.id && !owned.includes(item.id));
    if (pool.length && random() < tier.chance) return { rarity: tier.id, item: pool[Math.floor(random() * pool.length)].id };
    return { rarity: tier.id, coins: tier.coins };
  }

  function dropInventory(drops) {
    const owned = new Set();
    let coins = 0;
    for (const reward of Object.values(drops || {})) {
      if (reward.item) owned.add(reward.item);
      else coins += reward.coins;
    }
    return { owned: [...owned], coins };
  }
  const emptyArt = { card: '', background: '' };
  const emptyLoadout = { ...emptyArt, badges: [], updated: 0, legacyArt: emptyArt };
  const loadoutFields = ['card', 'background', 'badges', 'nameColor', 'title'];
  const badgeSlotCount = 3;
  const validBadgeSlot = index => Number.isInteger(index) && index >= 0 && index < badgeSlotCount;
  const legacyArt = loadout => loadout.legacyArt ?? { card: loadout.card, background: loadout.background };
  function fieldUpdated(loadout, field) {
    if (loadout.fieldUpdates && field === 'title') return loadout.fieldUpdates.title ?? 0;
    return loadout.fieldUpdates?.[field] ?? (loadout[field] === undefined ? 0 : loadout.updated);
  }

  function editLoadout(loadout, field, value, now) {
    const updated = Math.max(now, loadout.updated + 1);
    const fieldUpdates = Object.fromEntries(loadoutFields.map(key => [key, key === field ? updated : fieldUpdated(loadout, key)]));
    return { ...loadout, [field]: value, updated, fieldUpdates, legacyArt: legacyArt(loadout) };
  }

  function mergeLoadouts(previous, incoming) {
    if (!previous?.updated) return incoming || previous;
    if (!incoming?.updated) return previous;
    const owners = Object.fromEntries(loadoutFields.map(field => {
      const time = fieldUpdated(incoming, field) - fieldUpdated(previous, field);
      const before = JSON.stringify(previous[field] ?? null);
      const after = JSON.stringify(incoming[field] ?? null);
      const newer = time > 0 || (time === 0 && (after > before || (after === before && incoming.updated > previous.updated)));
      return [field, newer ? incoming : previous];
    }));
    if (loadoutFields.every(field => owners[field] === previous)) return previous;
    if (loadoutFields.every(field => owners[field] === incoming)) return incoming;
    const merged = Object.fromEntries(loadoutFields.map(field => [field, owners[field][field]]));
    const fieldUpdates = Object.fromEntries(loadoutFields.map(field => [field, fieldUpdated(owners[field], field)]));
    const art = { card: legacyArt(owners.card).card, background: legacyArt(owners.background).background };
    return { ...merged, fieldUpdates, legacyArt: art, updated: Math.max(previous.updated, incoming.updated) };
  }

  function canEquipArt(type, id, earned, loadout, owned = []) {
    if (type !== 'card' && type !== 'background') return false;
    if (id === '') return true;
    const item = collections[type].find(candidate => candidate.id === id);
    if (item?.price) return owned.includes(id);
    return Boolean(item && (!item.badge || earned.includes(item.badge) || legacyArt(loadout)[type] === id));
  }

  function equippedAvatar(loadout, earned, owned) {
    return loadout.card && canEquipArt('card', loadout.card, earned, loadout, owned) ? loadout.card : defaultAvatar;
  }

  function badgeSlots(loadout) {
    return Array.from({ length: badgeSlotCount }, (_, index) => loadout.badges[index] ?? null);
  }

  function assignBadge(loadout, index, badge) {
    const slots = badgeSlots(loadout);
    if (!validBadgeSlot(index) || (badge !== null && !Object.hasOwn(assets.badge, badge))) return slots;
    const previous = badge === null ? -1 : slots.indexOf(badge);
    if (previous >= 0 && previous !== index) slots[previous] = slots[index];
    slots[index] = badge;
    return slots;
  }

  function earnedBadges(records, profileId, today) {
    const history = records.filter(record => playerId(record) === profileId && !record.trophyTopUp);
    const lessons = lessonBests(history, profileId);
    const criteria = [
      history.some(record => record.correct > 0),
      history.some(record => record.mode === 'sprint' && record.score >= 1000),
      history.some(record => record.longest >= 6),
      history.some(record => record.mode === 'daily' && record.correct >= 10),
      dailyStreak(history, profileId, today).longest >= 3,
      [...lessons].some(([chapter, best]) => chapter !== 'algebra-final' && best >= 4),
      lessons.get('algebra-final') >= 10,
      trophiesFor(records, profileId) >= trophiesPerPrestige,
    ];
    return badges.filter((_, index) => criteria[index]).map(({ id }) => id);
  }

  function titleProgress(records, profileId) {
    let sprints = 0;
    let finalBest = 0;
    const days = new Set();
    for (const record of records) {
      if (playerId(record) !== profileId || record.trophyTopUp) continue;
      if (record.mode === 'sprint' && record.longest >= 12) sprints++;
      if (record.mode === 'daily' && record.correct === 10 && (record.total ?? 10) === 10
        && /^\d{4}-\d{2}-\d{2}$/.test(record.scope)) days.add(record.scope);
      if (record.mode === 'practice' && record.lessonId === 'algebra-final' && record.lessonComplete
        && Number.isSafeInteger(record.correct)) finalBest = Math.max(finalBest, record.correct);
    }
    return { unbroken: sprints, 'perfect-circuit': days.size, 'proof-complete': finalBest };
  }

  function canEquipTitle(id, progress, owned) {
    if (id === '') return true;
    const title = titles.find(item => item.id === id);
    return Boolean(title && (title.target ? progress[id] >= title.target : owned.includes(id)));
  }

  function equippedTitle(loadout, records, profileId, owned) {
    return loadout.title && canEquipTitle(loadout.title, titleProgress(records, profileId), owned) ? loadout.title : '';
  }

  function validLoadout(loadout) {
    return Boolean(loadout && Number.isSafeInteger(loadout.updated) && loadout.updated >= 0
      && (loadout.card === '' || Object.hasOwn(assets.card, loadout.card))
      && (loadout.background === '' || Object.hasOwn(assets.background, loadout.background))
      && (loadout.nameColor === undefined || (typeof loadout.nameColor === 'string' && Object.hasOwn(nameColors, loadout.nameColor)))
      && (loadout.title === undefined || loadout.title === '' || titles.some(item => item.id === loadout.title))
      && (loadout.fieldUpdates === undefined || (loadout.fieldUpdates && loadoutFields.every(field =>
        (field === 'title' && loadout.fieldUpdates[field] === undefined)
        || (Number.isSafeInteger(loadout.fieldUpdates[field]) && loadout.fieldUpdates[field] >= 0 && loadout.fieldUpdates[field] <= loadout.updated))))
      && (loadout.legacyArt === undefined || (loadout.legacyArt && ['card', 'background'].every(type =>
        typeof loadout.legacyArt[type] === 'string' && (loadout.legacyArt[type] === '' || Object.hasOwn(assets[type], loadout.legacyArt[type])))))
      && Array.isArray(loadout.badges) && loadout.badges.length <= badgeSlotCount
      && loadout.badges.every(id => id === null || (typeof id === 'string' && Object.hasOwn(assets.badge, id)))
      && new Set(loadout.badges.filter(Boolean)).size === loadout.badges.filter(Boolean).length);
  }

  globalThis.RushBattle = { cards, backgrounds, badges, titles, assets, shopItems, dropItems, dropTiers, dropTier, randomDropStop, rollDrop, dropInventory, nameColors, emptyLoadout, validLoadout, editLoadout, mergeLoadouts, earnedBadges, badgeSlots, assignBadge, validBadgeSlot, canEquipArt, legacyArt, defaultAvatar, equippedAvatar, titleProgress, canEquipTitle, equippedTitle };
})();
