import * as lib from './pool-match/index.js';
import { createDemo } from './model.js';

const $ = (id) => document.getElementById(id);
let demo;

function phone() {
  return Number(document.querySelector('input[name="phone"]:checked').value);
}

function render() {
  const v = demo.view();
  const [n0, n1] = v.names;
  $('p0').textContent = `${n0}'s phone`;
  $('p1').textContent = `${n1}'s phone`;
  $('win0').textContent = `${n0} won this rack`;
  $('win1').textContent = `${n1} won this rack`;
  $('score').textContent =
    `${n0} ${String(v.score[0])} – ${String(v.score[1])} ${n1}   (race to ${String(v.raceTo)})`;
  const badge = $('status-badge');
  badge.dataset.status = v.status;
  badge.textContent = {
    inProgress: 'In progress',
    provisional: 'Provisional',
    confirmed: 'Confirmed',
  }[v.status];
  $('summary').textContent = v.summary;
  $('reporter').textContent = v.reporter
    ? `${v.reporter} is the reporter for this match.`
    : 'Nobody has reported a rack yet.';
  $('refusal').textContent = v.refusal ? v.refusal.text : '';
  $('events').textContent = v.events.length
    ? JSON.stringify(v.events, null, 2)
    : 'Nothing yet. Press a button.';
}

function start() {
  const clean = (id, fallback) => $(id).value.trim().toUpperCase().slice(0, 3) || fallback;
  const raceTo = Math.min(9, Math.max(1, Math.floor(Number($('race').value)) || 3));
  demo = createDemo(lib, { raceTo, names: [clean('name0', 'AJ'), clean('name1', 'BK')] });
  render();
}

$('setup').addEventListener('submit', (e) => {
  e.preventDefault();
  start();
});
$('win0').addEventListener('click', () => {
  demo.rackWon(phone(), 0);
  render();
});
$('win1').addEventListener('click', () => {
  demo.rackWon(phone(), 1);
  render();
});
$('undo').addEventListener('click', () => {
  demo.undo(phone());
  render();
});
$('confirm').addEventListener('click', () => {
  demo.confirm(phone());
  render();
});

start();
