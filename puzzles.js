// MORPH CODE — Puzzle Data (Stage 1 Modules + Stage 3 Rush Hour Boards)

window.MORPH_DATA = {
  // Stage 1: Cipher modules that reveal the 4-digit PIN (default: 4729)
  cipherModules: [
    {
      id: 'mod-alpha',
      code: 'MOD-01',
      title: 'Binary Pulse',
      clue: '0100 → 4 | 0111 → 7',
      answerDigits: '4 7',
      hint: 'First two PIN digits: 4 and 7'
    },
    {
      id: 'mod-beta',
      code: 'MOD-02',
      title: 'Shift Matrix',
      clue: 'C(3) - 1 = ?',
      answerDigits: '2',
      hint: 'Third PIN digit: 2'
    },
    {
      id: 'mod-gamma',
      code: 'MOD-03',
      title: 'Prime Lock',
      clue: '3² = ?',
      answerDigits: '9',
      hint: 'Fourth PIN digit: 9'
    }
  ],
  vaultPin: '4729',

  // Stage 3: 6x6 Rush Hour boards
  // Coordinates: row (0..5), col (0..5), dir: 'h' | 'v', len: 2 | 3
  // Target car: id 'X', dir 'h', row 2, len 2
  rushHourBoards: {
    green: [
      {
        name: 'Sector Green-A',
        vehicles: [
          { id: 'X', row: 2, col: 0, len: 2, dir: 'h', color: 'target' },
          { id: 'A', row: 0, col: 2, len: 3, dir: 'v', color: 'amber' },
          { id: 'B', row: 1, col: 3, len: 2, dir: 'h', color: 'cyan' },
          { id: 'C', row: 2, col: 4, len: 2, dir: 'v', color: 'violet' },
          { id: 'D', row: 4, col: 3, len: 2, dir: 'h', color: 'teal' },
          { id: 'E', row: 3, col: 0, len: 2, dir: 'v', color: 'blue' },
          { id: 'F', row: 5, col: 0, len: 3, dir: 'h', color: 'lime' }
        ]
      },
      {
        name: 'Sector Green-B',
        vehicles: [
          { id: 'X', row: 2, col: 0, len: 2, dir: 'h', color: 'target' },
          { id: 'A', row: 0, col: 0, len: 2, dir: 'v', color: 'cyan' },
          { id: 'B', row: 0, col: 1, len: 2, dir: 'h', color: 'blue' },
          { id: 'C', row: 0, col: 3, len: 3, dir: 'v', color: 'amber' },
          { id: 'D', row: 1, col: 4, len: 2, dir: 'h', color: 'teal' },
          { id: 'E', row: 2, col: 5, len: 3, dir: 'v', color: 'violet' },
          { id: 'F', row: 3, col: 1, len: 2, dir: 'h', color: 'lime' },
          { id: 'G', row: 4, col: 0, len: 2, dir: 'v', color: 'pink' },
          { id: 'H', row: 4, col: 2, len: 2, dir: 'v', color: 'indigo' },
          { id: 'I', row: 5, col: 3, len: 2, dir: 'h', color: 'orange' }
        ]
      }
    ],
    yellow: [
      {
        name: 'Sector Yellow-A',
        vehicles: [
          { id: 'X', row: 2, col: 1, len: 2, dir: 'h', color: 'target' },
          { id: 'A', row: 0, col: 0, len: 2, dir: 'h', color: 'cyan' },
          { id: 'B', row: 0, col: 3, len: 3, dir: 'v', color: 'amber' },
          { id: 'C', row: 1, col: 0, len: 3, dir: 'v', color: 'violet' },
          { id: 'D', row: 3, col: 1, len: 2, dir: 'v', color: 'teal' },
          { id: 'E', row: 4, col: 2, len: 2, dir: 'h', color: 'blue' },
          { id: 'F', row: 3, col: 4, len: 3, dir: 'v', color: 'lime' }
        ]
      },
      {
        name: 'Sector Yellow-B',
        vehicles: [
          { id: 'X', row: 2, col: 1, len: 2, dir: 'h', color: 'target' },
          { id: 'A', row: 0, col: 0, len: 3, dir: 'v', color: 'amber' },
          { id: 'B', row: 0, col: 3, len: 2, dir: 'v', color: 'cyan' },
          { id: 'C', row: 1, col: 4, len: 2, dir: 'h', color: 'blue' },
          { id: 'D', row: 2, col: 3, len: 2, dir: 'v', color: 'teal' },
          { id: 'E', row: 2, col: 5, len: 3, dir: 'v', color: 'violet' },
          { id: 'F', row: 3, col: 0, len: 2, dir: 'h', color: 'lime' },
          { id: 'G', row: 4, col: 2, len: 2, dir: 'v', color: 'pink' },
          { id: 'H', row: 5, col: 3, len: 3, dir: 'h', color: 'sky' }
        ]
      }
    ],
    red: [
      {
        name: 'Sector Red-A',
        vehicles: [
          { id: 'X', row: 2, col: 1, len: 2, dir: 'h', color: 'target' },
          { id: 'A', row: 0, col: 0, len: 2, dir: 'h', color: 'cyan' },
          { id: 'B', row: 0, col: 5, len: 3, dir: 'v', color: 'amber' },
          { id: 'C', row: 1, col: 0, len: 3, dir: 'v', color: 'violet' },
          { id: 'D', row: 1, col: 3, len: 3, dir: 'v', color: 'teal' },
          { id: 'E', row: 3, col: 4, len: 2, dir: 'h', color: 'lime' },
          { id: 'F', row: 4, col: 2, len: 2, dir: 'v', color: 'pink' },
          { id: 'G', row: 5, col: 3, len: 3, dir: 'h', color: 'sky' },
          { id: 'H', row: 0, col: 2, len: 2, dir: 'v', color: 'blue' }
        ]
      },
      {
        name: 'Sector Red-B',
        vehicles: [
          { id: 'X', row: 2, col: 1, len: 2, dir: 'h', color: 'target' },
          { id: 'A', row: 0, col: 0, len: 2, dir: 'h', color: 'cyan' },
          { id: 'B', row: 0, col: 2, len: 2, dir: 'v', color: 'amber' },
          { id: 'C', row: 0, col: 4, len: 2, dir: 'h', color: 'blue' },
          { id: 'D', row: 1, col: 0, len: 3, dir: 'v', color: 'violet' },
          { id: 'E', row: 1, col: 3, len: 2, dir: 'v', color: 'teal' },
          { id: 'F', row: 1, col: 5, len: 3, dir: 'v', color: 'pink' },
          { id: 'G', row: 3, col: 1, len: 2, dir: 'h', color: 'lime' },
          { id: 'H', row: 3, col: 3, len: 2, dir: 'v', color: 'orange' },
          { id: 'I', row: 4, col: 0, len: 2, dir: 'v', color: 'indigo' },
          { id: 'J', row: 5, col: 1, len: 3, dir: 'h', color: 'sky' }
        ]
      }
    ]
  }
};
