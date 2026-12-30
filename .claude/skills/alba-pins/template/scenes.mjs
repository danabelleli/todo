// What the real planner shows in each screenshot. Each scene is saved as <name>.png.
// Times are minutes after midnight (540 = 9:00). January 12, 2027 is a Tuesday.
const mint = '#d2f0dc', sky = '#d4e7fb', lilac = '#e3dafb', blossom = '#fbd9e5', butter = '#faefc4';
const block = (day, start, end, title, color, tasks = []) => ({ day: `2027-01-${day}`, start, end, title, color, tasks }); // a task: 'text', or ['text', true] when done

export default [
  { name: 'daily', width: 860, height: 960, tab: 'daily', now: [2027, 0, 12, 8, 48], scrollTo: 8.68,
    userName: 'Emma',
    goals: ['Finish the slides', ['Go for a walk', true], 'Call Grandma'],
    todos: ['Order cat food', 'Book the dentist', ['Water the plants', true], 'Return library books', 'Buy a birthday card'],
    blocks: [
      block(12, 540, 600, 'Emails', butter, [['Reply to Noa', true], ['Send the invoice', true]]),
      block(12, 610, 690, 'Finish the slides', blossom, ['Add the photos', 'Fix the last page']),
      block(12, 700, 750, 'Lunch + walk', mint),
      block(12, 760, 840, 'Client call', sky, ['Share the draft']),
      block(12, 850, 930, 'Laundry, tidy up', lilac),
    ] },
  { name: 'weekly', width: 1180, height: 900, tab: 'weekly', now: [2027, 0, 12, 8, 48], scrollTo: 8.43,
    userName: 'Emma',
    weeklyGoals: ['Plan the trip', ['Gym twice', true], 'Read before bed'],
    weeklyTodos: ['Fix the bike', 'Bake for Sunday', 'Clean the desk'],
    blocks: [
      block(11, 540, 660, 'Write', blossom), block(11, 720, 780, 'Lunch', butter), block(11, 840, 960, 'Client work', sky),
      block(12, 540, 600, 'Emails', butter), block(12, 630, 780, 'Slides', blossom), block(12, 840, 930, 'Call', sky),
      block(13, 570, 720, 'Deep work', lilac), block(13, 780, 900, 'Errands', mint),
      block(14, 540, 660, 'Write', blossom), block(14, 720, 840, 'Client work', sky),
      block(15, 600, 690, 'Emails', butter), block(15, 780, 900, 'Pottery', lilac), block(16, 600, 720, 'Market', mint),
    ] },
  // For the brain dump: tab 'braindump', and put its saved data in `extra: { key: value }` (see src/features/BrainDump.jsx).
];
