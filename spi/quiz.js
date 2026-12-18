/*
 * Quiz logic for index.html. Plain JavaScript, no dependencies, no network
 * requests. Progress is kept only in this browser's localStorage.
 */
(function () {
  'use strict';

  var data = window.SPI_QUIZ_DATA;
  var app = document.getElementById('quiz-app');
  if (!data || !app) return;

  var QUESTIONS = data.QUESTIONS;
  var TOPICS = data.TOPICS;
  var BY_ID = {};
  QUESTIONS.forEach(function (q) { BY_ID[q.id] = q; });

  var STORE_KEY = 'spiQuiz.v1';
  var ALL = 'all';
  var LETTERS = ['A', 'B', 'C', 'D'];
  var TOTAL_IN_GUIDE = 139;

  /* ---------- state ---------- */

  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function freshState() {
    return {
      order: QUESTIONS.map(function (q) { return q.id; }), // question order
      optOrder: {},   // id -> permutation of [0,1,2,3]
      answers: {},    // id -> index into the question's original options
      topic: ALL,
      current: null,  // id of the question on screen
      view: 'question'
    };
  }

  function load() {
    var s = freshState();
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return s;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return s;

      // Keep only what still matches the current question set.
      if (Array.isArray(saved.order)) {
        var seen = {};
        var order = saved.order.filter(function (id) {
          if (!BY_ID[id] || seen[id]) return false;
          seen[id] = true;
          return true;
        });
        QUESTIONS.forEach(function (q) { if (!seen[q.id]) order.push(q.id); });
        s.order = order;
      }
      if (saved.answers && typeof saved.answers === 'object') {
        Object.keys(saved.answers).forEach(function (id) {
          var v = saved.answers[id];
          if (BY_ID[id] && v === Math.floor(v) && v >= 0 && v <= 3) s.answers[id] = v;
        });
      }
      if (saved.optOrder && typeof saved.optOrder === 'object') {
        Object.keys(saved.optOrder).forEach(function (id) {
          var p = saved.optOrder[id];
          if (BY_ID[id] && Array.isArray(p) && p.slice().sort().join('') === '0123') s.optOrder[id] = p;
        });
      }
      if (saved.topic === ALL || TOPICS.indexOf(saved.topic) !== -1) s.topic = saved.topic;
      if (BY_ID[saved.current]) s.current = saved.current;
      if (saved.view === 'results') s.view = 'results';
    } catch (e) { /* storage blocked or corrupt: start fresh */ }
    return s;
  }

  function save() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  var state = load();

  function visibleIds() {
    return state.order.filter(function (id) {
      return state.topic === ALL || BY_ID[id].topic === state.topic;
    });
  }

  function optionOrder(id) {
    if (!state.optOrder[id]) state.optOrder[id] = shuffled([0, 1, 2, 3]);
    return state.optOrder[id];
  }

  function tally(ids) {
    var answered = 0, correct = 0;
    ids.forEach(function (id) {
      if (state.answers[id] !== undefined) {
        answered++;
        if (state.answers[id] === BY_ID[id].answer) correct++;
      }
    });
    return { total: ids.length, answered: answered, correct: correct };
  }

  function pct(a, b) { return b ? Math.round((100 * a) / b) : 0; }

  /* ---------- DOM helpers ---------- */

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === false || v === null || v === undefined) return;
        if (k === 'class') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'html') node.innerHTML = v; // only ever our own question data
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), v);
        else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, v);
      });
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  function focusLater(node) {
    if (node) window.requestAnimationFrame(function () { node.focus(); });
  }

  /* ---------- fixed controls ---------- */

  var topicSelect = document.getElementById('topic-filter');
  var scoreEl = document.getElementById('score');
  var progressEl = document.getElementById('progress');
  var stage = document.getElementById('quiz-stage');
  var statusEl = document.getElementById('quiz-status');

  topicSelect.appendChild(el('option', { value: ALL, text: 'All topics (' + QUESTIONS.length + ')' }));
  TOPICS.forEach(function (t) {
    var n = QUESTIONS.filter(function (q) { return q.topic === t; }).length;
    topicSelect.appendChild(el('option', { value: t, text: t + ' (' + n + ')' }));
  });
  topicSelect.value = state.topic;

  topicSelect.addEventListener('change', function () {
    state.topic = topicSelect.value;
    state.current = null;
    state.view = 'question';
    save();
    render();
  });

  document.getElementById('shuffle-btn').addEventListener('click', function () {
    state.order = shuffled(state.order);
    state.current = null;
    state.view = 'question';
    save();
    render();
    announce('Question order shuffled.');
    focusLater(document.getElementById('q-title'));
  });

  document.getElementById('reset-btn').addEventListener('click', function () {
    if (!window.confirm('Clear all your answers and start again?')) return;
    var topic = state.topic;
    state = freshState();
    state.topic = topic;
    save();
    render();
    announce('Progress cleared.');
    focusLater(document.getElementById('q-title'));
  });

  function announce(msg) { statusEl.textContent = msg; }

  function renderScore(ids) {
    var t = tally(ids);
    scoreEl.innerHTML = '';
    scoreEl.appendChild(el('span', null, [
      document.createTextNode('Score: '),
      el('strong', { text: t.correct + ' / ' + t.answered }),
      document.createTextNode(t.answered ? ' correct (' + pct(t.correct, t.answered) + '%)' : ' correct')
    ]));
    scoreEl.appendChild(el('span', null, [
      document.createTextNode('Answered: '),
      el('strong', { text: t.answered + ' of ' + t.total })
    ]));
    progressEl.max = t.total || 1;
    progressEl.value = t.answered;
    progressEl.setAttribute('aria-label', 'Answered ' + t.answered + ' of ' + t.total + ' questions');
  }

  /* ---------- question view ---------- */

  function go(id, view) {
    state.current = id;
    state.view = view || 'question';
    save();
    render();
    focusLater(document.getElementById(state.view === 'results' ? 'results-title' : 'q-title'));
  }

  function renderQuestion(ids) {
    if (ids.indexOf(state.current) === -1) {
      // Resume at the first unanswered question in this filter.
      var firstOpen = ids.filter(function (id) { return state.answers[id] === undefined; })[0];
      state.current = firstOpen || ids[0];
    }
    var q = BY_ID[state.current];
    var pos = ids.indexOf(q.id);
    var chosen = state.answers[q.id];
    var done = chosen !== undefined;
    var order = optionOrder(q.id);
    var name = 'opt-' + q.id;

    var checkBtn = el('button', { type: 'submit', class: 'btn', text: 'Check answer', disabled: true });

    var opts = el('div', { class: 'opts' });
    order.forEach(function (origIdx, shown) {
      var input = el('input', {
        type: 'radio', name: name, value: String(origIdx), id: name + '-' + shown,
        disabled: done, checked: done && chosen === origIdx,
        onchange: function () { checkBtn.disabled = false; }
      });
      var cls = 'opt';
      var mark = null;
      if (done && origIdx === q.answer) {
        cls += ' is-correct';
        mark = el('span', { class: 'mark', text: '✓ Correct answer' });
      } else if (done && origIdx === chosen) {
        cls += ' is-wrong';
        mark = el('span', { class: 'mark', text: '✗ Your answer' });
      }
      opts.appendChild(el('label', { class: cls, for: name + '-' + shown }, [
        input,
        el('span', { class: 'letter', text: LETTERS[shown] + '.' }),
        el('span', { class: 'txt', html: q.options[origIdx] }),
        mark
      ]));
    });

    var prevBtn = el('button', {
      type: 'button', class: 'btn quiet', text: '← Previous', disabled: pos === 0,
      onclick: function () { go(ids[pos - 1]); }
    });
    var isLast = pos === ids.length - 1;
    var nextBtn = el('button', {
      type: 'button', class: done ? 'btn' : 'btn quiet',
      text: isLast ? 'See results' : (done ? 'Next question →' : 'Skip →'),
      onclick: function () { if (isLast) go(q.id, 'results'); else go(ids[pos + 1]); }
    });

    var feedback = null;
    if (done) {
      var right = chosen === q.answer;
      feedback = el('div', { class: 'feedback ' + (right ? 'ok' : 'bad'), id: 'feedback', tabindex: '-1' }, [
        el('h3', { text: right ? 'Correct' : 'Not quite' }),
        el('div', { html: q.explain }),
        el('p', { class: 'guide-ref', text: 'This is problem ' + q.n + ' of ' + TOTAL_IN_GUIDE + ' in the full guide.' })
      ]);
    }

    var form = el('form', {
      class: 'card' + (done ? ' answered' : ''), novalidate: true,
      onsubmit: function (ev) {
        ev.preventDefault();
        if (done) return;
        var picked = form.querySelector('input[name="' + name + '"]:checked');
        if (!picked) return;
        state.answers[q.id] = Number(picked.value);
        save();
        render();
        announce(state.answers[q.id] === q.answer ? 'Correct.' : 'Not quite. The correct answer is marked.');
        focusLater(document.getElementById('feedback'));
      }
    }, [
      el('div', { class: 'q-head' }, [
        el('span', { class: 'q-topic', text: q.topic }),
        el('span', { text: 'Question ' + (pos + 1) + ' of ' + ids.length })
      ]),
      el('fieldset', null, [
        el('legend', { id: 'q-title', tabindex: '-1', html: q.q }),
        opts
      ]),
      feedback,
      el('div', { class: 'q-actions' }, [
        prevBtn,
        el('span', { class: 'spacer' }),
        done ? null : checkBtn,
        nextBtn
      ])
    ]);

    stage.innerHTML = '';
    stage.appendChild(form);
  }

  /* ---------- results view ---------- */

  function renderResults(ids) {
    var t = tally(ids);
    var rows = [];
    var topics = state.topic === ALL ? TOPICS : [state.topic];
    topics.forEach(function (topic) {
      var tt = tally(ids.filter(function (id) { return BY_ID[id].topic === topic; }));
      rows.push(el('tr', null, [
        el('th', { scope: 'row', text: topic }),
        el('td', { text: tt.correct + ' / ' + tt.answered }),
        el('td', { text: String(tt.total - tt.answered) })
      ]));
    });

    var missed = ids.filter(function (id) {
      return state.answers[id] !== undefined && state.answers[id] !== BY_ID[id].answer;
    });
    var open = ids.filter(function (id) { return state.answers[id] === undefined; });

    var actions = el('div', { class: 'q-actions' }, [
      open.length ? el('button', {
        type: 'button', class: 'btn', text: 'Answer the ' + open.length + ' you skipped',
        onclick: function () { go(open[0]); }
      }) : null,
      missed.length ? el('button', {
        type: 'button', class: 'btn secondary', text: 'Review the ' + missed.length + ' you missed',
        onclick: function () { go(missed[0]); }
      }) : null,
      el('button', {
        type: 'button', class: 'btn quiet', text: 'Back to questions',
        onclick: function () { go(ids[0]); }
      })
    ]);

    var card = el('section', { class: 'card results', 'aria-labelledby': 'results-title' }, [
      el('h2', { id: 'results-title', tabindex: '-1', text: 'Your results', style: 'margin-top:0' }),
      el('p', { class: 'big-score', text: t.correct + ' / ' + t.answered + (t.answered ? ' (' + pct(t.correct, t.answered) + '%)' : '') }),
      el('p', { class: 'meta', text: t.answered + ' of ' + t.total + ' questions answered' + (state.topic === ALL ? '' : ' in ' + state.topic) + '.' }),
      el('div', { class: 'table-scroll' }, [
        el('table', null, [
          el('caption', { text: 'Score by topic' }),
          el('thead', null, [el('tr', null, [
            el('th', { scope: 'col', text: 'Topic' }),
            el('th', { scope: 'col', text: 'Correct' }),
            el('th', { scope: 'col', text: 'Not answered' })
          ])]),
          el('tbody', null, rows)
        ])
      ]),
      el('p', { text: 'Topics with the most misses are the ones to reread first. Redo a missed question a couple of days later, without looking at the explanation.' }),
      actions
    ]);

    stage.innerHTML = '';
    stage.appendChild(card);
  }

  /* ---------- render ---------- */

  function render() {
    var ids = visibleIds();
    renderScore(ids);
    if (state.view === 'results') renderResults(ids);
    else renderQuestion(ids);
  }

  app.hidden = false;
  render();
  save();
})();
