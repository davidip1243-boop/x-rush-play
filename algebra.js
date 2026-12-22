(() => {
  'use strict';

  const minus = '−';
  const signed = value => String(value).replace('-', minus);
  const term = (coefficient, variable) => coefficient === 1 ? variable : coefficient === -1 ? `${minus}${variable}` : `${signed(coefficient)}${variable}`;
  const add = (value, variable = '') => {
    if (!value) return '';
    const magnitude = variable ? term(Math.abs(value), variable) : Math.abs(value);
    return ` ${value < 0 ? minus : '+'} ${magnitude}`;
  };
  const linear = (coefficient, constant, variable = 'x') => coefficient ? `${term(coefficient, variable)}${add(constant)}` : signed(constant);
  const gcd = (a, b) => b === 0 ? Math.abs(a) : gcd(b, a % b);
  const fraction = (numerator, denominator) => {
    const divisor = gcd(numerator, denominator) * Math.sign(denominator);
    const top = numerator / divisor;
    const bottom = denominator / divisor;
    return bottom === 1 ? signed(top) : `${signed(top)}/${bottom}`;
  };

  const skills = [
    { id: 'basics', name: 'Foundations', description: 'Substitution & one-step equations' },
    { id: 'expressions', name: 'Expressions', description: 'Like terms & distribution' },
    { id: 'equations', name: 'Linear equations', description: 'Two steps & variables on both sides' },
    { id: 'functions', name: 'Functions', description: 'Input, output & intercepts' },
    { id: 'powers', name: 'Powers', description: 'Exponents & monomials' },
    { id: 'polynomials', name: 'Polynomials', description: 'Combining terms & multiplying binomials' },
    { id: 'identities', name: 'Factoring identities', description: 'Perfect squares & difference of squares' },
    { id: 'systems', name: 'Systems of equations', description: 'Elimination, substitution & word problems' },
    { id: 'advanced', name: 'Algebra 1 mix', description: 'Inequalities, slope, systems & quadratics' },
  ];

  function hashText(text) {
    let state = 2166136261;
    for (const character of text) state = Math.imul(state ^ character.charCodeAt(0), 16777619) >>> 0;
    return state;
  }

  function seededRandom(seed) {
    let state = hashText(seed);
    return () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = Math.imul(state ^ (state >>> 15), state | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(items, random) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const target = Math.floor(random() * (index + 1));
      [result[index], result[target]] = [result[target], result[index]];
    }
    return result;
  }

  function rational(input) {
    const text = String(input).trim().replace(/[−–]/g, '-');
    const value = text.replace(/^\(([^()]*)\)$/, '$1').trim()
      .replace(/^([+-]?)([¼½¾⅐-⅞])$/, (_, sign, fraction) => sign + fraction.normalize('NFKC'))
      .replace(/(\d)\s*([¼½¾⅐-⅞])$/, (_, digit, fraction) => `${digit} ${fraction.normalize('NFKC')}`)
      .replace(/\s*[/⁄∕]\s*/g, '/');
    if (value.length > 32) return null;
    const mixed = value.match(/^([+-]?)(\d+)\s+(\d+)\/(\d+)$/);
    if (mixed) {
      const [, sign, whole, part, denominator] = mixed;
      const [wholeNumber, top, bottom] = [whole, part, denominator].map(BigInt);
      if (bottom === 0n || top >= bottom) return null;
      const numerator = wholeNumber * bottom + top;
      return [sign === '-' ? -numerator : numerator, bottom];
    }
    if (/^[+-]?\d+\/[+-]?\d+$/.test(value)) {
      const [top, bottom] = value.split('/').map(BigInt);
      return bottom === 0n ? null : [top, bottom];
    }
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;
    const [whole, decimal = ''] = value.split('.');
    return [BigInt(`${whole}${decimal}`), 10n ** BigInt(decimal.length)];
  }

  function equivalent(input, answer) {
    const left = rational(input);
    const right = rational(answer);
    return Boolean(left && right && left[0] * right[1] === right[0] * left[1]);
  }

  const answerLabels = { Intercepts: 'y', 'Direct proportionality': 'y', 'Model a linear equation': 'r', 'Parallel line intercept': 'y' };
  const slopeTopics = new Set(['Slope', 'Read a graph', 'Slope from an equation']);

  function answerParts(question, input) {
    const cleaned = String(input).trim();
    if (!Array.isArray(question.answer)) {
      const assignment = cleaned.match(/^([a-z])\s*=\s*(.+)$/i);
      const label = answerLabels[question.name] || 'x';
      const enteredLabel = assignment?.[1].toLowerCase();
      return [enteredLabel === label || (enteredLabel === 'm' && slopeTopics.has(question.name)) ? assignment[2] : cleaned];
    }
    const body = /^\([^()]*\)$|^\[[^\[\]]*\]$|^\{[^{}]*\}$/.test(cleaned) ? cleaned.slice(1, -1) : cleaned;
    const delimited = body.split(/[,;]|\band\b/i).map(part => part.trim());
    const parts = delimited.length === 1 ? body.replace(/\s*([=/⁄∕])\s*/g, '$1').trim().split(/\s+/) : delimited;
    if (parts.length !== 2) return [];
    if (question.unordered) return parts.map(part => part.replace(/^x\s*=\s*/i, ''));
    if (/^y\s*=/i.test(parts[0]) && /^x\s*=/i.test(parts[1])) parts.reverse();
    return [parts[0].replace(/^x\s*=\s*/i, ''), parts[1].replace(/^y\s*=\s*/i, '')];
  }

  function validAnswerFormat(question, input) {
    if (question.choices) return question.choices.includes(input);
    const parts = answerParts(question, input);
    return parts.length > 0 && parts.every(part => rational(part) !== null);
  }

  function matches(question, input) {
    if (question.choices) return input === question.answer;
    const parts = answerParts(question, input);
    if (!Array.isArray(question.answer)) return equivalent(parts[0], question.answer);
    if (!parts.length) return false;
    const [first, second] = question.answer;
    return (equivalent(parts[0], first) && equivalent(parts[1], second)) ||
      Boolean(question.unordered && equivalent(parts[0], second) && equivalent(parts[1], first));
  }

  const systemWeights = new Map([
    ['Systems of equations', [[1, 1], [1, -1]]],
    ['Substitute in a system', [[-1, 1], [2, 1]]],
    ['Scale and eliminate', [[1, 1], [3, 2]]],
    ['Model a word problem', [[1, 1], [2, 3]]],
  ]);

  function systemMistakeTip(question, parts) {
    const lines = question.name === 'Intersect two lines' ? question.graph?.lines : null;
    const graph = Array.isArray(lines) && lines.length === 2;
    const weights = graph ? lines.map(({ slope }) => [-slope, 1]) : systemWeights.get(question.name);
    if (!weights || !question.answer.every(Number.isSafeInteger) || !weights.flat().every(Number.isSafeInteger)) return null;
    const [first, second] = parts.map(rational);
    if (!first || !second) return null;
    const [x, y] = question.answer;
    const [xTop, xBottom] = first;
    const [yTop, yBottom] = second;
    const dx = (xTop - BigInt(x) * xBottom) * yBottom;
    const dy = (yTop - BigInt(y) * yBottom) * xBottom;
    const [firstWorks, secondWorks] = weights.map(([a, b]) => BigInt(a) * dx + BigInt(b) * dy === 0n);
    if (firstWorks === secondWorks) return null;
    const [works, check] = firstWorks ? ['first', 'second'] : ['second', 'first'];
    if (graph) {
      const [on, other] = firstWorks ? ['solid', 'dashed'] : ['dashed', 'solid'];
      return `That point is on the ${on} line. Look for the point it shares with the ${other} line.`;
    }
    return `Your pair satisfies the ${works} equation. Substitute both values into the ${check} equation too.`;
  }

  function mistakeTip(question, input) {
    if (matches(question, input)) return null;
    if (question.choices) {
      if (question.choiceTips && Object.hasOwn(question.choiceTips, input)) return question.choiceTips[input];
      if (question.commonError?.value === input) return question.commonError.note;
      if (question.name === 'Linear inequalities') {
        const sign = String(input).match(/[<>≤≥]/)?.[0];
        if (sign === '≤' || sign === '≥') return 'The boundary value is excluded. Keep the inequality strict.';
        if (sign) return 'Dividing by a negative number reverses the inequality sign.';
      }
      if (question.name === 'Square a binomial' && !/x(?:\s|$)/.test(input)) {
        return 'Squaring the binomial produces two cross terms. Combine them to get the middle term.';
      }
      return null;
    }

    const parts = answerParts(question, input);
    if (Array.isArray(question.answer)) {
      const [x, y] = question.answer;
      if (!question.unordered && equivalent(parts[0], y) && equivalent(parts[1], x)) {
        return 'You found both values. Enter the first variable’s value before the second.';
      }
      return systemMistakeTip(question, parts);
    }

    const given = rational(parts[0]);
    const expected = rational(question.answer);
    if (!given || !expected) return null;
    if (question.commonError && equivalent(parts[0], question.commonError.value)) return question.commonError.note;
    const [givenTop, givenBottom] = given;
    const [expectedTop, expectedBottom] = expected;
    if (givenTop * expectedBottom === -expectedTop * givenBottom) {
      return 'You have the right magnitude. Check whether the sign should be positive or negative.';
    }
    if (slopeTopics.has(question.name) && expectedTop !== 0n && givenTop * expectedTop === givenBottom * expectedBottom) {
      return 'Your answer is the reciprocal. Divide the vertical change by the horizontal change.';
    }
    return null;
  }

  const trialValues = Array.from({ length: 25 }, (_, index) => index - 12);
  const sameSolutions = (predicate, expected) => {
    const found = trialValues.filter(predicate);
    return found.length === expected.length && expected.every(value => found.includes(value));
  };

  function choose(options, predicate, random) {
    const distinct = [...new Set(options)];
    const correct = distinct.filter(predicate);
    return { choices: shuffle(distinct, random), answer: correct[0], valid: distinct.length === 4 && correct.length === 1 };
  }

  const templates = [
    { tier: 0, skill: 'basics', name: 'Substitution', build(n) {
      const x = n(-3, 3), a = n(2, 4), b = n(-4, 4), answer = a * x + b;
      return { instruction: `Evaluate when x = ${signed(x)}.`, expression: linear(a, b), answer,
        hint: `Replace x with ${signed(x)}, then multiply first.`,
        explanation: `${a} × (${signed(x)})${add(b)} = ${signed(answer)}.`, valid: Math.abs(answer) <= 12 };
    } },
    { tier: 0, skill: 'basics', name: 'One-step equations', build(n) {
      const x = n(-10, 10), a = n(2, 7), b = n(1, 12) * (n(0, 1) ? 1 : -1), multiplication = n(0, 1);
      const result = multiplication ? a * x : x + b;
      return { instruction: 'Solve for x.', expression: `${multiplication ? term(a, 'x') : linear(1, b)} = ${signed(result)}`, answer: x,
        hint: multiplication ? `Divide both sides by ${a}.` : `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} on both sides.`,
        explanation: `${multiplication ? `Divide both sides by ${a}` : `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} on both sides`} to get x = ${signed(x)}.`,
        valid: sameSolutions(value => (multiplication ? a * value : value + b) === result, [x]) };
    } },
    { tier: 1, skill: 'expressions', name: 'Like terms', build(n, random) {
      const a = n(2, 6), b = n(2, 5) * (n(0, 1) ? 1 : -1), c = n(1, 7), sum = a + b;
      return { instruction: 'Select the equivalent expression.', expression: `${linear(a, c)}${add(b, 'x')}`,
        ...choose([linear(sum, c), linear(sum + 1, c), linear(sum, -c), linear(sum - 2, c)], option => option === linear(a + b, c), random),
        hint: 'Add the coefficients of the x terms. Keep the constant.',
        explanation: `${a} + (${signed(b)}) = ${signed(sum)}, so the expression becomes ${linear(sum, c)}.` };
    } },
    { tier: 1, skill: 'expressions', name: 'Distributive property', build(n, random) {
      const a = n(2, 5), b = n(1, 5) * (n(0, 1) ? 1 : -1), constant = a * b;
      return { instruction: 'Expand the expression.', expression: `${a}(${linear(1, b)})`,
        ...choose([linear(a, constant), linear(a, b), linear(a, -constant), linear(1, constant)], option => option === linear(a, b * a), random),
        hint: `Multiply both terms inside the parentheses by ${a}.`,
        explanation: `${a} × x gives ${term(a, 'x')} and ${a} × (${signed(b)}) gives ${signed(constant)}. The result is ${linear(a, constant)}.` };
    } },
    { tier: 1, skill: 'equations', name: 'Two-step equations', build(n) {
      const x = n(-9, 9), a = n(2, 6), b = n(2, 9) * (n(0, 1) ? 1 : -1), result = a * x + b;
      const move = `${b > 0 ? 'Subtract' : 'Add'} ${Math.abs(b)} on both sides`;
      return { instruction: 'Solve for x.', expression: `${linear(a, b)} = ${signed(result)}`, answer: x,
        hint: `${move} first.`, explanation: `${move} to get ${term(a, 'x')} = ${signed(a * x)}. Divide by ${a} to get x = ${signed(x)}.`,
        valid: sameSolutions(value => a * value + b === result, [x]) };
    } },
    { tier: 1, skill: 'equations', name: 'Variables on both sides', build(n) {
      const x = n(-8, 8), a = n(3, 7), b = n(1, a - 1), c = n(-8, 8), d = (a - b) * x + c;
      return { instruction: 'Solve for x.', expression: `${linear(a, c)} = ${linear(b, d)}`, answer: x,
        hint: `Subtract ${term(b, 'x')} from both sides to collect the x terms.`,
        explanation: `Subtract ${term(b, 'x')} and then subtract (${signed(c)}) on both sides. This gives ${term(a - b, 'x')} = ${signed(d - c)}, so x = ${signed(x)}.`,
        valid: sameSolutions(value => a * value + c === b * value + d, [x]) };
    } },
    { tier: 2, skill: 'advanced', name: 'Linear inequalities', build(n, random) {
      const x = n(-8, 8), a = -n(2, 5), b = n(-6, 6), result = a * x + b;
      const operator = n(0, 1) ? '>' : '<';
      const options = ['<', '>', '≤', '≥'];
      const labels = options.map(sign => `x ${sign} ${signed(x)}`);
      const comparisons = [(left, right) => left < right, (left, right) => left > right, (left, right) => left <= right, (left, right) => left >= right];
      const compare = comparisons[options.indexOf(operator)];
      return { instruction: 'Select the solution.', expression: `${linear(a, b)} ${operator} ${signed(result)}`,
        ...choose(labels, option => trialValues.every(value => compare(a * value + b, result) === comparisons[labels.indexOf(option)](value, x)), random),
        hint: 'Dividing by a negative number flips the inequality sign.',
        explanation: `Subtract (${signed(b)}) from both sides, then divide by ${signed(a)} and flip the sign to get x ${operator === '>' ? '<' : '>'} ${signed(x)}.` };
    } },
    { tier: 2, skill: 'advanced', name: 'Slope', build(n) {
      const x = n(-4, 3), y = n(-4, 3), dx = n(1, 8), dy = n(-6, 6);
      const answer = fraction(dy, dx);
      return { instruction: 'Find the slope between these points.', expression: `(${signed(x)}, ${signed(y)}) and (${signed(x + dx)}, ${signed(y + dy)})`, answer,
        hint: 'Divide the change in y by the change in x.',
        explanation: `The vertical change is ${signed(dy)} and the horizontal change is ${dx}. The slope is ${answer}.`,
        valid: equivalent(answer, `${y + dy - y}/${x + dx - x}`) };
    } },
    { tier: 2, skill: 'advanced', name: 'Systems of equations', build(n) {
      const x = n(-6, 6), y = n(-6, 6), sum = x + y, difference = x - y;
      const solutions = trialValues.flatMap(first => trialValues.filter(second => first + second === sum && first - second === difference).map(second => `${first},${second}`));
      return { instruction: 'Find x and y. Enter x, y.', expression: `x + y = ${signed(sum)}\nx ${minus} y = ${signed(difference)}`, answer: [x, y],
        hint: 'Add the two equations to eliminate y.',
        explanation: `Add the equations to get 2x = ${signed(sum + difference)}, so x = ${signed(x)}. Substitute into x + y = ${signed(sum)} to get y = ${signed(y)}.`,
        valid: solutions.length === 1 && solutions[0] === `${x},${y}` };
    } },
    { tier: 2, skill: 'advanced', name: 'Factorable quadratics', build(n) {
      const x = n(-6, 6), y = n(-6, 6), a = -(x + y), b = x * y;
      return { instruction: 'Find both roots. Separate them with a comma.', expression: `x²${add(a, 'x')}${add(b)} = 0`, answer: [x, y], unordered: true,
        hint: `Find two numbers with product ${signed(b)} and sum ${signed(a)}.`,
        explanation: `Factor the left side as (${linear(1, -x)})(${linear(1, -y)}). Each factor can be zero, so the roots are ${signed(x)} and ${signed(y)}.`,
        valid: x !== y && sameSolutions(value => value ** 2 + a * value + b === 0, [x, y]) };
    } },
  ];

  const levels = ['Foundation', 'Core', 'Advanced'];
  const skillByTopic = { Slope: 'functions', 'Systems of equations': 'systems' };
  const templateSkill = template => skillByTopic[template.name] || template.skill;

  const power = number => String(number).replace(/\d/g, digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]);
  const quadratic = (a, b, c) => `${term(a, 'x²')}${add(b, 'x')}${add(c)}`;
  const courseTemplates = [
    { tier: 0, skill: 'basics', name: 'Order of operations', build(n) {
      const a = n(-5, 5), b = n(2, 4), c = n(-3, 5), d = n(1, 4), difference = c - d;
      const answer = a + b * difference;
      return { instruction: 'Evaluate the expression.', expression: `${signed(a)} + ${b} × (${signed(c)} − ${d})`, answer,
        hint: 'Evaluate the parentheses, then multiply before adding.',
        commonError: { value: (a + b) * difference, note: 'Multiply the value in parentheses by the number next to it before doing the addition.' },
        explanation: `${signed(c)} − ${d} = ${signed(difference)}. Multiply by ${b}, then add ${signed(a)} to get ${signed(answer)}.`,
        valid: Math.abs(answer) <= 16 };
    } },
    { tier: 1, skill: 'expressions', name: 'Compare expression values', build(n, random) {
      const a = n(2, 5), b = n(1, a - 1), c = n(-4, 4), boundary = n(-3, 3), d = (a - b) * boundary + c;
      const direction = n(0, 1) ? 1 : -1;
      const answer = boundary + direction;
      const operator = direction === 1 ? '>' : '<';
      const options = [answer, boundary, boundary - direction, boundary - 2 * direction].map(signed);
      return { instruction: 'Which value of x makes this comparison true?', expression: `${linear(a, c)} ${operator} ${linear(b, d)}`,
        ...choose(options, option => {
          const x = Number(option.replace(minus, '-'));
          return direction * ((a * x + c) - (b * x + d)) > 0;
        }, random),
        hint: 'Substitute a choice for x on both sides, then compare the two numbers.',
        explanation: `When x = ${signed(answer)}, the left side is ${signed(a * answer + c)} and the right side is ${signed(b * answer + d)}. This makes the comparison true.` };
    } },
    { tier: 0, skill: 'basics', name: 'Rational numbers', sprint: true, build(n) {
      const a = n(-6, 6), b = n(-6, 6), d = n(2, 8), answer = fraction(a + b, d);
      return { instruction: 'Add the fractions.', expression: `${signed(a)}/${d} + (${signed(b)}/${d})`, answer,
        hint: 'The denominators match. Add the numerators.', explanation: `${signed(a)} + (${signed(b)}) equals ${signed(a + b)}, so the sum is ${answer}.`,
        valid: equivalent(answer, `${a + b}/${d}`) };
    } },
    { tier: 1, skill: 'basics', name: 'Unlike denominators', build(n) {
      const pairs = [[2, 3], [2, 4], [3, 4]];
      const [d, e] = pairs[n(0, pairs.length - 1)];
      const a = n(1, d - 1), b = n(1, e - 1);
      const common = d * e / gcd(d, e);
      const subtract = n(0, 1);
      const sign = subtract ? '−' : '+';
      const firstTop = a * common / d, secondTop = b * common / e;
      const answer = fraction(firstTop + (subtract ? -secondTop : secondTop), common);
      return { instruction: subtract ? 'Subtract the fractions.' : 'Add the fractions.', expression: `${a}/${d} ${sign} ${b}/${e}`, answer,
        hint: `Use a common denominator of ${common}.`,
        nextHint: `Rewrite ${a}/${d} as ${firstTop}/${common}. Now rewrite ${b}/${e} with the same denominator.`,
        commonError: { value: subtract ? fraction(a - b, d - e) : fraction(a + b, d + e), note: 'Rewrite both fractions with a common denominator. Then combine the numerators and keep that denominator.' },
        explanation: `Rewrite the fractions as ${firstTop}/${common} and ${secondTop}/${common}. Then ${firstTop}/${common} ${sign} ${secondTop}/${common} = ${answer}.`,
        valid: equivalent(answer, `${a * e + (subtract ? -b * d : b * d)}/${d * e}`) };
    } },
    { tier: 1, skill: 'equations', name: 'Clear a denominator', build(n) {
      const denominator = n(2, 4), b = n(1, 4) * (n(0, 1) ? 1 : -1), right = n(1, 3) * (n(0, 1) ? 1 : -1);
      const product = denominator * right, answer = product - b;
      const numerator = linear(1, b);
      return { instruction: 'Solve for x.', expression: `(${numerator})/${denominator} = ${signed(right)}`,
        fractionEquation: { numerator, denominator, right: signed(right) }, answer,
        hint: `Multiply both sides by ${denominator} to remove the denominator.`,
        nextHint: `This gives ${numerator} = ${signed(product)}. Now isolate x.`,
        commonError: { value: right - b, note: `When you clear the denominator on the left, multiply the right side by ${denominator} too.` },
        explanation: `Multiply both sides by ${denominator} to get ${numerator} = ${signed(product)}. Then ${b > 0 ? 'subtract' : 'add'} ${Math.abs(b)} on both sides to get x = ${signed(answer)}.`,
        valid: Math.abs(answer) <= 9 && sameSolutions(x => x + b === product, [answer]) };
    } },
    { tier: 1, skill: 'equations', name: 'How many solutions?', build(n, random) {
      const kind = n(0, 2), a = n(2, 4), b = n(-3, 3), offset = n(1, 4) * (n(0, 1) ? 1 : -1);
      const rightCoefficient = kind === 0 ? a - 1 : a, difference = kind === 2 ? 0 : offset;
      const reduced = `${term(a - rightCoefficient, 'x')} = ${signed(difference)}`;
      const single = `x = ${signed(offset)}`;
      const outcomes = [single, 'No solution', 'Every real number'];
      const explanations = [`The equation simplifies to ${reduced}, so only ${signed(offset)} works.`,
        `It simplifies to ${reduced}. The left side is always zero, so no value of x works.`,
        `It simplifies to ${reduced}. Both sides equal zero for every value of x.`];
      return { instruction: 'Choose all values of x that solve the equation.',
        expression: `${a}(${linear(1, b)}) = ${linear(rightCoefficient, a * b + difference)}`,
        ...choose([...outcomes, `x = ${signed(-offset)}`], option => option === outcomes[kind], random),
        hint: 'Expand the parentheses and collect the x terms on one side.',
        nextHint: `The equation simplifies to ${reduced}. Which values make that true?`,
        explanation: explanations[kind] };
    } },
    { tier: 1, skill: 'equations', name: 'Model a linear equation', build(n) {
      const entry = n(2, 8), price = n(2, 4), rounds = n(2, 7), total = entry + price * rounds;
      return { instruction: `An arcade charges ${entry} tokens to enter and ${price} per round. You spent ${total} tokens. How many rounds did you play?`,
        expression: `${linear(price, entry, 'r')} = ${total}`, answer: rounds,
        hint: 'Subtract the entry fee, then divide by the cost per round.',
        explanation: `After the entry fee, ${total} − ${entry} = ${price * rounds} tokens went toward rounds. Divide by ${price} to get ${rounds} rounds.`,
        valid: sameSolutions(value => price * value + entry === total, [rounds]) };
    } },
    { tier: 0, skill: 'functions', name: 'Read a function table', build(n) {
      const m = n(1, 3) * (n(0, 1) ? 1 : -1), b = n(-3, 3), first = n(-3, 0), step = n(1, 2);
      const table = Array.from({ length: 3 }, (_, index) => {
        const x = first + index * step;
        return [x, m * x + b];
      });
      const [input, answer] = table[n(0, table.length - 1)];
      return { instruction: `Use the table to find f(${signed(input)}).`,
        expression: table.map(([x, y]) => `${signed(x)} → ${signed(y)}`).join(' · '), table, answer,
        hint: 'Find the input in the x column, then read across to the output.',
        explanation: `In the row where x = ${signed(input)}, the output f(x) is ${signed(answer)}.`,
        valid: table.every(([, y]) => Math.abs(y) <= 12) };
    } },
    { tier: 1, skill: 'functions', name: 'Function values', sprint: true, build(n) {
      const a = n(2, 4), b = n(-4, 4), x = n(-3, 3), answer = a * x + b;
      return { instruction: `Find f(${signed(x)}).`, expression: `f(x) = ${linear(a, b)}`, answer,
        commonError: b ? { value: a * x, note: `The multiplication gives ${signed(a * x)}. Include the constant term ${signed(b)} to finish.` } : undefined,
        hint: `Use ${signed(x)} in place of x.`, explanation: `${a} × (${signed(x)})${add(b)} = ${signed(answer)}.`, valid: Math.abs(answer) <= 12 };
    } },
    { tier: 0, skill: 'functions', name: 'Intercepts', build(n) {
      const a = n(-4, 4), b = n(-9, 9);
      return { instruction: 'Find the y-intercept. Enter the y-value.', expression: `y = ${linear(a, b)}`, answer: b,
        hint: 'On the y-axis, x = 0.', explanation: `At x = 0, the equation gives y = ${signed(b)}.`, valid: a !== 0 };
    } },
    { tier: 1, skill: 'functions', name: 'Read a graph', build(n) {
      const slope = n(1, 2) * (n(0, 1) ? 1 : -1), intercept = n(-2, 2);
      const firstX = -n(1, 2), secondX = n(1, 2);
      const firstY = slope * firstX + intercept, secondY = slope * secondX + intercept;
      return { instruction: 'Find the slope of the line through A and B.',
        expression: `A (${signed(firstX)}, ${signed(firstY)}) · B (${signed(secondX)}, ${signed(secondY)})`,
        graph: { slope, intercept, points: [[firstX, firstY], [secondX, secondY]] }, answer: slope,
        hint: 'Start at A and move to B. Divide the vertical change by the horizontal change.',
        nextHint: `From A to B the horizontal change is ${secondX - firstX}. Work out the vertical change next.`,
        explanation: `The vertical change is ${signed(secondY - firstY)} and the horizontal change is ${secondX - firstX}. Their quotient is ${signed(slope)}.`,
        valid: Math.abs(firstY) <= 5 && Math.abs(secondY) <= 5 && equivalent(slope, `${secondY - firstY}/${secondX - firstX}`) };
    } },
    { tier: 1, skill: 'functions', name: 'Direct proportionality', build(n) {
      const factor = n(2, 4), first = n(1, 3), second = n(1, 3) * -1;
      return { instruction: `y is directly proportional to x. If y = ${factor * first} when x = ${first}, find y when x = ${signed(second)}.`,
        expression: 'y = kx', answer: factor * second, hint: 'Divide the known y value by its x value to find k.',
        explanation: `The factor k is ${factor * first} ÷ ${first} = ${factor}. Then y = ${factor} × (${signed(second)}) = ${signed(factor * second)}.`,
        valid: true };
    } },
    { tier: 0, skill: 'powers', name: 'Evaluate a power', sprint: true, build(n) {
      const base = n(2, 3), exponent = base === 2 ? n(2, 3) : 2;
      const value = n(0, 1) ? -base : base;
      const answer = value ** exponent;
      return { instruction: 'Evaluate the power.', expression: `(${signed(value)})${power(exponent)}`, answer,
        hint: 'Multiply the entire number inside parentheses by itself.', explanation: `${Array(exponent).fill(`(${signed(value)})`).join(' × ')} = ${signed(answer)}.`, valid: true };
    } },
    { tier: 1, skill: 'powers', name: 'Exponent rules', sprint: true, build(n) {
      const a = n(2, 5), b = n(2, 5), divide = n(0, 1);
      const answer = divide ? a : a + b;
      const left = divide ? a + b : a;
      return { instruction: 'Find the missing exponent.', expression: `x${power(left)} ${divide ? '÷' : '×'} x${power(b)} = x^?`, answer,
        hint: divide ? 'Subtract exponents when dividing powers with the same base.' : 'Add exponents when multiplying powers with the same base.',
        explanation: `${left} ${divide ? '−' : '+'} ${b} = ${answer}, so the result is x${power(answer)}.`, valid: true };
    } },
    { tier: 1, skill: 'powers', name: 'Multiply monomials', sprint: true, build(n, random) {
      const a = n(2, 4), b = n(2, 3), p = n(2, 4), product = a * b;
      const correct = `${product}x${power(p + 1)}`;
      return { instruction: 'Multiply the monomials.', expression: `(${a}x${power(p)})(${b}x)`,
        ...choose([correct, `${product}x${power(p)}`, `${product + 1}x${power(p + 1)}`, `${product}x${power(p + 2)}`], option => option === correct, random),
        hint: 'Multiply the coefficients and add the exponents on x.', explanation: `${a} × ${b} = ${product} and ${p} + 1 = ${p + 1}. The product is ${correct}.` };
    } },
    { tier: 1, skill: 'powers', name: 'Power of a power', build(n) {
      const a = n(2, 4), b = n(2, 3), answer = a * b;
      return { instruction: 'Find the missing exponent.', expression: `(x${power(a)})${power(b)} = x^?`, answer,
        commonError: { value: a + b, note: 'A power raised to a power repeats the whole group. Multiply the exponents.' },
        hint: 'Multiply the two exponents.', explanation: `There are ${b} groups of ${a} factors of x, so the exponent is ${a} × ${b} = ${answer}.`, valid: true };
    } },
    { tier: 1, skill: 'powers', name: 'Power of a product', build(n, random) {
      const base = n(2, 3), exponent = base === 2 ? n(2, 3) : 2;
      const a = base * (n(0, 1) ? 1 : -1), coefficient = a ** exponent;
      const xPower = `x${power(exponent)}`, correct = term(coefficient, xPower);
      const choiceTips = {
        [term(a, xPower)]: `Raise the coefficient ${signed(a)} to the power as well as x.`,
        [term(-coefficient, xPower)]: `Check the sign of (${signed(a)})${power(exponent)}. Its value is ${signed(coefficient)}.`,
        [term(coefficient, 'x')]: `The product contains ${exponent} factors of x, so the variable part is ${xPower}.`,
      };
      return { instruction: 'Simplify the power of the product.', expression: `(${term(a, 'x')})${power(exponent)}`,
        ...choose([correct, ...Object.keys(choiceTips)], option => option === correct, random), choiceTips,
        hint: 'The exponent applies to each factor inside the parentheses.',
        nextHint: `Write (${signed(a)})${power(exponent)} × ${xPower}. Evaluate the numerical power.`,
        explanation: `The coefficient becomes ${signed(coefficient)} and the variable part becomes ${xPower}. The result is ${correct}.` };
    } },
    { tier: 1, skill: 'powers', name: 'Standard form of a monomial', build(n, random) {
      const a = -n(2, 4), b = n(2, 3) * (n(0, 1) ? 1 : -1), p = n(2, 4), q = n(2, 4);
      const monomial = (coefficient, x, y) => `${signed(coefficient)}x${power(x)}y${power(y)}`;
      const correct = monomial(a * b, p + 1, q + 1);
      return { instruction: 'Write the product as a single monomial.', expression: `(${signed(a)}xy)(${monomial(b, p, q)})`,
        ...choose([correct, monomial(-a * b, p + 1, q + 1), monomial(a * b, p, q + 1), monomial(a * b, p + 1, q)], option => option === correct, random),
        hint: 'Multiply the numbers. Combine powers of x and powers of y separately.',
        nextHint: 'In the first factor, x and y each have an exponent of 1.',
        explanation: `The coefficient is ${signed(a)} × (${signed(b)}) = ${signed(a * b)}. Add 1 to each exponent to get ${correct}.` };
    } },
    { tier: 1, skill: 'polynomials', name: 'Add polynomials', build(n, random) {
      const a = n(1, 3), b = n(-3, 3), c = n(-3, 3), d = n(1, 3), e = n(-3, 3), f = n(-3, 3);
      const correct = quadratic(a + d, b + e, c + f);
      return { instruction: 'Add the polynomials.', expression: `(${quadratic(a, b, c)}) + (${quadratic(d, e, f)})`,
        ...choose([correct, quadratic(a + d + 1, b + e, c + f), quadratic(a + d, b + e - 1, c + f), quadratic(a + d, b + e, c + f + 1)], option => option === correct, random),
        hint: 'Combine matching powers of x. Add the constants separately.', explanation: `The coefficients become ${a + d} for x², ${signed(b + e)} for x, and ${signed(c + f)} for the constant. The sum is ${correct}.` };
    } },
    { tier: 1, skill: 'polynomials', name: 'Multiply a monomial and polynomial', build(n, random) {
      const m = n(2, 3), a = n(1, 3), b = n(2, 4) * (n(0, 1) ? 1 : -1);
      const outside = term(m, 'x'), first = term(a, 'x');
      const correct = quadratic(m * a, m * b, 0), missedTerm = quadratic(m * a, 0, b);
      return { instruction: 'Multiply the monomial by the polynomial.', expression: `${outside}(${linear(a, b)})`,
        ...choose([correct, quadratic(m * a, 0, m * b), missedTerm, quadratic(m * a, -m * b, 0)], option => option === correct, random),
        commonError: { value: missedTerm, note: `Multiply the constant ${signed(b)} by ${outside} as well.` },
        hint: `Multiply ${outside} by each term inside the parentheses.`,
        nextHint: `The first product is ${outside} × ${first} = ${term(m * a, 'x²')}. Find the second product using ${signed(b)}.`,
        explanation: `${outside} × ${first} = ${term(m * a, 'x²')} and ${outside} × (${signed(b)}) = ${term(m * b, 'x')}. Together they give ${correct}.` };
    } },
    { tier: 2, skill: 'polynomials', name: 'Multiply binomials', sprint: true, build(n, random) {
      const a = n(1, 5), b = n(-4, -1), correct = quadratic(1, a + b, a * b);
      return { instruction: 'Expand the product.', expression: `(${linear(1, a)})(${linear(1, b)})`,
        ...choose([correct, quadratic(1, a - b, a * b), quadratic(1, a + b, -a * b), quadratic(1, a + b - 1, a * b)], option => option === correct, random),
        hint: 'Multiply each term in the first factor by each term in the second.', explanation: `The cross terms combine to ${signed(a + b)}x and the constants multiply to ${signed(a * b)}. The product is ${correct}.` };
    } },
    { tier: 1, skill: 'polynomials', name: 'Common factors', build(n, random) {
      const a = n(2, 6), b = n(1, 5);
      const correct = `${a}(${linear(1, b)})`;
      return { instruction: `Factor out ${a}.`, expression: linear(a, a * b),
        ...choose([correct, `${a}(${linear(1, -b)})`, `${a}(${linear(a, b)})`, `${a}(${linear(1, b + 1)})`], option => option === correct, random),
        hint: `Divide both terms by ${a} to find what goes inside the parentheses.`, explanation: `The two terms divided by ${a} are x and ${b}, so the factored expression is ${correct}.` };
    } },
    { tier: 1, skill: 'polynomials', name: 'Subtract polynomials', build(n, random) {
      const a = n(3, 5), b = n(-3, 3), c = n(-3, 3), d = n(1, 2), e = n(1, 3), f = n(1, 3);
      const correct = quadratic(a - d, b - e, c - f);
      return { instruction: 'Subtract the polynomials.', expression: `(${quadratic(a, b, c)}) − (${quadratic(d, e, f)})`,
        ...choose([correct, quadratic(a + d, b - e, c - f), quadratic(a - d, b + e, c - f), quadratic(a - d, b - e, c + f)], option => option === correct, random),
        hint: 'Change the sign of every term in the second parentheses before combining.',
        explanation: `Subtract corresponding coefficients. That gives ${a - d} for x², ${signed(b - e)} for x, and ${signed(c - f)} for the constant.` };
    } },
    { tier: 2, skill: 'polynomials', name: 'Factor by grouping', build(n, random) {
      const a = n(2, 4) * (n(0, 1) ? 1 : -1), b = n(2, 5);
      const common = `(${linear(1, a)})`, second = `(x² + ${b})`;
      const correct = `${common}${second}`;
      return { instruction: 'Factor the polynomial by grouping.', expression: `x³${add(a, 'x²')}${add(b, 'x')}${add(a * b)}`,
        ...choose([correct, `(${linear(1, -a)})${second}`, `${common}(x² − ${b})`, `${common}(x² + ${b + 1})`], option => option === correct, random),
        hint: 'Group the first two terms and the last two terms. Each group has the same binomial factor.',
        nextHint: `The first group factors as x²${common}. Look for ${common} in the second group.`,
        explanation: `Factor each group to get x²${common} + ${b}${common}. Pull out ${common} to get ${correct}.` };
    } },
    { tier: 2, skill: 'identities', name: 'Square a binomial', build(n, random) {
      const a = n(2, 5) * (n(0, 1) ? -1 : 1), correct = quadratic(1, 2 * a, a ** 2);
      const factor = `(${linear(1, a)})`;
      const choiceTips = {
        [quadratic(1, 0, a ** 2)]: 'The two cross terms add together to give the middle term.',
        [quadratic(1, -2 * a, a ** 2)]: `Each cross term is ${term(a, 'x')}, so the middle term is ${term(2 * a, 'x')}.`,
        [quadratic(1, 2 * a, -(a ** 2))]: `The constant comes from (${signed(a)})², which is positive.`,
      };
      return { instruction: 'Expand the square.', expression: `${factor}²`,
        ...choose([correct, ...Object.keys(choiceTips)], option => option === correct, random), choiceTips,
        hint: 'Multiply the binomial by itself. There are two cross terms.',
        nextHint: `Write ${factor}${factor}. Each cross term is x × (${signed(a)}).`,
        explanation: `The cross terms add to ${term(2 * a, 'x')} and the constant becomes ${a ** 2}. The square is ${correct}.` };
    } },
    { tier: 2, skill: 'identities', name: 'Cube a binomial', build(n, random) {
      const a = n(1, 2) * (n(0, 1) ? 1 : -1), squareTerm = 3 * a, linearTerm = 3 * a ** 2, constant = a ** 3;
      const expanded = (b, c) => `x³${add(b, 'x²')}${add(c, 'x')}${add(constant)}`;
      const correct = expanded(squareTerm, linearTerm);
      const choiceTips = {
        [expanded(0, 0)]: 'Cubing a binomial gives two middle terms as well as the two cubes.',
        [expanded(-squareTerm, linearTerm)]: `The x² coefficient is 3 × (${signed(a)}), so its sign follows ${signed(a)}.`,
        [expanded(squareTerm, -linearTerm)]: `The x coefficient is 3 × (${signed(a)})², which is positive.`,
      };
      return { instruction: 'Expand the cube.', expression: `(${linear(1, a)})³`,
        ...choose([correct, ...Object.keys(choiceTips)], option => option === correct, random), choiceTips,
        hint: 'Use the pattern x³ + 3ax² + 3a²x + a³. Include the sign of a.',
        nextHint: `Here a is ${signed(a)}. Find 3a, 3a², and a³ to get the three coefficients after x³.`,
        explanation: `With a = ${signed(a)}, the coefficients after x³ are ${signed(squareTerm)}, ${linearTerm}, and ${signed(constant)}. The cube is ${correct}.` };
    } },
    { tier: 2, skill: 'identities', name: 'Difference of squares', sprint: true, build(n, random) {
      const a = n(2, 9), correct = `(${linear(1, a)})(${linear(1, -a)})`;
      const choiceTips = {
        [`(${linear(1, a)})²`]: 'Two plus signs make the cross terms add. Use opposite signs so they cancel.',
        [`(${linear(1, -a)})²`]: 'Two minus signs also make the cross terms add. Use opposite signs so they cancel.',
        [`(${linear(1, a + 1)})(${linear(1, -a)})`]: 'Both factors use the same constant magnitude so the cross terms cancel.',
      };
      return { instruction: 'Factor the difference of squares.', expression: quadratic(1, 0, -(a ** 2)),
        ...choose([correct, ...Object.keys(choiceTips)], option => option === correct, random), choiceTips,
        hint: 'Use one sum and one difference so the cross terms cancel.',
        nextHint: `Find the positive number that squares to ${a ** 2}. Use it in both factors.`,
        explanation: `${a}² equals ${a ** 2}, so the factors are ${correct}.` };
    } },
    { tier: 2, skill: 'identities', name: 'Difference of cubes', build(n, random) {
      const a = n(2, 4);
      const factor = `(${linear(1, -a)})`;
      const correct = `${factor}(${quadratic(1, a, a ** 2)})`;
      const choiceTips = {
        [`${factor}(${quadratic(1, -a, a ** 2)})`]: 'Use a plus sign on the middle term so the mixed terms cancel.',
        [`${factor}(${quadratic(1, a, -(a ** 2))})`]: `The last term in the quadratic is the positive square ${a ** 2}.`,
        [`(${linear(1, a)})(${quadratic(1, a, a ** 2)})`]: 'For a difference of cubes, the first factor is a difference too.',
      };
      return { instruction: 'Factor the difference of cubes.', expression: `x³ − ${a ** 3}`,
        ...choose([correct, ...Object.keys(choiceTips)], option => option === correct, random), choiceTips,
        hint: `What positive number cubed gives ${a ** 3}? Call that number a.`,
        nextHint: 'Use (x − a)(x² + ax + a²) with that value of a.',
        explanation: `${a}³ = ${a ** 3}, so substituting a = ${a} in the identity gives ${correct}.` };
    } },
    { tier: 2, skill: 'identities', name: 'Sum of cubes', build(n, random) {
      const a = n(2, 4), factor = `(${linear(1, a)})`;
      const correct = `${factor}(${quadratic(1, -a, a ** 2)})`;
      const choiceTips = {
        [`${factor}(${quadratic(1, a, a ** 2)})`]: 'Use a minus sign on the middle term so the mixed terms cancel.',
        [`${factor}(${quadratic(1, -a, -(a ** 2))})`]: `The last term in the quadratic is the positive square ${a ** 2}.`,
        [`(${linear(1, -a)})(${quadratic(1, -a, a ** 2)})`]: 'For a sum of cubes, the first factor is a sum too.',
      };
      return { instruction: 'Factor the sum of cubes.', expression: `x³ + ${a ** 3}`,
        ...choose([correct, ...Object.keys(choiceTips)], option => option === correct, random), choiceTips,
        hint: `What positive number cubed gives ${a ** 3}? Call that number a.`,
        nextHint: 'Use (x + a)(x² − ax + a²) with that value of a.',
        explanation: `${a}³ = ${a ** 3}. Using a = ${a} in the sum-of-cubes identity gives ${correct}.` };
    } },
    { tier: 1, skill: 'systems', name: 'Check a system solution', build(n, random) {
      const x = n(-4, 4), y = n(-4, 4), sum = x + y, difference = x - y;
      const pair = (first, second) => `(${signed(first)}, ${signed(second)})`;
      const correct = pair(x, y);
      const choiceTips = {
        [pair(x + 1, y + 1)]: `This pair gives x + y = ${signed(sum + 2)}. The sum needs to be ${signed(sum)}.`,
        [pair(x + 1, y - 1)]: `The sum works. But this pair gives x − y = ${signed(difference + 2)}, and we need ${signed(difference)}.`,
        [pair(x - 1, y + 1)]: `The sum works. But this pair gives x − y = ${signed(difference - 2)}, and we need ${signed(difference)}.`,
      };
      return { instruction: 'Which pair (x, y) makes both equations true?',
        expression: `x + y = ${signed(sum)}\nx − y = ${signed(difference)}`,
        ...choose([correct, ...Object.keys(choiceTips)], option => option === correct, random), choiceTips,
        hint: `Keep the pairs that add to ${signed(sum)}, then test their difference.`,
        nextHint: `A pair that passed the first check also needs x − y = ${signed(difference)}.`,
        explanation: `The pair ${correct} gives (${signed(x)}) + (${signed(y)}) = ${signed(sum)} and (${signed(x)}) − (${signed(y)}) = ${signed(difference)}.` };
    } },
    { tier: 2, skill: 'systems', name: 'Substitute in a system', build(n) {
      const x = n(-5, 5), y = n(-5, 5), a = y - x, b = 2 * x + y;
      return { instruction: 'Find both values. Enter x first, then y.', expression: `y = ${linear(1, a)}\n2x + y = ${signed(b)}`, answer: [x, y],
        hint: `Replace y with (${linear(1, a)}) in the second equation.`,
        nextHint: `Combine the x terms to get ${linear(3, a)} = ${signed(b)}. Solve this equation for x first.`,
        explanation: `Substitution gives ${linear(3, a)} = ${signed(b)}, so x = ${signed(x)}. Putting it into the first equation gives y = ${signed(y)}.`,
        valid: sameSolutions(value => 2 * value + (value + a) === b, [x]) && x + a === y };
    } },
    { tier: 2, skill: 'systems', name: 'Intersect two lines', build(n) {
      const x = n(-3, 3), y = n(-3, 3);
      const positive = n(1, 2), negative = -n(1, 2);
      const first = { slope: positive, intercept: y - positive * x };
      const second = { slope: negative, intercept: y - negative * x };
      return { instruction: 'Find where the lines cross. Enter x first, then y.',
        expression: `Solid · y = ${linear(first.slope, first.intercept)}\nDashed · y = ${linear(second.slope, second.intercept)}`,
        graph: { lines: [first, second] }, answer: [x, y],
        hint: 'Follow each line to the point they share. Read its horizontal coordinate first.',
        explanation: `The lines cross at (${signed(x)}, ${signed(y)}). At x = ${signed(x)}, both equations give y = ${signed(y)}.`,
        valid: sameSolutions(value => first.slope * value + first.intercept === second.slope * value + second.intercept, [x])
          && first.slope * x + first.intercept === y };
    } },
    { tier: 2, skill: 'systems', name: 'Model a word problem', build(n) {
      const x = n(2, 6), y = n(2, 6), count = x + y, cost = 2 * x + 3 * y;
      return { instruction: `A box has ${count} cards. Each blue card costs 2 tokens and each gold card costs 3. The total is ${cost} tokens. Enter blue first, then gold.`,
        expression: `x + y = ${count}\n2x + 3y = ${cost}`, answer: [x, y],
        hint: 'Double the first equation and subtract it from the second. The x terms cancel.',
        explanation: `Subtract 2(x + y) = ${2 * count} from the second equation. That gives y = ${y}, so the number of blue cards is ${x}.`,
        valid: sameSolutions(value => 2 * (count - value) + 3 * value === cost, [y]) && count - y === x };
    } },
    { tier: 2, skill: 'systems', name: 'Translate a word problem', build(n, random) {
      const x = n(2, 6), y = n(2, 6), student = n(2, 4), adult = student + n(1, 2);
      const count = x + y, cost = student * x + adult * y;
      const costEquation = (first, second, total) => `${term(first, 'x')} + ${term(second, 'y')} = ${total}`;
      const countEquation = `x + y = ${count}`;
      const prices = costEquation(student, adult, cost);
      const options = [`${countEquation}\n${prices}`, `${countEquation}\n${costEquation(adult, student, cost)}`,
        `2x + y = ${count}\n${prices}`, `${countEquation}\n${costEquation(student, adult, count)}`];
      const choice = choose(options, option => option === `${countEquation}\n${prices}`, random);
      return { instruction: 'Which system represents the ticket sales?', wordData: true,
        expression: `${student} tokens per student ticket (x)\n${adult} tokens per adult ticket (y)\n${count} tickets sold for ${cost} tokens`,
        ...choice, valid: choice.valid && x !== y,
        commonError: { value: options[1], note: `Use the student price ${student} with x and the adult price ${adult} with y.` },
        hint: 'Use one equation to count tickets and another to count tokens.',
        nextHint: `There are ${count} tickets in total, so the first equation is x + y = ${count}.`,
        explanation: `The number of tickets is x + y. The student tickets bring in ${term(student, 'x')} tokens, and adult tickets bring in ${term(adult, 'y')} tokens.` };
    } },
    { tier: 2, skill: 'systems', name: 'Scale and eliminate', build(n) {
      const x = n(-5, 5), y = n(-5, 5), a = x + y, b = 3 * x + 2 * y;
      return { instruction: 'Find both values. Enter x first, then y.',
        expression: `x + y = ${signed(a)}\n3x + 2y = ${signed(b)}`, answer: [x, y],
        hint: 'Double the first equation, then subtract it from the second to remove y.',
        nextHint: `The first equation becomes 2x + 2y = ${signed(2 * a)}. Subtract that from the second equation.`,
        explanation: `The subtraction gives x = ${signed(b - 2 * a)}. Then ${signed(x)} + y = ${signed(a)}, so y = ${signed(y)}.`,
        valid: sameSolutions(value => 3 * value + 2 * (a - value) === b, [x]) && a - x === y };
    } },
  ];

  const expressionCheckpointGroups = [
    ['Rational numbers', 'Unlike denominators', 'Order of operations'],
    ['Substitution', 'Compare expression values'],
    ['Like terms', 'Distributive property'],
    ['One-step equations', 'Two-step equations', 'Clear a denominator'],
    ['Variables on both sides', 'How many solutions?', 'Model a linear equation'],
  ];

  const systemCheckpointGroups = [
    ['Check a system solution', 'Systems of equations'], ['Substitute in a system'], ['Intersect two lines'],
    ['Model a word problem', 'Scale and eliminate'], ['Translate a word problem'],
  ];

  const polynomialCheckpointGroups = [
    ['Add polynomials'], ['Subtract polynomials'], ['Common factors'],
    ['Multiply a monomial and polynomial', 'Multiply binomials'], ['Factor by grouping'],
  ];

  const functionCheckpointGroups = [
    ['Read a function table', 'Function values'], ['Intercepts'], ['Read a graph'], ['Slope'], ['Direct proportionality'],
  ];

  const identityCheckpointGroups = [
    ['Multiply binomials'], ['Square a binomial', 'Cube a binomial'], ['Difference of squares'], ['Difference of cubes'], ['Sum of cubes'],
  ];

  const powerCheckpointGroups = [
    ['Evaluate a power'], ['Exponent rules'], ['Multiply monomials'],
    ['Power of a power', 'Power of a product'], ['Standard form of a monomial'],
  ];

  const workedExamples = {
    expressions: {
      title: 'Keep both sides balanced', section: '§ 3', topic: 'Two-step equations',
      steps: [
        { title: 'Find the unknown', equation: '3x + 5 = 14', highlight: '3x', note: 'To build 14, the left side multiplies x by 3 and then adds 5. To solve for x, undo those operations in reverse order.' },
        { title: 'Subtract 5 on both sides', equation: '3x + 5 − 5 = 14 − 5', highlight: '− 5', note: 'Subtracting the same number from both sides keeps the equation balanced.' },
        { title: 'Simplify both sides', equation: '3x = 9', highlight: '9',
          motion: { before: '3x + 5 − 5 = 9 + 5 − 5', terms: ['+ 5 − 5'], cancel: true },
          note: 'Split 14 into 9 + 5. Now you can see +5 and −5 add to zero on both sides, leaving 3x = 9.' },
        { title: 'Divide both sides by 3', equation: 'x = 3', highlight: '3',
          motion: { before: '(3x) ÷ 3 = 9 ÷ 3', terms: ['÷ 3'] },
          note: 'Three copies of x make 9, so one copy is 3. Substitute into the original equation to check it. 3 × 3 + 5 = 14.' },
      ],
      check: { prompt: 'What value of x makes this true?', equation: '2x + 4 = 12', hint: 'Undo the addition first. Then look for the value of one x.', choices: [
        { value: 'x = 8', note: 'Subtracting 4 gives 2x = 8. There is one more step to get x on its own.' },
        { value: 'x = 4', correct: true, note: 'Subtract 4 to get 2x = 8, then divide both sides by 2.' },
        { value: 'x = 6', note: 'Subtract the 4 before dividing by 2. Try again.' },
      ] },
    },
    functions: {
      title: 'Turn an input into a point', section: '§ 4', topic: 'Function values',
      steps: [
        { title: 'Read the rule', equation: 'f(x) = 2x + 3', highlight: '2x + 3', note: 'The rule says to double the input and then add 3. f(4) means the output when the input is 4.' },
        { title: 'Replace x with 4', equation: 'f(4) = 2 × 4 + 3', highlight: '4', motion: { before: 'f(x) = 2x + 3', terms: ['x'] }, note: 'Put 4 wherever the rule uses x. Multiply before adding.' },
        { title: 'Calculate the output', equation: 'f(4) = 8 + 3 = 11', highlight: '11', note: 'Twice 4 is 8. Adding 3 gives an output of 11.' },
        { title: 'Make an ordered pair', equation: '(4, 11)', highlight: '11', note: 'On the graph, find 4 on the horizontal axis and 11 on the vertical axis. The input goes first.' },
      ],
      check: { prompt: 'What is g(3)?', equation: 'g(x) = 3x − 2', hint: 'Replace x with 3. Do the multiplication before the subtraction.', choices: [
        { value: '7', correct: true, note: 'Replace x with 3. The output is 3 × 3 − 2 = 7.' },
        { value: '1', note: 'The input is 3. Multiply it by the coefficient before subtracting 2.' },
        { value: '9', note: 'The multiplication gives 9. Apply the last part of the rule next.' },
      ] },
    },
    powers: {
      title: 'Count the factors', section: '§ 6', topic: 'Exponent rules',
      steps: [
        { title: 'Spot the shared base', equation: 'x² × x³', highlight: 'x', note: 'Both powers have the same base, x. Each exponent tells you how many copies of x are multiplied.' },
        { title: 'Write out the factors', equation: '(x × x) × (x × x × x)', note: 'The first group has two copies of x and the second has three.' },
        { title: 'Put the groups together', equation: 'x² × x³ = x⁵', highlight: 'x⁵', motion: { before: '(x × x) × (x × x × x)', terms: ['(x × x)', '(x × x × x)'] }, note: 'There are five factors in all. When you multiply powers with the same base, add their exponents.' },
      ],
      check: { prompt: 'Which expression is equivalent?', equation: 'a³ × a⁴', hint: 'Imagine writing out every factor in the two groups. How many copies of a are there?', choices: [
        { value: 'a¹²', note: 'Three factors join four more. Count all the factors in the two groups.' },
        { value: 'a', note: 'You would subtract exponents when dividing powers with the same nonzero base. This example multiplies them.' },
        { value: 'a⁷', correct: true, note: 'Three factors of a and four more give seven factors of a.' },
      ] },
    },
    polynomials: {
      title: 'Pull out a common factor', section: '§ 9', topic: 'Common factors',
      steps: [
        { title: 'Look at both terms', equation: '6x + 9', note: 'Both terms are divisible by 3. Factor it out so it appears once outside parentheses.' },
        { title: 'Show the shared factor', equation: '3 × 2x + 3 × 3', highlight: '3 ×', note: 'The first term is 3 times 2x. The second is 3 times 3.' },
        { title: 'Write the factor outside', equation: '3(2x + 3)', highlight: '2x + 3', motion: { before: '3 × 2x + 3 × 3', terms: ['3 ×'] }, note: 'The parts left after division go inside. Multiply 3 by each term to check that you get 6x + 9.' },
      ],
      check: { prompt: 'What do you get when you factor out 4?', equation: '8x + 12', hint: 'Divide both terms by 4 and put the results inside one pair of parentheses.', choices: [
        { value: '4(2x + 12)', note: 'The x term was divided by 4. Divide the constant by 4 as well.' },
        { value: '4(2x + 3)', correct: true, note: 'Both terms divide by 4. What’s left inside is 2x + 3.' },
        { value: '4(4x + 3)', note: 'The constant is right. Divide the coefficient 8 by 4 to find the first term inside.' },
      ] },
    },
    identities: {
      title: 'See the middle terms cancel', section: '§ 12', topic: 'Difference of squares',
      steps: [
        { title: 'Find the matching terms', equation: '(x + 4)(x − 4)', highlight: '4', note: 'These binomials use the same two terms. One adds 4 and the other subtracts it.' },
        { title: 'Multiply each pair', equation: 'x² − 4x + 4x − 16', highlight: '− 4x + 4x', note: 'The cross products are −4x and +4x. They add to zero.' },
        { title: 'Keep the two squares', equation: 'x² − 16', highlight: '− 16', motion: { before: 'x² − 4x + 4x − 16', terms: ['− 4x', '+ 4x'], cancel: true }, note: 'The first term is x squared. The constants multiply to 4 × (−4) = −16, so the product is the difference of the two squares.' },
      ],
      check: { prompt: 'What does this product simplify to?', equation: '(x + 3)(x − 3)', hint: 'Compare the two terms containing x to the first power. Then check the sign of 3 times −3.', choices: [
        { value: 'x² − 9', correct: true, note: 'The cross terms cancel. The constants multiply to 3 × (−3) = −9.' },
        { value: 'x² + 9', note: 'The constants have opposite signs. Check the sign of their product.' },
        { value: 'x² − 6x + 9', note: 'The cross terms have opposite signs and cancel. Check the product of the constants too.' },
      ] },
    },
    systems: {
      title: 'Eliminate one variable', section: '§ 15', topic: 'Systems of equations',
      steps: [
        { title: 'Look for opposite terms', equation: 'x + y = −9\nx − y = 1', highlight: 'y', note: 'Find one pair that makes both equations true. Notice that one line adds y and the other subtracts y.' },
        { title: 'Add the two equations', equation: '2x = −8', highlight: '2x', motion: { before: 'x + y = −9\nx − y = 1', terms: ['+ y', '− y'], cancel: true }, note: 'Add left side to left side and right side to right side. The opposite y terms sum to zero, x + x makes 2x, and −9 + 1 gives −8.' },
        { title: 'Solve for x', equation: 'x = −4', highlight: '−4', motion: { before: '(2x) ÷ 2 = −8 ÷ 2', terms: ['÷ 2'] }, note: 'Divide both sides by 2. Now use either original equation to find y.' },
        { title: 'Substitute to find y', equation: '−4 + y = −9  →  y = −5', highlight: '−5', note: 'Put −4 into the first equation and add 4 to both sides. The pair (−4, −5) satisfies both equations.' },
      ],
      check: { prompt: 'Which pair solves both equations?', equation: 'x + y = 7\nx − y = 1', hint: 'Add the two equations to cancel y. Then use either equation to find the other coordinate.', choices: [
        { value: '(3, 4)', note: 'This pair adds to 7, but 3 minus 4 is −1. Check x and y in order.' },
        { value: '(4, −3)', note: 'Check the first equation. Adding 4 and −3 gives 1.' },
        { value: '(4, 3)', correct: true, note: 'Adding the equations gives 2x = 8. With x = 4, the first equation gives y = 3.' },
      ] },
    },
  };

  const bothSidesExample = {
    title: 'Move the variable terms together', section: '§ 3', topic: 'Variables on both sides',
    steps: [
      { title: 'Find the x terms', equation: '5x + 1 = 2x + 13',
        note: 'Each side contains x. Subtract the smaller x term from both sides to leave a positive coefficient.' },
      { title: 'Subtract 2x on both sides', equation: '3x + 1 = 13', highlight: '3x',
        motion: { before: '3x + 2x − 2x + 1 = 2x − 2x + 13', terms: ['+ 2x − 2x', '2x − 2x'], cancel: true },
        note: 'Split 5x into 3x + 2x. The 2x and −2x pairs cancel together. Now x appears only on the left.' },
      { title: 'Subtract 1 on both sides', equation: '3x = 12', highlight: '12',
        motion: { before: '3x + 1 − 1 = 12 + 1 − 1', terms: ['+ 1 − 1'], cancel: true },
        note: 'Take one away from each side. The extra 1 disappears on the left, and 13 becomes 12 on the right.' },
      { title: 'Divide both sides by 3', equation: 'x = 4', highlight: '4',
        motion: { before: '(3x) ÷ 3 = 12 ÷ 3', terms: ['÷ 3'] },
        note: 'Separate three equal copies of x into one copy. Divide 12 by 3 to get its value.' },
      { title: 'Check the original equation', equation: '5 × 4 + 1 = 2 × 4 + 13\n21 = 21', highlight: '21',
        note: 'Substitute 4 wherever you see x. Both sides give 21, so x = 4 works.' },
    ],
    check: { prompt: 'What value of x makes this true?', equation: '4x − 3 = 2x + 7', hint: 'Subtract 2x from both sides to leave the variable on only one side.', choices: [
      { value: 'x = 2', note: 'Subtract 2x from both sides to get 2x − 3 = 7. Then undo the −3.' },
      { value: 'x = 5', correct: true, note: 'Subtract 2x, add 3, then divide both sides by 2. Substituting 5 gives 17 on both sides.' },
      { value: 'x = 10', note: 'Adding 3 after collecting the x terms gives 2x = 10. Divide by 2 to find one x.' },
    ] },
  };

  const slopeExampleGraph = { slope: 2, intercept: -1, points: [[0, -1], [2, 3]] };
  const alternateExamples = {
    expressions: bothSidesExample,
    functions: {
      title: 'Use rise and run to find slope', section: '§ 5', topic: 'Slope',
      graph: slopeExampleGraph,
      steps: [
        { title: 'Pick two points', equation: 'A(0, −1)     B(2, 3)', highlight: 'B(2, 3)', graphLabel: 'A(0, −1) and B(2, 3)',
          note: 'Both points lie on the line. Measure from A to B, starting with the horizontal change.' },
        { title: 'Count the horizontal run', equation: 'run = 2 − 0 = 2', highlight: '2', graphSegments: 1, graphLabel: 'A → B. Run 2 units right.',
          note: 'From x = 0 to x = 2, move two grid units to the right. That gives a run of 2.' },
        { title: 'Count the vertical rise', equation: 'rise = 3 − (−1) = 4', highlight: '4', graphSegments: 2, graphLabel: 'A → B. Run 2 right, rise 4 up.',
          note: 'From y = −1 to y = 3, move four grid units up. Subtracting a negative number adds its opposite.' },
        { title: 'Divide rise by run', equation: 'slope = 4 ÷ 2 = 2', highlight: '4 ÷ 2', graphSegments: 2, graphLabel: 'Rise 4 ÷ run 2',
          motion: { before: 'slope = rise ÷ run', terms: ['rise', 'run'] },
          note: 'The line goes up two units for every one unit to the right.' },
      ],
      check: { prompt: 'What is the slope through these points?', equation: 'A(1, 2)     B(3, 0)',
        hint: 'Use the same point order for both changes. Find the change in y, then divide it by the change in x.',
        choices: [
          { value: '1', note: 'The line moves down from y = 2 to y = 0. Its rise is negative.' },
          { value: '−2', note: '−2 is the rise. The run is 2, so divide before choosing.' },
          { value: '−1', correct: true, note: 'The rise is −2 and the run is 2, so the slope is −1.' },
        ] },
    },
    powers: {
      title: 'Expand a power raised to a power', section: '§ 6', topic: 'Power of a power',
      steps: [
        { title: 'Read the outside exponent', equation: '(x²)³', highlight: '³',
          note: 'The outside 3 means three copies of everything in parentheses.' },
        { title: 'Write three copies', equation: 'x² × x² × x²', highlight: 'x²',
          note: 'Each copy contains two factors of x.' },
        { title: 'Count all the factors', equation: 'x⁶', highlight: '⁶',
          motion: { before: 'x² × x² × x²', terms: ['x²'] },
          note: 'There are 2 + 2 + 2 factors. Multiplying the exponents 2 × 3 gives the same total.' },
      ],
      check: { prompt: 'Which expression is equivalent?', equation: '(b³)²', hint: 'The outside 2 tells you how many copies of b³ to multiply.',
        choices: [
          { value: 'b⁶', correct: true, note: 'Two groups of three give six factors of b.' },
          { value: 'b⁵', note: 'Count two full groups of three. Adding the two exponent numbers misses a factor.' },
          { value: 'b⁹', note: 'The outside exponent is 2. Start with two copies of b³.' },
        ] },
    },
    polynomials: {
      title: 'Multiply every pair of terms', section: '§ 10', topic: 'Multiply binomials',
      steps: [
        { title: 'Start with the two factors', equation: '(x + 2)(x + 5)', highlight: 'x + 2',
          note: 'Both terms in the first factor multiply the entire second factor.' },
        { title: 'Split the first factor', equation: 'x(x + 5) + 2(x + 5)', highlight: 'x + 5',
          note: 'Keep x + 5 in both groups. The first group takes x times it and the second takes 2 times it.' },
        { title: 'Distribute in both groups', equation: 'x² + 5x + 2x + 10', highlight: '5x + 2x',
          motion: { before: 'x(x + 5) + 2(x + 5)', terms: ['x + 5'] },
          note: 'The four products are x·x, x·5, 2·x, and 2·5.' },
        { title: 'Combine the matching terms', equation: 'x² + 7x + 10', highlight: '7x',
          motion: { before: 'x² + 5x + 2x + 10', terms: ['5x + 2x'] },
          note: 'The x terms add to 7x. The square and the constant stay separate.' },
      ],
      check: { prompt: 'What does this product expand to?', equation: '(x + 1)(x + 4)',
        hint: 'Each of x and 1 multiplies both terms in the other factor.',
        choices: [
          { value: 'x² + 4', note: 'Include the two products that use an x and a constant.' },
          { value: 'x² + 5x + 4', correct: true, note: 'The cross products are 4x and x. The constants multiply to 4.' },
          { value: 'x² + 4x + 5', note: 'The constants multiply to 4. Check the coefficient after adding the x terms.' },
        ] },
    },
    identities: {
      title: 'Expand the square of a difference', section: '§ 11', topic: 'Square a binomial',
      steps: [
        { title: 'Write two matching factors', equation: '(x − 3)(x − 3)', highlight: '− 3',
          motion: { before: '(x − 3)²', terms: ['²'] },
          note: 'Squaring the bracket means multiplying one copy by the other.' },
        { title: 'Multiply the four pairs', equation: 'x² − 3x − 3x + 9', highlight: '− 3x − 3x',
          note: 'Each cross product is −3x. The last product is (−3) × (−3), which is positive 9.' },
        { title: 'Combine the middle terms', equation: 'x² − 6x + 9', highlight: '− 6x',
          motion: { before: 'x² − 3x − 3x + 9', terms: ['− 3x − 3x'] },
          note: 'Two copies of −3x sum to −6x.' },
      ],
      check: { prompt: 'What does the square expand to?', equation: '(x − 2)²',
        hint: 'Write the square as two matching factors. Keep both cross products.',
        choices: [
          { value: 'x² − 4', note: 'Squaring gives two matching differences. Multiply the middle terms as well.' },
          { value: 'x² − 4x + 4', correct: true, note: 'The middle terms add to −4x and the negative constants multiply to 4.' },
          { value: 'x² + 4x + 4', note: 'Each cross product contains one negative factor, so the middle term is negative.' },
        ] },
    },
    systems: {
      title: 'Solve a system by substitution', section: '§ 15', topic: 'Substitute in a system',
      steps: [
        { title: 'Find the isolated variable', equation: 'y = x + 1\nx + y = 7', highlight: 'x + 1',
          note: 'The first line already gives y in terms of x. Use that expression in the other line.' },
        { title: 'Replace y in the second line', equation: 'x + (x + 1) = 7', highlight: '(x + 1)',
          motion: { before: 'x + y = 7', terms: ['y'] },
          note: 'Replace the single y with the whole expression x + 1. Now only x is unknown in this equation.' },
        { title: 'Solve for x', equation: '2x + 1 = 7  →  x = 3', highlight: 'x = 3',
          motion: { before: '2x + 1 − 1 = 6 + 1 − 1', terms: ['+ 1 − 1'], cancel: true },
          note: 'Collect the x terms, subtract 1, then divide the remaining 2x = 6 by 2.' },
        { title: 'Put x back to find y', equation: 'y = 3 + 1 = 4\n(x, y) = (3, 4)', highlight: '(3, 4)',
          note: 'Put x = 3 into the first line. Check the other line too: 3 + 4 = 7.' },
      ],
      check: { prompt: 'Which pair solves the system?', equation: 'y = x − 2\nx + y = 8',
        hint: 'Replace y in the second line with x − 2. Once you know x, use the first line to find y.',
        choices: [
          { value: '(4, 4)', note: 'These add to 8, but y also has to be two less than x.' },
          { value: '(3, 5)', note: 'These add to 8, but the pair must list x first. y is the smaller number.' },
          { value: '(5, 3)', correct: true, note: 'Substitution gives 2x − 2 = 8, so x = 5 and y = 3.' },
        ] },
    },
  };

  const course = [
    { id: 'expressions', title: 'Expressions and equations', pages: '5–50', summary: 'Work with signed numbers, compare expressions, and solve for a variable.',
      rules: ['Evaluate parentheses first, then multiply or divide before adding or subtracting.', 'Rewrite fractions with a common denominator before adding or subtracting.', 'Combine terms with the same variable and exponent.', 'Apply the same operation to both sides of an equation. Multiply both sides by the denominator to clear a single fraction.', 'If the variable cancels, compare the constants. Equal constants mean every value works. Different constants mean there is no solution.'],
      topics: expressionCheckpointGroups.flat(), checkpointGroups: expressionCheckpointGroups,
      warmupTopics: ['Order of operations', 'One-step equations', 'Clear a denominator'] },
    { id: 'functions', title: 'Functions and graphs', pages: '51–94', summary: 'Read tables and graphs, find where a line crosses the y-axis, and calculate slope.',
      rules: ['A function gives exactly one output for each input. A table puts each input and its output on the same row.', 'In y = mx + b, m is the slope and b is the output at x = 0.', 'Slope is vertical change divided by horizontal change. Keep the point order the same in both differences.'],
      topics: functionCheckpointGroups.flat(), checkpointGroups: functionCheckpointGroups,
      warmupTopics: ['Read a function table', 'Function values', 'Intercepts'] },
    { id: 'powers', title: 'Powers and monomials', pages: '95–128', summary: 'Evaluate powers and use exponent rules to multiply or divide terms.',
      rules: ['For the same base, add exponents when multiplying and subtract them when dividing a nonzero power.', 'For a power raised to a power, multiply the exponents. For a product raised to a power, raise each factor to that power.', 'Parentheses matter. In (−2)² the negative sign is part of the base.', 'Write a monomial with its numerical coefficient first and one power for each variable.'],
      topics: powerCheckpointGroups.flat(), checkpointGroups: powerCheckpointGroups,
      warmupTopics: ['Evaluate a power', 'Exponent rules', 'Power of a product'] },
    { id: 'polynomials', title: 'Polynomials', pages: '129–164', summary: 'Combine matching terms, expand products, and factor out a common factor.',
      rules: ['When subtracting a polynomial, reverse the sign of each term in that polynomial.', 'Multiply a monomial by every term in the polynomial, including the constant.', 'When multiplying two binomials, multiply every term in one factor by every term in the other.', 'Factor each group, then pull out the expression that the groups have in common.'],
      topics: polynomialCheckpointGroups.flat(), checkpointGroups: polynomialCheckpointGroups,
      warmupTopics: ['Add polynomials', 'Multiply a monomial and polynomial', 'Common factors'] },
    { id: 'identities', title: 'Special products and factoring', pages: '165–200', summary: 'Expand binomial squares and cubes, and factor special products.',
      rules: ['The square of a sum is a² + 2ab + b². For a difference, the middle term is −2ab.', 'Use x³ + 3ax² + 3a²x + a³ to expand (x + a)³, including when a is negative.', 'The difference of squares a² − b² factors as (a − b)(a + b).', 'The sum of cubes a³ + b³ factors as (a + b)(a² − ab + b²). The difference a³ − b³ uses (a − b)(a² + ab + b²).'],
      topics: identityCheckpointGroups.flat(), checkpointGroups: identityCheckpointGroups,
      warmupTopics: ['Square a binomial', 'Cube a binomial', 'Difference of squares'] },
    { id: 'systems', title: 'Systems of linear equations', pages: '201–233', summary: 'Solve for two unknowns by elimination and substitution, then apply both methods to word problems.',
      rules: ['Check a solution by substituting the same pair into both equations. The point where the lines cross satisfies both.', 'In substitution, replace a variable with an equivalent expression from the other equation.', 'In elimination, scale equations when needed, then add or subtract to cancel one variable.', 'Give each unknown a name, then write one equation for each condition in the word problem.'],
      topics: systemCheckpointGroups.flat(), checkpointGroups: systemCheckpointGroups,
      warmupTopics: ['Check a system solution', 'Systems of equations', 'Substitute in a system'] },
  ];

  const capstone = {
    id: 'algebra-final', title: 'Algebra Final', questionCount: 12, passMark: 10,
    summary: 'Mix skills from all six chapters in one untimed challenge.',
    topics: ['Rational numbers', 'Two-step equations', 'Read a graph', 'Direct proportionality', 'Exponent rules',
      'Power of a power', 'Subtract polynomials', 'Multiply binomials', 'Square a binomial', 'Difference of cubes',
      'Substitute in a system', 'Scale and eliminate'],
  };

  const allTemplates = [...templates, ...courseTemplates];
  const sprintTemplates = [...templates, ...courseTemplates.filter(template => template.sprint)];
  // These templates are separate from seeded Daily, Duel, and lesson decks.
  const varietyTemplates = [
    { tier: 0, skill: 'basics', name: 'Opposite numbers', build(n) {
      const value = n(-99, 99);
      return { instruction: 'Find the opposite number.', expression: signed(value), answer: -value,
        hint: 'The opposite is the same distance from zero, on the other side.',
        explanation: `${signed(value)} + (${signed(-value)}) = 0.`, valid: value !== 0 };
    } },
    { tier: 0, skill: 'basics', name: 'Parentheses first', build(n) {
      const a = n(1, 9), b = n(2, 8), c = n(2, 6);
      return { instruction: 'Evaluate the expression.', expression: `(${a} + ${b}) × ${c}`, answer: (a + b) * c,
        hint: 'Add inside the parentheses first.', explanation: `${a + b} × ${c} = ${(a + b) * c}.`, valid: true };
    } },
    { tier: 0, skill: 'basics', name: 'Missing numerator', build(n) {
      const a = n(1, 9), b = a + n(1, 8), k = n(2, 5);
      return { instruction: 'Find the missing numerator x.', expression: `${a}/${b} = x/${b * k}`, answer: a * k,
        hint: 'Use the same multiplier for both the numerator and denominator.',
        explanation: `The denominator was multiplied by ${k}. Multiply ${a} by ${k} to get ${a * k}.`, valid: true };
    } },
    { tier: 1, skill: 'functions', name: 'Input from output', build(n) {
      const a = n(2, 7), x = n(-8, 8), b = n(-8, 8), output = a * x + b;
      return { instruction: 'Which input x gives the stated output?', expression: `f(x) = ${linear(a, b)}; f(x) = ${signed(output)}`,
        answer: x, hint: 'Set the expression equal to the output, then undo the addition and multiplication.',
        explanation: `Undo the constant term to get ${a}x = ${signed(a * x)}. Divide by ${a} to get x = ${signed(x)}.`, valid: true };
    } },
    { tier: 1, skill: 'equations', name: 'Unknown in a proportion', build(n) {
      const a = n(2, 8), b = a + n(1, 6), k = n(2, 6);
      return { instruction: 'Find the missing denominator x.', expression: `${a * k}/x = ${a}/${b}`, answer: b * k,
        hint: 'Find how the numerator on the right was scaled to get the one on the left.',
        explanation: `The left numerator is ${k} times the right numerator, so x = ${b} × ${k} = ${b * k}.`, valid: true };
    } },
    { tier: 1, skill: 'polynomials', name: 'Read a coefficient', build(n) {
      const a = n(-9, 9), b = n(-9, 9), c = n(1, 9);
      return { instruction: 'What is the coefficient of x²?', expression: `${term(a, 'x²')}${add(b, 'x')}${add(c)}`, answer: a,
        hint: 'Look for the signed number multiplying x².', explanation: `The x² term is ${term(a, 'x²')}, so its coefficient is ${signed(a)}.`,
        valid: a !== 0 && b !== 0 };
    } },
    { tier: 2, skill: 'functions', name: 'Slope from an equation', build(n) {
      const a = n(-12, 12), b = n(2, 9), c = n(-16, 16);
      return { instruction: 'Find the slope of this line.', expression: `${term(a, 'x')} + ${b}y = ${signed(c)}`, answer: `${-a}/${b}`,
        hint: 'Isolate y. The coefficient of x in the result is the slope.',
        explanation: `Move the x term to the right, then divide by ${b}. The slope is ${signed(-a)}/${b}.`, valid: a !== 0 };
    } },
    { tier: 2, skill: 'advanced', name: 'Sum of quadratic roots', build(n) {
      const a = n(-9, 9), b = n(-9, 9);
      return { instruction: 'Find the sum of the two roots.', expression: `x²${add(-a - b, 'x')}${add(a * b)} = 0`, answer: a + b,
        hint: 'For a monic quadratic, the sum of the roots is the negative of the x coefficient.',
        explanation: `The roots are ${signed(a)} and ${signed(b)}, whose sum is ${signed(a + b)}.`, valid: a !== b };
    } },
    { tier: 2, skill: 'functions', name: 'Parallel line intercept', build(n) {
      const a = n(-6, 6), x = n(-6, 6), y = n(-12, 12), b = n(-9, 9), intercept = y - a * x;
      return { instruction: 'Find the y-intercept of the parallel line through the point.',
        expression: `y = ${linear(a, b)}; (${signed(x)}, ${signed(y)})`, answer: intercept,
        hint: 'Keep the original slope and substitute the given point to find the constant.',
        explanation: `The slope is ${signed(a)}. Subtract the slope times the point’s x-coordinate from its y-coordinate to get ${signed(intercept)}.`,
        valid: a !== 0 && x !== 0 && intercept !== b };
    } },
  ];
  const variedSprintTemplates = [...sprintTemplates, ...varietyTemplates];
  // Original exercises based on the Grade 7 chapters on powers, identities, and systems.
  const multiStepTemplates = [
    { tier: 1, skill: 'equations', name: 'Distribute on both sides', build(n) {
      const a = n(2, 6), c = a + n(1, 4), b = n(-6, 6), d = n(-6, 6), x = n(-12, 12);
      const offset = (a - c) * x + a * b - c * d;
      return { instruction: 'Find x.', expression: `${a}(${linear(1, b)}) = ${c}(${linear(1, d)})${offset ? add(offset) : ''}`,
        answer: x, hint: 'Expand both sides before collecting the x terms.',
        explanation: `Expanding and collecting terms gives ${term(a - c, 'x')} = ${signed(offset + c * d - a * b)}, so x = ${signed(x)}.`,
        valid: b !== 0 && d !== 0 && b !== d };
    } },
    { tier: 1, skill: 'powers', name: 'Compound exponent rules', build(n) {
      const a = n(2, 7), b = n(2, 5), c = n(2, 4), d = n(1, 5);
      return { instruction: 'Simplify. What is the exponent of x?', expression: `x^${a} × (x^${b})^${c} ÷ x^${d},  x ≠ 0`,
        answer: a + b * c - d, hint: 'Multiply the inner and outer exponents first.',
        explanation: `The power of the power gives x^${b * c}. The final exponent is ${a} + ${b * c} − ${d} = ${a + b * c - d}.`, valid: true };
    } },
    { tier: 2, skill: 'equations', name: 'Clear two denominators', build(n) {
      const p = n(2, 6), q = n(7, 11), left = n(-5, 5), right = n(-5, 5), x = n(-15, 15);
      const b = p * left - x, d = q * right - x;
      return { instruction: 'Find x.', expression: `(${linear(1, b)})/${p} + (${linear(1, d)})/${q} = ${signed(left + right)}`,
        answer: x, hint: `Multiply the equation by ${p * q} to clear both denominators.`,
        explanation: `After clearing denominators and collecting terms, ${p + q}x = ${signed((p + q) * x)}, so x = ${signed(x)}.`,
        valid: b !== 0 && d !== 0 && b !== d };
    } },
    { tier: 2, skill: 'identities', name: 'Subtract squared binomials', build(n) {
      const a = n(-9, 9), b = n(-9, 9), x = n(-15, 15);
      const coefficient = 2 * (a - b), right = coefficient * x + a ** 2 - b ** 2;
      return { instruction: 'Find x.', expression: `(${linear(1, a)})² − (${linear(1, b)})² = ${signed(right)}`,
        answer: x, hint: 'Expand the squares. The x² terms cancel.',
        explanation: `After cancellation, ${term(coefficient, 'x')} = ${signed(coefficient * x)}, so x = ${signed(x)}.`,
        valid: a !== 0 && b !== 0 && a !== b };
    } },
    { tier: 2, skill: 'systems', name: 'Eliminate with two multipliers', build(n) {
      const a = n(2, 7), b = n(2, 5), c = n(2, 7), d = n(6, 9), x = n(-8, 8), y = n(-8, 8);
      const m = a * x + b * y, k = c * x + d * y, determinant = a * d - b * c;
      return { instruction: 'Find x and y. Enter x, y.', expression: `${term(a, 'x')}${add(b, 'y')} = ${signed(m)}; ${term(c, 'x')}${add(d, 'y')} = ${signed(k)}`,
        answer: [x, y], hint: `Multiply the first equation by ${d} and the second by ${b}, then subtract.`,
        explanation: `Eliminating y gives ${term(determinant, 'x')} = ${signed(d * m - b * k)}. Substituting x = ${signed(x)} into the first equation gives y = ${signed(y)}.`,
        valid: determinant !== 0 && d % b !== 0 };
    } },
  ];
  const multiStepSprintTemplates = [...variedSprintTemplates, ...multiStepTemplates];
  function story(expression, instruction, answer, hint, explanation, russian) {
    return { expression, instruction, answer, hint, explanation, wordProblem: russian, valid: true };
  }

  const storyTemplates = [
    { tier: 0, skill: 'basics', name: 'Packing art kits', build(n) {
      const kits = n(4, 12), each = n(3, 9);
      return story(`A workshop has ${kits * each} markers. The teacher puts ${each} markers in each kit.`,
        'How many kits can the teacher fill?', kits, 'Divide the total by the number in one kit.',
        `${kits * each} ÷ ${each} = ${kits} kits.`,
        ['Наборы для рисования', `В мастерской ${kits * each} маркеров. В каждый набор кладут по ${each} маркеров.`, 'Сколько наборов можно собрать?', 'Разделите общее число маркеров на число маркеров в наборе.']);
    } },
    { tier: 0, skill: 'basics', name: 'After-school practice', build(n) {
      const start = n(12, 39), extra = n(6, 24);
      return story(`A drummer practiced ${extra} more minutes today than yesterday. Today’s session lasted ${start + extra} minutes.`,
        'How many minutes did the drummer practice yesterday?', start, 'Subtract the extra minutes from today’s total.',
        `${start + extra} − ${extra} = ${start} minutes.`,
        ['Репетиция', `Сегодня барабанщик репетировал ${start + extra} мин. Это на ${extra} мин больше, чем вчера.`, 'Сколько минут он репетировал вчера?', 'Вычтите добавившееся время из сегодняшнего.']);
    } },
    { tier: 1, skill: 'equations', name: 'Printing posters', build(n) {
      const fee = n(3, 9), each = n(2, 6), posters = n(4, 13);
      return story(`A print shop charges a setup fee of ${fee} credits plus ${each} credits per poster. The bill is ${fee + each * posters} credits.`,
        'How many posters were printed?', posters, 'Remove the setup fee, then divide by the price per poster.',
        `Let x be the number of posters. Solve ${each}x + ${fee} = ${fee + each * posters} to get x = ${posters}.`,
        ['Печать плакатов', `В типографии берут ${fee} жет. за подготовку и по ${each} жет. за плакат. Счёт составил ${fee + each * posters} жет.`, 'Сколько плакатов напечатали?', 'Вычтите плату за подготовку и разделите остаток на цену плаката.']);
    } },
    { tier: 1, skill: 'equations', name: 'Scaling lemonade', build(n) {
      const size = n(3, 7), cups = n(2, 5), batches = n(2, 6);
      return story(`A recipe uses ${cups} cups of water for ${size} servings. Mira wants to make ${size * batches} servings.`,
        'How many cups of water does Mira need?', cups * batches, 'Find how many times larger the batch is.',
        `${size * batches} ÷ ${size} = ${batches}, so multiply ${cups} by ${batches} to get ${cups * batches} cups.`,
        ['Рецепт лимонада', `На ${size} порц. лимонада нужно ${cups} ст. воды. Мира хочет приготовить ${size * batches} порц.`, 'Сколько стаканов воды ей нужно?', 'Найдите, во сколько раз увеличилось число порций.']);
    } },
    { tier: 2, skill: 'systems', name: 'Museum tickets', build(n) {
      const adults = n(3, 10), children = n(4, 13), childPrice = n(2, 6), adultPrice = childPrice + n(2, 5);
      const total = adults + children, revenue = adults * adultPrice + children * childPrice;
      return story(`A museum sold ${total} tickets for ${revenue} credits. Adult tickets cost ${adultPrice} credits and child tickets cost ${childPrice}.`,
        'How many adult tickets were sold?', adults, 'Imagine every ticket was a child ticket. Each adult ticket adds the difference in price.',
        `All-child revenue would be ${total * childPrice}. Divide the extra ${revenue - total * childPrice} credits by ${adultPrice - childPrice} to get ${adults} adult tickets.`,
        ['Билеты в музей', `Музей продал ${total} билетов на ${revenue} жет. Взрослый билет стоит ${adultPrice} жет., детский — ${childPrice} жет.`, 'Сколько продали взрослых билетов?', 'Представьте, что все билеты детские. Каждый взрослый билет добавляет разницу в цене.']);
    } },
    { tier: 2, skill: 'advanced', name: 'Community garden', build(n) {
      const width = n(3, 12), difference = n(2, 7), length = width + difference;
      return story(`A rectangular garden covers ${width * length} m². Its length is ${difference} m greater than its width.`,
        'What is the width in metres?', width, 'Find two positive factors of the area that differ by the stated amount.',
        `${width} × ${length} = ${width * length} and ${length} − ${width} = ${difference}, so the width is ${width} m.`,
        ['Общественный сад', `Площадь прямоугольного сада — ${width * length} м². Его длина на ${difference} м больше ширины.`, 'Чему равна ширина в метрах?', 'Найдите два положительных множителя площади с нужной разностью.']);
    } },
  ];
  const storySprintTemplates = [...variedSprintTemplates, ...storyTemplates];
  const extraStoryTemplates = [
    { tier: 0, skill: 'basics', name: 'Books back on the shelf', build(n) {
      const remaining = n(8, 24), borrowed = n(5, 14), returned = n(2, borrowed - 1);
      return story(`A librarian lent out ${borrowed} books, then put ${returned} returned books back. Now the shelf holds ${remaining} books.`,
        'How many books were on the shelf at the start?', remaining + borrowed - returned,
        'Undo the returns first, then undo the loans.',
        `${remaining} − ${returned} + ${borrowed} = ${remaining + borrowed - returned} books.`,
        ['Книги на полке', `С полки выдали ${borrowed} книг, а затем вернули ${returned}. Теперь на полке ${remaining} книг.`, 'Сколько книг было на полке сначала?', 'Вычтите возвращённые книги, затем прибавьте выданные.']);
    } },
    { tier: 0, skill: 'basics', name: 'Robotics club fundraiser', build(n) {
      const boxes = n(3, 10), badges = n(4, 12), extras = n(2, 9);
      return story(`A robotics club packed ${boxes} boxes with ${badges} badges in each. It had ${extras} loose badges left over.`,
        'How many badges did the club have in all?', boxes * badges + extras,
        'Count the badges in the boxes, then add the loose badges.',
        `${boxes} × ${badges} + ${extras} = ${boxes * badges + extras} badges.`,
        ['Значки клуба робототехники', `Клуб упаковал ${boxes} коробок по ${badges} значков. Ещё ${extras} значков осталось вне коробок.`, 'Сколько значков было у клуба всего?', 'Умножьте число коробок на число значков в каждой и прибавьте остаток.']);
    } },
    { tier: 1, skill: 'equations', name: 'Market discount', build(n) {
      const rate = n(2, 5) * 10, original = n(4, 12) * 10, discount = original * rate / 100;
      return story(`A market stall takes ${rate}% off a backpack that normally costs ${original} credits.`,
        'What is the sale price in credits?', original - discount,
        'Calculate the discount, then subtract it from the original price.',
        `The discount is ${discount} credits. The sale price is ${original} − ${discount} = ${original - discount} credits.`,
        ['Скидка на рынке', `На рюкзак ценой ${original} жет. действует скидка ${rate}%.`, 'Сколько жетонов стоит рюкзак со скидкой?', 'Найдите сумму скидки и вычтите её из исходной цены.']);
    } },
    { tier: 1, skill: 'functions', name: 'Cycling to the park', build(n) {
      const rate = n(2, 7), distance = n(3, 9), time = n(2, 9);
      return story(`At the start of a ride on a loop, Noor’s trip meter already showed ${distance} km. Noor then rode ${rate} km each quarter hour. The meter now shows ${distance + rate * time} km.`,
        'How many quarter hours did Noor ride after the start?', time,
        'Subtract the starting reading, then divide by the distance ridden each quarter hour.',
        `(${distance + rate * time} − ${distance}) ÷ ${rate} = ${time} quarter hours.`,
        ['Поездка на велосипеде', `В начале поездки счётчик показывал ${distance} км. Нур проезжал по ${rate} км за четверть часа. Сейчас счётчик показывает ${distance + rate * time} км.`, 'Сколько четвертей часа длилась поездка?', 'Вычтите начальное показание и разделите разность на расстояние за четверть часа.']);
    } },
    { tier: 2, skill: 'equations', name: 'Comparing workshop plans', build(n) {
      const lower = n(4, 12), faster = n(4, 9), slower = n(1, faster - 2), hours = n(3, 10);
      const higher = lower + (faster - slower) * hours;
      return story(`Workshop A charges ${lower} credits to book and ${faster} per hour. Workshop B charges ${higher} to book and ${slower} per hour.`,
        'After how many hours do the plans cost the same?', hours,
        'Divide the difference in booking fees by the difference in hourly rates.',
        `(${higher} − ${lower}) ÷ (${faster} − ${slower}) = ${hours} hours.`,
        ['Сравнение тарифов', `В мастерской A бронь стоит ${lower} жет., час — ${faster} жет. В мастерской B бронь стоит ${higher} жет., час — ${slower} жет.`, 'При каком числе часов цены совпадут?', 'Разделите разницу в цене брони на разницу в почасовой оплате.']);
    } },
    { tier: 2, skill: 'systems', name: 'Bikes and trikes', build(n) {
      const bikes = n(4, 12), trikes = n(3, 10), total = bikes + trikes, wheels = 2 * bikes + 3 * trikes;
      return story(`A rental stand has ${total} vehicles, all two-wheel bikes or three-wheel trikes. Together they have ${wheels} wheels.`,
        'How many trikes are at the stand?', trikes,
        'Count how many wheels there would be if every vehicle had two. Each trike adds one more.',
        `${wheels} − 2 × ${total} = ${trikes} extra wheels, so there are ${trikes} trikes.`,
        ['Велосипеды в прокате', `В прокате ${total} велосипедов: двухколёсные и трёхколёсные. Всего у них ${wheels} колёс.`, 'Сколько в прокате трёхколёсных велосипедов?', 'У каждого велосипеда есть хотя бы два колеса. Лишнее колесо соответствует одному трёхколёсному велосипеду.']);
    } },
  ];
  const expandedSprintTemplates = [...storySprintTemplates, ...extraStoryTemplates];
  const rankedStories = [...storyTemplates, ...extraStoryTemplates];
  // Original scenarios modeled on Grade 7 topics: linear equations, functions, and systems.
  const wordProblemBank = [
    ['Bus transfer', 'equations', n => {
      const first = n(8, 24), moved = n(4, 12);
      return [`Two buses carry the same number of students after ${moved} move from the second bus to the first. The first bus started with ${first} students.`,
        'How many students started on the second bus?', first + 2 * moved, 'The buses match after one gains and the other loses the same number.',
        `The buses end with ${first + moved} each. The second started with ${first + moved} + ${moved} students.`,
        ['Пересадка', `В первом автобусе было ${first} учеников. После того как ${moved} учеников перешли из второго автобуса в первый, их стало поровну.`, 'Сколько учеников было во втором автобусе?', 'Второй автобус потерял столько же учеников, сколько первый прибавил.']];
    }],
    ['Drone altitude', 'functions', n => {
      const start = n(12, 35), rise = n(2, 8), minutes = n(3, 10);
      return [`A drone is ${start} metres above the ground. It climbs ${rise} metres each minute until it reaches ${start + rise * minutes} metres.`,
        'How many minutes does the climb take?', minutes, 'Subtract the starting height before dividing by the climb rate.',
        `(${start + rise * minutes} − ${start}) ÷ ${rise} = ${minutes} minutes.`,
        ['Высота дрона', `Дрон поднялся с ${start} м до ${start + rise * minutes} м, набирая по ${rise} м высоты за минуту.`, 'Сколько минут он набирал высоту?', 'Разделите изменение высоты на скорость подъёма.']];
    }],
    ['Stage perimeter', 'equations', n => {
      const width = n(3, 12), extra = n(2, 9);
      return [`A rectangular stage is ${extra} metres longer than it is wide. A cable ${4 * width + 2 * extra} metres long runs once around its edge.`,
        'How wide is the stage in metres?', width, 'The perimeter is twice the sum of the width and length.',
        `Half the perimeter is ${2 * width + extra}. Subtract ${extra} and divide by two to get ${width} m.`,
        ['Периметр сцены', `Длина прямоугольной сцены на ${extra} м больше ширины. По её краю проложен кабель длиной ${4 * width + 2 * extra} м.`, 'Какова ширина сцены в метрах?', 'Половина периметра равна сумме длины и ширины.']];
    }],
    ['Locker numbers', 'equations', n => {
      const first = n(8, 45);
      return [`Three lockers have consecutive numbers. Their numbers add up to ${3 * first + 3}.`,
        'What is the smallest locker number?', first, 'The middle number is one larger than the smallest and one smaller than the largest.',
        `${3 * first + 3} ÷ 3 = ${first + 1}, so the smallest number is ${first}.`,
        ['Номера шкафчиков', `Три шкафчика имеют последовательные номера. Сумма номеров равна ${3 * first + 3}.`, 'Какой номер самый маленький?', 'Средний номер равен среднему арифметическому трёх номеров.']];
    }],
    ['Relay teammates', 'systems', n => {
      const slower = n(18, 30), gap = n(2, 8);
      return [`Two runners complete their relay legs in a total of ${2 * slower - gap} seconds. The faster runner takes ${gap} seconds less.`,
        'How many seconds does the faster runner take?', slower - gap, 'Add the time difference to the total to obtain twice the slower time.',
        `The slower time is (${2 * slower - gap} + ${gap}) ÷ 2 = ${slower}. The faster time is ${slower - gap} seconds.`,
        ['Эстафета', `Два бегуна пробежали свои этапы за ${2 * slower - gap} с суммарно. Первый потратил на ${gap} с меньше второго.`, 'За сколько секунд пробежал первый бегун?', 'Прибавьте разницу ко времени обоих бегунов, чтобы получить удвоенное время второго.']];
    }],
    ['Concert seating', 'equations', n => {
      const rows = n(4, 13), seats = n(7, 16), empty = n(2, 6);
      return [`A hall has equal rows of ${seats} seats. There are ${rows * seats - empty} people seated and ${empty} empty seats.`,
        'How many rows are in the hall?', rows, 'Add the occupied and empty seats to find the total.',
        `(${rows * seats - empty} + ${empty}) ÷ ${seats} = ${rows} rows.`,
        ['Места в зале', `В каждом ряду зала по ${seats} мест. Занято ${rows * seats - empty} мест, свободно ${empty}.`, 'Сколько рядов в зале?', 'Сложите занятые и свободные места и разделите на число мест в ряду.']];
    }],
    ['Tracking the tide', 'functions', n => {
      const rate = n(3, 9), hours = n(2, 7), depth = n(35, 72);
      return [`A harbour depth gauge falls from ${depth + rate * hours} cm to ${depth} cm in ${hours} hours, at a constant rate.`,
        'How many centimetres does the reading fall each hour?', rate, 'Divide the total fall by the elapsed hours.',
        `(${depth + rate * hours} − ${depth}) ÷ ${hours} = ${rate} cm per hour.`,
        ['Уровень воды', `Показание глубиномера упало с ${depth + rate * hours} см до ${depth} см за ${hours} ч с постоянной скоростью.`, 'На сколько сантиметров в час падало показание?', 'Разделите общее изменение на число часов.']];
    }],
    ['Making a mosaic', 'systems', n => {
      const red = n(3, 14), ratio = n(2, 5), extra = n(2, 8);
      return [`A mosaic has ${(ratio + 1) * red + extra} red and blue tiles in all. There are ${extra} more blue tiles than ${ratio} times the number of red tiles.`,
        'How many red tiles are there?', red, 'Remove the extra blue tiles before dividing the remaining total into equal parts.',
        `(${(ratio + 1) * red + extra} − ${extra}) ÷ ${ratio + 1} = ${red} red tiles.`,
        ['Мозаика', `В мозаике ${(ratio + 1) * red + extra} красных и синих плиток. Синих на ${extra} больше, чем ${ratio}-кратное число красных.`, 'Сколько красных плиток?', 'Уберите лишние синие плитки и разделите остаток на равные части.']];
    }],
    ['Saving for a telescope', 'equations', n => {
      const weekly = n(4, 12), weeks = n(4, 11), short = n(2, weekly - 1), cost = weekly * weeks - short;
      return [`A student starts with no savings and puts away ${weekly} credits each week. A telescope costs ${cost} credits.`,
        'What is the minimum number of weeks the student must save?', weeks,
        'Round up to the first whole week that meets the price.',
        `${weekly * (weeks - 1)} credits are too few. After ${weeks} weeks the student has ${weekly * weeks}.`,
        ['Копим на телескоп', `У ученика нет сбережений. Он откладывает по ${weekly} жет. в неделю. Телескоп стоит ${cost} жет.`, 'За сколько недель он накопит нужную сумму?', 'Найдите первое целое число недель, за которое накопится нужная сумма.']];
    }],
    ['Refilling the tank', 'equations', n => {
      const full = n(40, 90), used = n(4, 16), refill = n(1, used - 1);
      return [`A tank was full. After ${used} litres were used and ${refill} litres added, it contained ${full - used + refill} litres.`,
        'How many litres did the full tank hold?', full, 'Reverse the refill and then the usage.',
        `${full - used + refill} − ${refill} + ${used} = ${full} litres.`,
        ['Заполнение бака', `Бак был полон. Из него взяли ${used} л, затем долили ${refill} л. В баке стало ${full - used + refill} л.`, 'Сколько литров было в полном баке?', 'Вычтите долитую воду и прибавьте израсходованную.']];
    }],
    ['Café cup sizes', 'systems', n => {
      const small = n(5, 15), large = n(4, 12);
      return [`A café poured ${small + large} drinks, all in either 2-decilitre or 5-decilitre cups. It used ${2 * small + 5 * large} decilitres in total.`,
        'How many 5-decilitre cups were filled?', large, 'Start with two decilitres per cup. A large cup adds three more.',
        `(${2 * small + 5 * large} − 2 × ${small + large}) ÷ 3 = ${large} large cups.`,
        ['Стаканы в кафе', `В кафе наполнили ${small + large} стаканов ёмкостью 2 или 5 дл. Всего разлили ${2 * small + 5 * large} дл.`, 'Сколько наполнили стаканов ёмкостью 5 дл?', 'Считайте по 2 дл на стакан. Каждый большой стакан добавляет ещё 3 дл.']];
    }],
    ['Trail meeting point', 'equations', n => {
      const speedA = n(3, 6), speedB = n(2, 5), hours = n(2, 5);
      return [`Two hikers start ${(speedA + speedB) * hours} km apart and walk toward each other. Their speeds are ${speedA} and ${speedB} km/h.`,
        'After how many hours do they meet?', hours, 'Add their speeds to find how fast the gap closes.',
        `${(speedA + speedB) * hours} ÷ (${speedA} + ${speedB}) = ${hours} hours.`,
        ['Встреча на тропе', `Два туриста вышли навстречу друг другу с расстояния ${(speedA + speedB) * hours} км. Их скорости — ${speedA} и ${speedB} км/ч.`, 'Через сколько часов они встретятся?', 'Сложите скорости, чтобы найти скорость сближения.']];
    }],
  ].map(([name, skill, build]) => ({ name, skill, tier: 1, build: n => story(...build(n)) }));

  const storedStoryTemplates = [...rankedStories, ...wordProblemBank];
  if (typeof module !== 'undefined' && module.exports) require('./story-variants.js');
  const storyVariants = globalThis.RushStoryVariants;

  function generateStoryVariants() {
    // Only the catalog uses these wider ranges. Historical Sprint decks keep their original inputs.
    const maximums = {
      'Packing art kits': [52, 29], 'After-school practice': [76, 43],
      'Printing posters': [24, 10, 23], 'Scaling lemonade': [19, 13, 14],
      'Community garden': [48, 30], 'Books back on the shelf': [41, 22],
      'Robotics club fundraiser': [18, 19, 12], 'Market discount': [9, 170],
      'Cycling to the park': [7, 24, 16], 'Bikes and trikes': [45, 37],
      'Bus transfer': [49, 35], 'Drone altitude': [58, 9, 16],
      'Stage perimeter': [44, 32], 'Locker numbers': [1207],
      'Relay teammates': [59, 34], 'Concert seating': [22, 38, 6],
      'Tracking the tide': [15, 13, 95], 'Making a mosaic': [27, 8, 13],
      'Saving for a telescope': [29, 19], 'Café cup sizes': [55, 39],
      'Trail meeting point': [8, 8, 32],
    };
    return Object.fromEntries(storedStoryTemplates.map(template => {
      const random = seededRandom(`story-variants-v1:${template.name}`);
      const unique = new Set();
      const rows = [];
      const limits = maximums[template.name] || [];
      for (let attempt = 0; rows.length < 1000 && attempt < 100000; attempt++) {
        const inputs = [];
        const question = template.build((min, max) => {
          const value = min + Math.floor(random() * ((limits[inputs.length] ?? max) - min + 1));
          inputs.push(value);
          return value;
        }, random);
        if (!question.valid || !Number.isSafeInteger(question.answer) || question.answer <= 0) continue;
        const key = `${question.instruction}|${question.expression}`;
        if (unique.has(key)) continue;
        unique.add(key);
        rows.push(inputs);
      }
      if (rows.length !== 1000) throw new Error(`Insufficient unique variants for ${template.name}: ${rows.length}`);
      return [template.name, rows];
    }));
  }

  const practiceTemplates = [...allTemplates, ...varietyTemplates, ...multiStepTemplates, ...rankedStories, ...wordProblemBank];

  const russianSprintTopics = {
    'Distribute on both sides': ['Раскрытие скобок в обеих частях', 'Найдите x.', 'Раскройте скобки и соберите слагаемые с x в одной части.'],
    'Compound exponent rules': ['Несколько свойств степеней', 'Упростите выражение. Найдите показатель степени x.', 'Перемножьте показатели в скобках, затем примените правила умножения и деления степеней.'],
    'Clear two denominators': ['Уравнение с двумя знаменателями', 'Найдите x.', 'Умножьте обе части на общий знаменатель и приведите подобные.'],
    'Subtract squared binomials': ['Разность квадратов двучленов', 'Найдите x.', 'Раскройте квадраты. Слагаемые с x² сократятся.'],
    'Eliminate with two multipliers': ['Система с двумя множителями', 'Найдите x и y. Введите x, y.', 'Уравняйте коэффициенты при y, затем вычтите одно уравнение из другого.'],
    'Opposite numbers': ['Противоположные числа', 'Найдите противоположное число.', 'Поменяйте знак числа.'],
    'Parentheses first': ['Действия в скобках', 'Вычислите значение выражения.', 'Сначала сложите числа в скобках, затем умножьте.'],
    'Missing numerator': ['Неизвестный числитель', 'Найдите числитель x.', 'Умножьте числитель и знаменатель на одно и то же число.'],
    'Input from output': ['Аргумент по значению функции', 'Найдите аргумент x по значению функции.', 'Приравняйте выражение к указанному значению и решите уравнение.'],
    'Unknown in a proportion': ['Неизвестный знаменатель', 'Найдите знаменатель x.', 'Найдите, во сколько раз изменился числитель, и так же измените знаменатель.'],
    'Read a coefficient': ['Коэффициент многочлена', 'Найдите коэффициент при x².', 'Возьмите число перед x² вместе с его знаком.'],
    'Slope from an equation': ['Наклон по уравнению', 'Найдите угловой коэффициент прямой.', 'Выразите y. Коэффициент при x будет угловым коэффициентом.'],
    'Sum of quadratic roots': ['Сумма корней', 'Найдите сумму двух корней.', 'Возьмите коэффициент при x с противоположным знаком.'],
    'Parallel line intercept': ['Пересечение параллельной прямой с осью', 'Найдите координату y точки пересечения параллельной прямой с осью y.', 'Сохраните наклон и подставьте координаты заданной точки.'],
    Substitution: ['Подстановка', text => text.replace(/^Evaluate when /, 'Вычислите значение выражения при '), 'Подставьте указанное число вместо x и сначала выполните умножение.'],
    'One-step equations': ['Уравнения в одно действие', 'Найдите x.', 'Выполните обратное действие с обеими частями уравнения, чтобы оставить x.'],
    'Like terms': ['Подобные слагаемые', 'Выберите равносильное выражение.', 'Сложите коэффициенты при x, оставив свободное слагаемое без изменений.'],
    'Distributive property': ['Распределительный закон', 'Раскройте скобки.', 'Умножьте каждое слагаемое в скобках на множитель перед ними.'],
    'Two-step equations': ['Уравнения в два действия', 'Найдите x.', 'Перенесите свободное слагаемое в другую часть, изменив знак. Затем разделите обе части на коэффициент при x.'],
    'Variables on both sides': ['Переменная в обеих частях', 'Найдите x.', 'Соберите слагаемые с x в одной части, а числа — в другой. Затем разделите обе части на коэффициент при x.'],
    'Linear inequalities': ['Линейные неравенства', 'Выберите решение неравенства.', 'Выразите x. При делении обеих частей на отрицательное число поменяйте знак неравенства на противоположный.'],
    Slope: ['Угловой коэффициент', 'Найдите угловой коэффициент прямой через эти точки.', 'Разделите разность координат y на разность координат x, вычитая в одном и том же порядке.'],
    'Systems of equations': ['Системы уравнений', 'Найдите x и y. Введите x, y.', 'Сложите уравнения, чтобы исключить y. Найдите x и подставьте его в одно из уравнений, чтобы найти y.'],
    'Factorable quadratics': ['Квадратные уравнения', 'Найдите оба корня. Введите их через запятую.', 'Разложите левую часть на множители, затем приравняйте каждый множитель к нулю.'],
    'Rational numbers': ['Рациональные числа', 'Сложите дроби.', 'При одинаковых знаменателях сложите числители и оставьте общий знаменатель.'],
    'Function values': ['Значение функции', text => text.replace(/^Find /, 'Найдите '), 'Подставьте число из условия вместо x и вычислите значение функции.'],
    'Evaluate a power': ['Вычисление степени', 'Вычислите значение степени.', 'Возведите в степень всё число в скобках вместе с его знаком.'],
    'Exponent rules': ['Свойства степеней', 'Найдите пропущенный показатель степени.', 'При умножении степеней с одинаковым основанием показатели складываются, а при делении — вычитаются.'],
    'Multiply monomials': ['Умножение одночленов', 'Перемножьте одночлены.', 'Перемножьте коэффициенты и сложите показатели степени при x.'],
    'Multiply binomials': ['Умножение двучленов', 'Раскройте скобки.', 'Умножьте каждое слагаемое первого двучлена на каждое слагаемое второго и приведите подобные.'],
    'Difference of squares': ['Разность квадратов', 'Разложите разность квадратов на множители.', 'Примените формулу a² − b² = (a + b)(a − b).'],
  };

  function localizeSprintQuestion(question, language) {
    if (language !== 'ru') return question;
    if (question.wordProblem) {
      const [name, expression, instruction, hint] = question.wordProblem;
      return { ...question, name, expression, instruction, hint, explanation: question.answer === undefined ? undefined : `${hint} Ответ: ${displayAnswer(question)}.` };
    }
    if (!Object.hasOwn(russianSprintTopics, question.name)) return question;
    const [name, prompt, explanation] = russianSprintTopics[question.name];
    return { ...question, name, hint: explanation,
      explanation: question.answer === undefined ? undefined : `${explanation} Ответ: ${displayAnswer(question)}.`,
      instruction: typeof prompt === 'function' ? prompt(question.instruction) : prompt,
      expression: question.name === 'Slope' ? question.expression.replace(' and ', ' и ') : question.expression };
  }
  const firstDailyWithCourseTopics = '2026-12-16';
  const courseChallengeSlots = [
    ['Substitution', 'One-step equations', 'Rational numbers'],
    ['Intercepts', 'Evaluate a power'],
    ['Like terms', 'Distributive property'],
    ['Two-step equations', 'Variables on both sides'],
    ['Exponent rules', 'Multiply monomials', 'Power of a power', 'Standard form of a monomial'],
    ['Function values', 'Unlike denominators', 'Read a graph', 'Direct proportionality'],
    ['Slope', 'Linear inequalities', 'Factorable quadratics'],
    ['Multiply binomials', 'Factor by grouping'],
    ['Square a binomial', 'Difference of squares', 'Difference of cubes', 'Sum of cubes'],
    ['Systems of equations', 'Substitute in a system', 'Scale and eliminate'],
  ];

  function nextQuestion(random, seen, { tier, skill, topic, sprint, practice, sprintVersion = 5, rankedStory, storyOnly, strictSkill, typed = false, recentTopics = [] } = {}) {
    const sprintPool = sprintVersion >= 6 ? multiStepSprintTemplates
      : sprintVersion === 5 ? variedSprintTemplates : sprintVersion === 1 ? sprintTemplates : sprintVersion === 2 ? variedSprintTemplates
      : sprintVersion === 3 ? storySprintTemplates : rankedStory === undefined ? expandedSprintTemplates
      : rankedStory ? rankedStories : variedSprintTemplates;
    const pool = storyOnly ? storedStoryTemplates : practice ? practiceTemplates : skill || topic ? allTemplates : sprint ? sprintPool : templates;
    const available = pool.filter(template => (tier === undefined || template.tier === tier)
      && (!skill || templateSkill(template) === skill || (!strictSkill && template.skill === skill))
      && (!topic || topic === template.name));
    if (!available.length) throw new RangeError('Choose a supported algebra skill.');
    const fresh = recentTopics.length ? available.filter(template => !recentTopics.includes(template.name)) : available;
    const number = (min, max) => min + Math.floor(random() * (max - min + 1));
    const recycle = practice ? new Map() : null;
    for (let attempt = 0; attempt < 300; attempt++) {
      const candidates = fresh.length && attempt < 240 ? fresh : available;
      const template = candidates[number(0, candidates.length - 1)];
      const variants = (storyOnly || practice) && storyVariants[template.name];
      const inputs = variants && variants[number(0, variants.length - 1)];
      let index = 0;
      const { valid, ...contents } = template.build(inputs ? () => inputs[index++] : number, random);
      if (!valid || (typed && contents.choices)) continue;
      const question = { ...contents, name: template.name, level: levels[template.tier], skill: templateSkill(template) };
      const key = `${question.instruction}|${question.expression}`;
      if (seen.has(key)) {
        recycle?.set(key, question);
        continue;
      }
      seen.add(key);
      return question;
    }
    if (recycle?.size) {
      for (const key of seen) {
        if (!recycle.has(key)) continue;
        seen.delete(key);
        seen.add(key);
        return recycle.get(key);
      }
    }
    throw new Error('This set of algebra problems is complete.');
  }

  function rankedSprintQuestion(seed, seen, answered, recentTopics, { typed = false } = {}) {
    const sprintVersion = Number(/^v([2-7]):/.exec(seed)?.[1] || 1);
    // Preserve the story cadence for previously issued version 4 tickets.
    const rankedStory = answered % 4 === 2 + hashText(seed) % 2;
    return nextQuestion(seededRandom(`${seed}:${answered}`), seen, {
      tier: Math.min(2, Math.floor(answered / 4)), sprint: true, sprintVersion, rankedStory, recentTopics, typed,
    });
  }

  const sprintTopicWindow = seed => !seed || /^v[67]:/.test(seed) ? 5 : 3;

  function challenge(seed) {
    const [mode, scope] = seed.split(':');
    const useCourse = (mode === 'daily' && scope >= firstDailyWithCourseTopics) || (mode === 'duel' && scope?.startsWith('v2-'));
    if (useCourse) {
      const random = seededRandom(`rush-v2:${seed}`);
      const seen = new Set();
      return courseChallengeSlots.map(topics => nextQuestion(random, seen, { topic: topics[Math.floor(random() * topics.length)] }));
    }
    const random = seededRandom(`rush-v1:${seed}`);
    const seen = new Set();
    return [0, 0, 1, 1, 1, 1, 2, 2, 2, 2].map(tier => nextQuestion(random, seen, { tier }));
  }

  function challengeCode(deck) {
    const questions = deck.map(({ name, level, instruction, expression, answer, choices, graph, unordered }) =>
      [name, level, instruction, expression, answer, choices, graph, Boolean(unordered)]);
    return hashText(JSON.stringify(questions)).toString(36).toUpperCase().padStart(7, '0');
  }

  function lessonDeck(lesson, random = Math.random) {
    const seen = new Set();
    const [warmup, ...topics] = lesson.topics;
    const order = lesson.checkpointGroups
      ? lesson.checkpointGroups.map(group => group[Math.floor(random() * group.length)])
      : [warmup, ...shuffle(topics, random)];
    return Array.from({ length: lesson.questionCount || 5 }, (_, index) => nextQuestion(random, seen, { topic: order[index % order.length] }));
  }

  function focusDeck(skillIds, random = Math.random) {
    const seen = new Set();
    const skillTiers = skillIds.map(skill => {
      const tiers = [...new Set(allTemplates.filter(template => templateSkill(template) === skill).map(template => template.tier))];
      return tiers.sort((a, b) => a - b);
    });
    return [0, 1].flatMap(pass => skillIds.map((skill, index) => {
      const tiers = skillTiers[index];
      return nextQuestion(random, seen, { skill, tier: tiers[pass] ?? tiers[0], strictSkill: true });
    }));
  }

  function displayAnswer(question) {
    return Array.isArray(question.answer) ? question.answer.map(signed).join(', ') : signed(question.answer);
  }

  function sprintChoices(question) {
    if (question.choices) return question.choices;

    let candidates;
    if (Array.isArray(question.answer)) {
      const [x, y] = question.answer;
      candidates = [[y, x], [-x, -y], [x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1],
        [x + 1, y + 1], [x - 1, y - 1]].map(pair => {
        if (question.unordered) pair.sort((a, b) => a - b);
        return pair.map(signed).join(', ');
      });
    } else {
      const [top, bottom] = rational(question.answer).map(Number);
      candidates = [-top, top - 1, top + 1, top - 2, top + 2, top - bottom, top + bottom]
        .map(numerator => fraction(numerator, bottom));
      const commonError = rational(question.commonError?.value);
      if (commonError) candidates.push(fraction(...commonError.map(Number)));
    }

    const random = seededRandom(`sprint-choices:${question.instruction}:${question.expression}`);
    const wrong = [...new Set(candidates)].filter(value => !matches(question, value));
    return shuffle([displayAnswer(question), ...shuffle(wrong, random).slice(0, 3)], random);
  }

  globalThis.RushMath = { skills, course, capstone, workedExamples, alternateExamples, nextQuestion, rankedSprintQuestion, sprintTopicWindow, localizeSprintQuestion, challenge, challengeCode, lessonDeck, focusDeck, validAnswerFormat, matches, mistakeTip, displayAnswer, sprintChoices, generateStoryVariants };
})();
