(() => {
  'use strict';

  const primaryId = 'local-player';
  const primaryProfile = { id: primaryId, name: 'You' };
  const trophyRates = { Foundation: 40, Core: 80, Advanced: 140 };
  const practiceStreak = { threshold: 3, bonusStep: 20, maxBonus: 80 };
  const trophiesPerPrestige = 10000;
  const dailyCoinReward = 10;
  const trophyPassCoinReward = 250;
  const originalPassLength = 30;
  const trophyPassMilestones = Object.freeze(Array.from({ length: 200 }, (_, index) => {
    if (index < originalPassLength) return (index + 1) * (50 + 10 * index);
    const newMilestones = index + 1 - originalPassLength;
    return 10200 + newMilestones * (1300 + 5 * (newMilestones - 1)) / 2;
  }));
  const validTrophyMilestone = milestone => Number.isInteger(milestone) && milestone >= 1 && milestone <= trophyPassMilestones.length;
  // Keep the original reward types so existing claims and coin balances still count.
  const isDropMilestone = milestone => validTrophyMilestone(milestone)
    && (milestone <= originalPassLength ? milestone % 4 === 2 : milestone % 2 === 1);
  const trophyPassPayout = milestone => isDropMilestone(milestone) ? 0 : [10, 25, 50][(milestone - 1) % 3];
  const trophyPassCoins = (claims, newClaims) => {
    const updated = new Set(newClaims);
    return claims.reduce((total, milestone) => total + (updated.has(milestone) ? trophyPassPayout(milestone) : trophyPassCoinReward), 0);
  };

  function mergeTrophyClaims(...lists) {
    return [...new Set(lists.flatMap(list => Array.isArray(list) ? list.filter(validTrophyMilestone) : []))]
      .sort((a, b) => a - b);
  }

  function trophyPassTarget(trophies, claims) {
    const claimed = new Set(claims);
    const earned = trophyPassMilestones.findIndex((goal, index) => goal <= trophies && !claimed.has(index + 1));
    if (earned !== -1) return earned + 1;
    const locked = trophyPassMilestones.findIndex((goal, index) => goal > trophies && !claimed.has(index + 1));
    return locked === -1 ? trophyPassMilestones.length : locked + 1;
  }
  const nameKey = name => String(name || '').normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
  const normalizeName = name => String(name || '').trim().replace(/\s+/gu, ' ');
  const cleanName = name => normalizeName(name).slice(0, 20);
  const profileNameLimit = 16;
  const newProfileName = name => {
    const normalized = typeof name === 'string' ? normalizeName(name) : '';
    return normalized.length <= profileNameLimit ? normalized : '';
  };

  function playerId(record) {
    if (record.profileId) return record.profileId;
    if (record.mode !== 'duel') return primaryId;
    const name = nameKey(record.name);
    return !name || name === 'you' || name === 'player 1' ? primaryId : `legacy-duel:${name}`;
  }

  function profileList(records, saved) {
    const profiles = new Map([[primaryId, primaryProfile]]);
    for (const record of records) {
      const id = playerId(record);
      if (!profiles.has(id) && record.name) profiles.set(id, { id, name: cleanName(record.name) });
    }
    for (const profile of saved) profiles.set(profile.id, profile);
    return [...profiles.values()];
  }

  function bestPerPlayer(sortedRecords) {
    const seen = new Set();
    return sortedRecords.filter(record => {
      const id = playerId(record);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }

  function rankedPlayers(sortedRecords, compare) {
    let rank = 1;
    const best = bestPerPlayer(sortedRecords);
    return best.map((record, index) => {
      if (index && compare(record, best[index - 1])) rank = index + 1;
      return { record, id: playerId(record), rank };
    });
  }

  function trophyStandings(players) {
    let rank = 1;
    const sorted = [...players].sort((a, b) => b.trophies - a.trophies || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
    return sorted.map((player, index) => {
      if (index && player.trophies !== sorted[index - 1].trophies) rank = index + 1;
      return { ...player, rank };
    });
  }

  const answerSpamWindow = 1_000;
  const sprintAnswerLimit = 200;
  function countsTowardProgress(record) {
    if (record.mode !== 'sprint') return true;
    const total = record.total ?? record.correct ?? 0;
    return Number.isSafeInteger(total) && total >= (record.correct || 0) && total <= sprintAnswerLimit;
  }

  function sprintNeedsTyping(samples, choice) {
    const same = samples.filter(sample => sample.choice === choice);
    return same.length >= 5 && same.filter(sample => !sample.correct).length >= 3;
  }
  const answerAttempt = (value, choice, at) => ({
    value: String(value).trim().replace(/\s+/g, ' ').replaceAll('−', '-').toLowerCase(), choice, at,
  });
  const recentAnswers = (attempts, at) => attempts.filter(attempt => at - attempt.at < answerSpamWindow);
  function repeatsAnswer(attempts, answer) {
    return attempts.filter(attempt => attempt.value === answer.value).length >= 3
      || (answer.choice !== undefined && attempts.filter(attempt => attempt.choice === answer.choice).length >= 3);
  }

  function dailyStreak(records, id, today) {
    const dayMs = 86_400_000;
    const currentDay = Date.parse(`${today}T00:00:00Z`) / dayMs;
    const played = new Set();
    for (const record of records) {
      const { scope } = record;
      if (record.mode !== 'daily' || playerId(record) !== id || !(record.correct > 0)
        || !/^\d{4}-\d{2}-\d{2}$/.test(scope) || scope > today) continue;
      const date = new Date(`${scope}T00:00:00Z`);
      const day = date.getTime() / dayMs;
      if (Number.isInteger(day) && date.toISOString().slice(0, 10) === scope) played.add(day);
    }
    let previous = -Infinity;
    let streak = 0;
    let longest = 0;
    for (const day of [...played].sort((a, b) => a - b)) {
      streak = day === previous + 1 ? streak + 1 : 1;
      longest = Math.max(longest, streak);
      previous = day;
    }
    return { current: previous >= currentDay - 1 ? streak : 0, longest };
  }

  function runSplits(history) {
    let correct = 0;
    let elapsed = 0;
    const splits = [];
    for (const entry of history) {
      if (!Number.isFinite(entry.elapsed) || entry.elapsed < elapsed) return [];
      elapsed = entry.elapsed;
      if (entry.type === 'correct') correct++;
      splits.push({ correct, elapsed });
    }
    return splits;
  }

  function splitDurations(splits) {
    if (!Array.isArray(splits)) return [];
    let previous = 0;
    const durations = [];
    for (const split of splits) {
      if (!Number.isFinite(split?.elapsed) || split.elapsed < previous) return [];
      durations.push(split.elapsed - previous);
      previous = split.elapsed;
    }
    return durations;
  }

  function comparePace(current, target) {
    if (!Number.isSafeInteger(current?.correct) || !Number.isSafeInteger(target?.correct)
      || !Number.isFinite(current.elapsed) || !Number.isFinite(target.elapsed)) return null;
    const correct = current.correct - target.correct;
    if (correct) return { state: correct > 0 ? 'ahead' : 'behind', amount: Math.abs(correct), unit: 'correct' };
    const time = target.elapsed - current.elapsed;
    if (time) return { state: time > 0 ? 'ahead' : 'behind', amount: Math.abs(time), unit: 'time' };
    return { state: 'tied', amount: 0 };
  }

  function awardedTrophies(record) {
    if (!countsTowardProgress(record)) return 0;
    if (record.mode === 'onlineDuel' && Number.isSafeInteger(record.trophies)) return record.trophies;
    if (Number.isSafeInteger(record.trophies) && record.trophies >= 0) return record.trophies;
    return Number.isSafeInteger(record.correct) && record.correct > 0 ? record.correct * 100 : 0;
  }

  const trophyOwner = record => record.profileId || primaryId;

  function trophiesFor(records, id) {
    return Math.max(0, records.reduce((sum, record) => trophyOwner(record) === id ? sum + awardedTrophies(record) : sum, 0));
  }

  function trophiesByPlayer(records) {
    const totals = new Map();
    for (const record of records) {
      const owner = trophyOwner(record);
      totals.set(owner, (totals.get(owner) || 0) + awardedTrophies(record));
    }
    for (const [id, trophies] of totals) if (trophies < 0) totals.set(id, 0);
    return totals;
  }

  function profileActivity(history, duelGames = 0) {
    let solved = 0, streak = 0, games = duelGames, ranked = duelGames;
    for (const record of history) {
      if (record.trophyTopUp || record.mode === 'onlineDuel' || !countsTowardProgress(record)) continue;
      games++;
      if (record.mode === 'sprint' || record.mode === 'daily') ranked++;
      if (Number.isSafeInteger(record.correct)) solved += record.correct;
      if (Number.isSafeInteger(record.longest)) streak = Math.max(streak, record.longest);
    }
    return { solved, streak, games, ranked };
  }

  function prestigeStats(trophies) {
    const progress = trophies % trophiesPerPrestige;
    return {
      trophies, progress,
      level: Math.floor(trophies / trophiesPerPrestige),
      remaining: trophiesPerPrestige - progress,
    };
  }

  function practiceBonus(streak) {
    return Math.min(practiceStreak.maxBonus, Math.floor(streak / practiceStreak.threshold) * practiceStreak.bonusStep);
  }

  function trophyReward(level, mode, streak = 0) {
    const rankedRate = trophyRates[level];
    if (mode !== 'practice') return rankedRate;
    return rankedRate * (100 + practiceBonus(streak)) / 200;
  }

  function trophyBreakdown(history) {
    const counts = new Map();
    let streakBonus = 0;
    for (const { question, type, practiceTrophies } of history) {
      if (type !== 'correct' || !Object.hasOwn(trophyRates, question.level)) continue;
      const { level } = question;
      const practiceRate = trophyReward(level, 'practice');
      const practice = Number.isSafeInteger(practiceTrophies) && practiceTrophies >= practiceRate;
      const rate = practice ? practiceRate : trophyRates[level];
      const key = level + ' ' + rate;
      counts.set(key, (counts.get(key) || 0) + 1);
      if (practice) streakBonus += practiceTrophies - rate;
    }
    const tiers = Object.keys(trophyRates).flatMap(level => [trophyRates[level], trophyReward(level, 'practice')].flatMap(rate => {
      const count = counts.get(level + ' ' + rate);
      return count ? [{ level, count, rate, trophies: count * rate }] : [];
    }));
    return { tiers, streakBonus };
  }

  function collectSkills(records) {
    const totals = new Map();
    for (const record of records) {
      for (const [skill, stats] of Object.entries(record.skillStats || {})) {
        if (!Number.isSafeInteger(stats?.correct) || !Number.isSafeInteger(stats.tried) || stats.correct < 0 || stats.tried < stats.correct) continue;
        const total = totals.get(skill) || { correct: 0, tried: 0 };
        total.correct += stats.correct;
        total.tried += stats.tried;
        totals.set(skill, total);
      }
    }
    return totals;
  }

  function focusSkills(knownSkills, records, id, queued) {
    const known = new Set(knownSkills);
    const recent = records.filter(record => playerId(record) === id && record.skillStats)
      .sort((a, b) => (b.updated || b.created || 0) - (a.updated || a.created || 0))
      .slice(0, 8);
    const missed = [...collectSkills(recent)]
      .filter(([, stats]) => stats.tried > stats.correct)
      .sort(([, a], [, b]) => a.correct / a.tried - b.correct / b.tried || b.tried - a.tried)
      .map(([skill]) => skill);
    const pending = [...queued].reverse().map(question => question.skill);
    const choices = [...pending, ...missed, 'basics', 'equations', 'functions', ...knownSkills];
    return [...new Set(choices.filter(skill => known.has(skill)))].slice(0, 3);
  }

  function lessonBests(records, id) {
    const bests = new Map();
    for (const record of records) {
      if (record.profileId === id && record.lessonComplete && Number.isSafeInteger(record.correct)) {
        bests.set(record.lessonId, Math.max(bests.get(record.lessonId) || 0, record.correct));
      }
    }
    return bests;
  }

  function unfinishedCheckpoint(records, id, lesson) {
    const attempts = records.filter(record => record.profileId === id && record.lessonId === lesson.id)
      .sort((a, b) => (b.updated || 0) - (a.updated || 0) || Number(Boolean(b.lessonComplete)) - Number(Boolean(a.lessonComplete)));
    const latest = attempts.find(record => record.lessonComplete || (record.checkpoint?.deck?.length === (lesson.questionCount || 5)
      && record.checkpoint?.history?.length > 0 && record.checkpoint.history.length < record.checkpoint.deck.length
      && typeof record.practiceKey === 'string'));
    return latest?.lessonComplete ? undefined : latest;
  }

  const questionKey = question => `${question.instruction}\n${question.expression}`;

  function reviewAfter(queued, history) {
    const pending = new Map(queued.map(question => [questionKey(question), question]));
    for (const { question, type } of history) {
      const key = questionKey(question);
      pending.delete(key);
      if (type !== 'correct') pending.set(key, question);
    }
    return [...pending.values()].slice(-12);
  }

  function validProgressSave(save) {
    const object = value => value && typeof value === 'object' && !Array.isArray(value);
    const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
    const question = value => object(value) && typeof value.instruction === 'string' && typeof value.expression === 'string'
      && Object.hasOwn(trophyRates, value.level) && typeof value.name === 'string' && typeof value.skill === 'string'
      && (value.choices === undefined || Array.isArray(value.choices));
    const validStats = value => value === undefined || (object(value) && Object.values(value).every(stat =>
      object(stat) && nonnegative(stat.correct) && nonnegative(stat.tried) && stat.correct <= stat.tried));
    const validCheckpoint = value => value === undefined || (object(value) && Array.isArray(value.deck) && value.deck.every(question)
      && Array.isArray(value.history) && value.history.every(entry =>
        object(entry) && question(entry.question) && ['correct', 'wrong', 'skipped'].includes(entry.type)));
    if (!object(save) || save.version !== 1 || typeof save.source !== 'string' || !/^[\w-]{12,64}$/.test(save.source)
      || !object(save.profile) || typeof save.profile.id !== 'string' || !save.profile.id || typeof save.profile.name !== 'string'
      || cleanName(save.profile.name) !== save.profile.name || !save.profile.name || !Array.isArray(save.records)
      || (save.trophyClaims !== undefined && (!Array.isArray(save.trophyClaims)
        || save.trophyClaims.length !== mergeTrophyClaims(save.trophyClaims).length))
      || (save.trophyRewardClaims !== undefined && (!Array.isArray(save.trophyRewardClaims)
        || save.trophyRewardClaims.length !== mergeTrophyClaims(save.trophyRewardClaims).length
        || save.trophyRewardClaims.some(milestone => !save.trophyClaims?.includes(milestone))))
      || (save.battle !== undefined && !globalThis.RushBattle?.validLoadout(save.battle))
      || !Array.isArray(save.review) || save.review.length > 12 || !save.review.every(question)
      || (save.reviewUpdated !== undefined && !nonnegative(save.reviewUpdated))
      || (save.examples !== undefined && (!Array.isArray(save.examples) || save.examples.length > 6 ||
        !save.examples.every(pair => Array.isArray(pair) && typeof pair[0] === 'string' && /^[a-z]+$/.test(pair[0]) && object(pair[1]) && nonnegative(pair[1].updated))))
      || !Array.isArray(save.daily) || !save.daily.every(date => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))) return false;
    const seen = new Set();
    return save.records.every(pair => {
      if (!Array.isArray(pair) || pair.length !== 2) return false;
      const [key, record] = pair;
      if (typeof key !== 'string' || !key.startsWith('x-rush:score:') || key.length > 400 || seen.has(key) || !object(record)) return false;
      seen.add(key);
      return ['sprint', 'daily', 'duel', 'practice'].includes(record.mode) && playerId(record) === save.profile.id
        && nonnegative(record.correct) && Number.isFinite(record.score)
        && (record.trophies === undefined || nonnegative(record.trophies)) && validStats(record.skillStats) && validCheckpoint(record.checkpoint);
    });
  }

  function advancesProgress(candidate, previous) {
    if (!previous) return true;
    if (candidate.mode === 'practice' && previous.mode === 'practice' &&
      Number.isSafeInteger(candidate.total) && Number.isSafeInteger(previous.total) && candidate.total !== previous.total) {
      return candidate.total > previous.total;
    }
    return (candidate.updated || 0) > (previous.updated || 0);
  }

  globalThis.RushProgress = { primaryId, trophyRates, trophiesPerPrestige, practiceStreak, practiceBonus, trophyReward, nameKey, cleanName, playerId, profileList, bestPerPlayer, rankedPlayers, dailyStreak, runSplits, splitDurations, comparePace, trophiesFor, trophiesByPlayer, prestigeStats, trophyBreakdown, collectSkills, focusSkills, lessonBests, unfinishedCheckpoint, questionKey, reviewAfter, validProgressSave, advancesProgress };
  Object.assign(globalThis.RushProgress, { profileNameLimit, newProfileName, trophyStandings, profileActivity, sprintAnswerLimit, countsTowardProgress, sprintNeedsTyping, answerSpamWindow, answerAttempt, recentAnswers, repeatsAnswer, trophyPassMilestones, trophyPassCoinReward, mergeTrophyClaims, trophyPassTarget, isDropMilestone, trophyPassPayout, trophyPassCoins, dailyCoinReward });
})();
