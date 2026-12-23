// The demo's logic, with no DOM so a test can run it. The package comes in as an argument:
// the page passes the real built package, the test passes the source.

const WHO = ['p1', 'p2'];

/** Plain-language reasons a rule said no. */
function refusalText(reason, type, names, reporterName) {
  switch (reason) {
    case 'notReporter':
      return type === 'resultConfirmed'
        ? "Refused: you can't confirm your own report. The other player confirms."
        : `Refused: ${reporterName ?? 'the first reporter'} reported the first rack, so only ${reporterName ?? 'they'} can report or undo racks. If you disagree, sort it out at the table.`;
    case 'matchComplete':
      return 'Refused: the match is already decided. Nobody can add or undo racks now; fixing a result is for the tournament director, outside this package.';
    case 'noSuchRack':
      return 'Refused: there is no rack to undo.';
    case 'notComplete':
      return 'Refused: nobody has won the match yet, so there is nothing to confirm.';
    case 'alreadyConfirmed':
      return 'Refused: this result is already confirmed and final.';
    default:
      return `Refused (${reason}).`;
  }
}

export function createDemo(lib, { raceTo, names }) {
  const setup = {
    v: lib.CONTRACT_VERSION,
    id: 'demo',
    players: [
      { id: WHO[0], name: names[0] },
      { id: WHO[1], name: names[1] },
    ],
    raceTo,
  };
  const events = [];
  let seq = 0;
  let refusal = null;

  const current = () => lib.reduceMatch(setup, events).state;
  const nameOf = (id) => (id === null ? null : id === WHO[0] ? names[0] : names[1]);

  // The page makes ids and times; the package never does. Time here is a made-up count of
  // milliseconds, which is all a demo needs.
  function send(by, rest) {
    seq += 1;
    const event = {
      v: lib.CONTRACT_VERSION,
      id: `e${String(seq)}`,
      matchId: setup.id,
      by: WHO[by],
      at: seq * 1000,
      ...rest,
    };
    const result = lib.applyEvent(current(), event);
    if (result.ok) {
      events.push(event);
      refusal = null;
    } else {
      refusal = {
        reason: result.reason,
        text: refusalText(result.reason, event.type, names, nameOf(current().reporter)),
      };
    }
  }

  return {
    rackWon(by, winner) {
      send(by, { type: 'rackWon', rack: current().racks.length + 1, winner: WHO[winner] });
    },
    undo(by) {
      send(by, { type: 'rackVoided', rack: current().racks.length });
    },
    confirm(by) {
      send(by, { type: 'resultConfirmed' });
    },
    view() {
      const s = current();
      const [a, b] = s.score;
      const winner = nameOf(s.winner);
      const reporter = nameOf(s.reporter);
      const other = s.reporter === WHO[0] ? names[1] : names[0];
      const line = `${names[0]} ${String(a)} to ${String(b)} ${names[1]}`;
      let summary = `In progress: first to ${String(raceTo)} racks wins. ${line}.`;
      if (s.status === 'provisional') {
        summary = `${winner} has won, ${line}. Provisional until ${other} confirms.`;
      } else if (s.status === 'confirmed') {
        summary = `Final: ${winner} won, ${line}, confirmed by ${other}.`;
      }
      return {
        names,
        raceTo,
        score: s.score,
        status: s.status,
        winner,
        reporter,
        summary,
        events: [...events],
        refusal,
      };
    },
  };
}
