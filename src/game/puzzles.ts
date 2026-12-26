import type { AgeBand, BadgeDef, Difficulty, PuzzleDef, TrackId } from '../types';

export interface TrackMeta {
  id: TrackId;
  name: string;
  shortTag: string;
  accent: 'yellow' | 'pink' | 'white';
  tagline: string;
}

export const TRACKS: TrackMeta[] = [
  {
    id: 'python',
    name: 'Python',
    shortTag: '125 Quests',
    accent: 'yellow',
    tagline: 'Talk to Robo-Cat with super clean Python lines!',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    shortTag: '125 Quests',
    accent: 'pink',
    tagline: 'Power up web apps and teach sprites new tricks!',
  },
  {
    id: 'pygame',
    name: 'Pygame',
    shortTag: '125 Quests',
    accent: 'yellow',
    tagline: 'Build bouncing heroes, colors, and game scores!',
  },
  {
    id: 'tkinter',
    name: 'Tkinter',
    shortTag: '125 Quests',
    accent: 'pink',
    tagline: 'Design real buttons, titles, and playful windows!',
  },
  {
    id: 'html',
    name: 'HTML',
    shortTag: '500 Quests',
    accent: 'yellow',
    tagline: 'Build web pages, links, lists, and colorful cards!',
  },
];

export const UNIT_TITLES: Record<TrackId, string[]> = {
  python: [
    'Unit 1 · First Words',
    'Unit 2 · Magic Variables',
    'Unit 3 · Turbo Loops',
    'Unit 4 · Lists & Power Defs',
    'Unit 5 · King Python Arena',
  ],
  javascript: [
    'Unit 1 · Console Spark',
    'Unit 2 · Let & Score Math',
    'Unit 3 · Treasure Arrays',
    'Unit 4 · Loops & If Rules',
    'Unit 5 · King JS Arena',
  ],
  pygame: [
    'Unit 1 · Paint the Stage',
    'Unit 2 · Hero Sprites',
    'Unit 3 · Speed & Bounce',
    'Unit 4 · Arcade Scoreboards',
    'Unit 5 · King Pygame Arena',
  ],
  tkinter: [
    'Unit 1 · Window Titles',
    'Unit 2 · Big Labels',
    'Unit 3 · Clicky Buttons',
    'Unit 4 · Entry Forms',
    'Unit 5 · King GUI Arena',
  ],
  html: [
    'Unit 1 · Headings & Text',
    'Unit 2 · Buttons & Links',
    'Unit 3 · Fun Lists',
    'Unit 4 · Colorful Cards',
    'Unit 5 · King HTML Arena',
  ],
};

export function getAgeBand(age: number): AgeBand {
  if (age <= 7) return '5-7';
  if (age <= 10) return '8-10';
  return '11-14';
}

function difficultyForOrder(order: number): Difficulty {
  if (order <= 25) return 'Easy';
  if (order <= 50) return 'Medium';
  if (order <= 75) return 'Pro';
  if (order <= 100) return 'Expert';
  return 'King';
}

function xpForOrder(order: number): number {
  if (order <= 25) return 50 + (order % 5) * 5;
  if (order <= 50) return 75 + (order % 5) * 5;
  if (order <= 75) return 100 + (order % 5) * 5;
  if (order <= 100) return 125 + (order % 5) * 5;
  return 160 + (order % 5) * 10;
}

const PY_WORDS = ['Hello', 'Star', 'Cat', 'Zoom', 'Rocket', 'Jump', 'Happy', 'Spark', 'Hero', 'Glow', 'Music', 'Code', 'Magic', 'Sunny', 'Wave', 'Turbo', 'Smile', 'Power', 'Berry', 'Cloud', 'Pixel', 'Robot', 'Breeze', 'Crown', 'King'];
const JS_WORDS = ['KidsModo', 'Spark', 'Jump', 'Coin', 'Gold', 'Dash', 'Wave', 'Shine', 'Boom', 'Bolt', 'Flip', 'Glow', 'Ninja', 'Rocket', 'Ruby', 'Mint', 'Hero', 'Beat', 'Jam', 'Sync', 'Peak', 'Core', 'Star', 'Win', 'King'];
const PG_COLORS = ['pink', 'yellow', 'blue', 'green', 'purple', 'orange', 'white', 'gold', 'red'];
const PG_SHAPES: ('circle' | 'square' | 'star')[] = ['circle', 'square', 'star'];
const TK_TITLES = ['Hero App', 'Star Pad', 'Color Box', 'Game Hub', 'Pet Shop', 'Quiz Time', 'Beat Maker', 'Note Pad', 'Sky Game', 'Joy Desk', 'Fun Calc', 'Code Club', 'Robo Chat', 'Art Deck', 'Mini OS', 'King App'];
const TK_LABELS = ['Welcome!', 'Hello Coder!', 'Press Go!', 'Level Up!', 'Awesome!', 'Ready?', 'Good Job!', 'Start Quest', 'Keep Going!', 'Super Star!'];
const TK_BTN_COLORS = ['pink', 'yellow', 'blue', 'green', 'orange', 'purple'];
const TK_BTN_LABELS = ['Play Now', 'Go!', 'Launch', 'Boost', 'Start', 'Jump', 'Score', 'Next', 'Cheer', 'Win!'];
const HTML_WORDS = ['Rocket', 'Star', 'Planet', 'Rainbow', 'Galaxy', 'Pixel', 'Robot', 'Arcade', 'Castle', 'Dragon', 'Ocean', 'Comet', 'Melody', 'Jungle', 'Spark', 'Hero', 'Treasure', 'Sunny', 'Cloud', 'Crown', 'Panda', 'Laser', 'Magic', 'Adventure', 'Kingdom'];
const HTML_BTN_WORDS = ['Explore', 'Play Now', 'Visit', 'Join Club', 'Go!', 'Open Map', 'Boost', 'Launch', 'Level Up', 'Shine'];
const HTML_COLORS = ['pink', 'yellow', 'blue', 'green', 'purple', 'orange'];

function htmlDifficultyForOrder(order: number): Difficulty {
  if (order <= 100) return 'Easy';
  if (order <= 200) return 'Medium';
  if (order <= 300) return 'Pro';
  if (order <= 400) return 'Expert';
  return 'King';
}

function htmlXpForOrder(order: number): number {
  if (order <= 100) return 50 + (order % 5) * 5;
  if (order <= 200) return 75 + (order % 5) * 5;
  if (order <= 300) return 100 + (order % 5) * 5;
  if (order <= 400) return 125 + (order % 5) * 5;
  return 160 + (order % 5) * 10;
}

// Build 125 progressive puzzles for Python
function buildPythonTrack(): PuzzleDef[] {
  const list: PuzzleDef[] = [];
  for (let order = 1; order <= 125; order++) {
    const unit = Math.floor((order - 1) / 25) + 1;
    const unitTitle = UNIT_TITLES.python[unit - 1];
    const word = PY_WORDS[(order - 1) % PY_WORDS.length];
    const targetNum = 3 + ((order * 2) % 25);
    const difficulty = difficultyForOrder(order);
    const xpReward = xpForOrder(order);

    if (order === 1) {
      list.push({
        id: 'py-1',
        track: 'python',
        order,
        unit,
        unitTitle,
        title: 'Hello Robo-Cat!',
        difficulty: 'Easy',
        xpReward: 60,
        conceptTag: 'print()',
        editorLanguage: 'python',
        goal: 'Use print() to make Robo-Cat say "Hello"!',
        ageTips: {
          '5-7': 'Type print("Hello") inside the box and tap Run Code!',
          '8-10': 'In Python, print("...") displays words on screen. Put "Hello" inside quotes.',
          '11-14': 'Call print("Hello") with a string literal in quotes.',
        },
        starterCode: '# Make Robo-Cat talk!\nprint("")\n',
        solutionSnippet: 'print("Hello")',
        expectedCheck: { kind: 'py_print_contains', token: 'hello' },
      });
      continue;
    }

    if (unit === 1) {
      list.push({
        id: `py-${order}`,
        track: 'python',
        order,
        unit,
        unitTitle,
        title: `Say "${word}" #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'print()',
        editorLanguage: 'python',
        goal: `Use print() to make Robo-Cat say "${word}"!`,
        ageTips: {
          '5-7': `Type "${word}" inside the quotes of print("")!`,
          '8-10': `Put "${word}" between quotes inside print() to show it on stage.`,
          '11-14': `Pass the string literal "${word}" to print().`,
        },
        starterCode: `# Lesson ${order}: say ${word}!\nprint("")\n`,
        solutionSnippet: `print("${word}")`,
        expectedCheck: { kind: 'py_print_contains', token: word.toLowerCase() },
      });
    } else if (unit === 2) {
      const varName = order % 2 === 0 ? 'steps' : 'coins';
      list.push({
        id: `py-${order}`,
        track: 'python',
        order,
        unit,
        unitTitle,
        title: `${varName === 'steps' ? 'Move' : 'Collect'} ${targetNum} #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'variables',
        editorLanguage: 'python',
        goal: `Set ${varName} = ${targetNum} and print(${varName})!`,
        ageTips: {
          '5-7': `Change 0 to ${targetNum} and press Run!`,
          '8-10': `Store ${targetNum} in the ${varName} variable, then print it.`,
          '11-14': `Assign ${varName} = ${targetNum} and output ${varName} via print(${varName}).`,
        },
        starterCode: `# Lesson ${order}: store ${targetNum}\n${varName} = 0\nprint(${varName})\n`,
        solutionSnippet: `${varName} = ${targetNum}\nprint(${varName})`,
        expectedCheck: { kind: 'py_var_num', token: varName, num: targetNum },
      });
    } else if (unit === 3) {
      const reps = 2 + (order % 6);
      list.push({
        id: `py-${order}`,
        track: 'python',
        order,
        unit,
        unitTitle,
        title: `${word} Loop x${reps}`,
        difficulty,
        xpReward,
        conceptTag: 'for loop',
        editorLanguage: 'python',
        goal: `Loop range(${reps}) to print "${word}" ${reps} times!`,
        ageTips: {
          '5-7': `Change range(1) to range(${reps})!`,
          '8-10': `Use for i in range(${reps}): and print("${word}") inside.`,
          '11-14': `Iterate ${reps} times using range(${reps}) and emit "${word}".`,
        },
        starterCode: `# Repeat ${reps} times!\nfor i in range(1):\n    print("${word}")\n`,
        solutionSnippet: `for i in range(${reps}):\n    print("${word}")`,
        expectedCheck: { kind: 'py_loop_range', token: word.toLowerCase(), num: reps },
      });
    } else if (unit === 4) {
      if (order % 2 === 0) {
        const len = 3 + (order % 3);
        list.push({
          id: `py-${order}`,
          track: 'python',
          order,
          unit,
          unitTitle,
          title: `List Pack (${len}) #${order}`,
          difficulty,
          xpReward,
          conceptTag: 'lists',
          editorLanguage: 'python',
          goal: `Create a list named items with ${len} items and print(items)!`,
          ageTips: {
            '5-7': `Put ${len} words in [ ] separated by commas!`,
            '8-10': `Fill items = [...] with at least ${len} strings.`,
            '11-14': `Declare items as a Python list of >= ${len} elements and print(items).`,
          },
          starterCode: `# Put ${len} items inside items!\nitems = ["${word}"]\nprint(items)\n`,
          solutionSnippet: `items = [${Array.from({ length: len }, (_, i) => `"${PY_WORDS[(order + i) % PY_WORDS.length]}"`).join(', ')}]\nprint(items)`,
          expectedCheck: { kind: 'py_list_len', token: 'items', num: len },
        });
      } else {
        const fn = 'boost';
        list.push({
          id: `py-${order}`,
          track: 'python',
          order,
          unit,
          unitTitle,
          title: `Def ${word}! #${order}`,
          difficulty,
          xpReward,
          conceptTag: 'def function',
          editorLanguage: 'python',
          goal: `Write def ${fn}(): printing "${word}!" and call ${fn}()!`,
          ageTips: {
            '5-7': `Print "${word}!" inside ${fn}, then call ${fn}().`,
            '8-10': `Define def ${fn}():, indent print("${word}!"), and invoke ${fn}().`,
            '11-14': `Create and call function ${fn}() printing "${word}!".`,
          },
          starterCode: `# Complete and call ${fn}()\ndef ${fn}():\n    print("")\n\n`,
          solutionSnippet: `def ${fn}():\n    print("${word}!")\n\n${fn}()`,
          expectedCheck: { kind: 'py_def_print', token: word.toLowerCase() },
        });
      }
    } else {
      const thresh = 20 + (order % 6) * 10;
      list.push({
        id: `py-${order}`,
        track: 'python',
        order,
        unit,
        unitTitle,
        title: `King Rule: ${word} #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'if + function',
        editorLanguage: 'python',
        goal: `Set power = ${thresh + 10}, check if power >= ${thresh}:, and print("${word}!")!`,
        ageTips: {
          '5-7': `Make power bigger than ${thresh} and print "${word}!"!`,
          '8-10': `Set power above ${thresh} so the if condition triggers print("${word}!").`,
          '11-14': `Satisfy if power >= ${thresh}: by assigning power >= ${thresh} and printing "${word}!".`,
        },
        starterCode: `# King Challenge #${order}\npower = 0\nif power >= ${thresh}:\n    print("")\n`,
        solutionSnippet: `power = ${thresh + 10}\nif power >= ${thresh}:\n    print("${word}!")`,
        expectedCheck: { kind: 'py_if_threshold', token: word.toLowerCase(), num: thresh },
      });
    }
  }
  return list;
}

// Build 125 progressive puzzles for JavaScript
function buildJavaScriptTrack(): PuzzleDef[] {
  const list: PuzzleDef[] = [];
  for (let order = 1; order <= 125; order++) {
    const unit = Math.floor((order - 1) / 25) + 1;
    const unitTitle = UNIT_TITLES.javascript[unit - 1];
    const word = JS_WORDS[(order - 1) % JS_WORDS.length];
    const targetNum = 5 + ((order * 3) % 45);
    const difficulty = difficultyForOrder(order);
    const xpReward = xpForOrder(order);

    if (order === 1) {
      list.push({
        id: 'js-1',
        track: 'javascript',
        order,
        unit,
        unitTitle,
        title: 'Console Spark!',
        difficulty: 'Easy',
        xpReward: 60,
        conceptTag: 'console.log()',
        editorLanguage: 'javascript',
        goal: 'Use console.log("Hi KidsModo") to wake up the stage!',
        ageTips: {
          '5-7': 'Type Hi KidsModo inside the quotes and press Run!',
          '8-10': 'JavaScript uses console.log("...") to print messages right away.',
          '11-14': 'Invoke console.log() with the string "Hi KidsModo".',
        },
        starterCode: '// Say hi with JavaScript!\nconsole.log("");\n',
        solutionSnippet: 'console.log("Hi KidsModo");',
        expectedCheck: { kind: 'js_log_contains', token: 'kidsmodo' },
      });
      continue;
    }

    if (unit === 1) {
      list.push({
        id: `js-${order}`,
        track: 'javascript',
        order,
        unit,
        unitTitle,
        title: `Log "${word}" #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'console.log()',
        editorLanguage: 'javascript',
        goal: `Log "${word}" using console.log()!`,
        ageTips: {
          '5-7': `Type "${word}" inside the quotes!`,
          '8-10': `Place "${word}" inside console.log("...").`,
          '11-14': `Call console.log("${word}"); to print to the console.`,
        },
        starterCode: `// JS Lesson ${order}\nconsole.log("");\n`,
        solutionSnippet: `console.log("${word}");`,
        expectedCheck: { kind: 'js_log_contains', token: word.toLowerCase() },
      });
    } else if (unit === 2) {
      const varName = order % 2 === 0 ? 'score' : 'points';
      list.push({
        id: `js-${order}`,
        track: 'javascript',
        order,
        unit,
        unitTitle,
        title: `Set ${varName} = ${targetNum}`,
        difficulty,
        xpReward,
        conceptTag: 'let / const',
        editorLanguage: 'javascript',
        goal: `Set let ${varName} = ${targetNum}; and console.log(${varName});!`,
        ageTips: {
          '5-7': `Change 0 to ${targetNum}!`,
          '8-10': `Store ${targetNum} in ${varName} using let.`,
          '11-14': `Assign ${targetNum} to ${varName} and log it.`,
        },
        starterCode: `// Give ${targetNum} ${varName}!\nlet ${varName} = 0;\nconsole.log(${varName});\n`,
        solutionSnippet: `let ${varName} = ${targetNum};\nconsole.log(${varName});`,
        expectedCheck: { kind: 'js_var_num', token: varName, num: targetNum },
      });
    } else if (unit === 3) {
      const len = 3 + (order % 3);
      list.push({
        id: `js-${order}`,
        track: 'javascript',
        order,
        unit,
        unitTitle,
        title: `Gems Array (${len}) #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'arrays',
        editorLanguage: 'javascript',
        goal: `Put ${len} items inside const gems = [...] and console.log(gems);!`,
        ageTips: {
          '5-7': `Add ${len} words inside [ ] separated by commas!`,
          '8-10': `Arrays hold multiple values inside square brackets.`,
          '11-14': `Declare const gems with >= ${len} elements and log gems.`,
        },
        starterCode: `// Add ${len} gems!\nconst gems = ["ruby"];\nconsole.log(gems);\n`,
        solutionSnippet: `const gems = [${Array.from({ length: len }, (_, i) => `"${JS_WORDS[(order + i) % JS_WORDS.length]}"`).join(', ')}];\nconsole.log(gems);`,
        expectedCheck: { kind: 'js_array_len', token: 'gems', num: len },
      });
    } else if (unit === 4) {
      const reps = 3 + (order % 5);
      list.push({
        id: `js-${order}`,
        track: 'javascript',
        order,
        unit,
        unitTitle,
        title: `For Loop x${reps} #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'for loop',
        editorLanguage: 'javascript',
        goal: `Update the for loop to repeat ${reps} times (i < ${reps}) logging "${word}"!`,
        ageTips: {
          '5-7': `Change i < 1 to i < ${reps}!`,
          '8-10': `The loop stops when i reaches ${reps}!`,
          '11-14': `Set loop bound to i < ${reps} and console.log("${word}").`,
        },
        starterCode: `// Repeat ${reps} times!\nfor (let i = 0; i < 1; i++) {\n  console.log("${word}");\n}\n`,
        solutionSnippet: `for (let i = 0; i < ${reps}; i++) {\n  console.log("${word}");\n}`,
        expectedCheck: { kind: 'js_loop_count', token: word.toLowerCase(), num: reps },
      });
    } else {
      const thresh = 40 + (order % 5) * 15;
      list.push({
        id: `js-${order}`,
        track: 'javascript',
        order,
        unit,
        unitTitle,
        title: `King Win Check #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'function + if',
        editorLanguage: 'javascript',
        goal: `Inside checkWin(pts), log "${word}!" if pts >= ${thresh} and call checkWin(${thresh + 20});!`,
        ageTips: {
          '5-7': `Log "${word}!" and call checkWin(${thresh + 20})!`,
          '8-10': `Use if (pts >= ${thresh}) and pass a bigger number to checkWin().`,
          '11-14': `Write conditional branch pts >= ${thresh}, log "${word}!", and invoke with >= ${thresh}.`,
        },
        starterCode: `// King JS Challenge #${order}\nfunction checkWin(pts) {\n  if (pts >= ${thresh}) {\n    console.log("");\n  }\n}\n\ncheckWin(${thresh + 20});\n`,
        solutionSnippet: `function checkWin(pts) {\n  if (pts >= ${thresh}) {\n    console.log("${word}!");\n  }\n}\n\ncheckWin(${thresh + 20});`,
        expectedCheck: { kind: 'js_fn_if', token: word.toLowerCase(), num: thresh },
      });
    }
  }
  return list;
}

// Build 125 progressive puzzles for Pygame
function buildPygameTrack(): PuzzleDef[] {
  const list: PuzzleDef[] = [];
  for (let order = 1; order <= 125; order++) {
    const unit = Math.floor((order - 1) / 25) + 1;
    const unitTitle = UNIT_TITLES.pygame[unit - 1];
    const color = PG_COLORS[(order - 1) % PG_COLORS.length];
    const shape = PG_SHAPES[(order - 1) % PG_SHAPES.length];
    const difficulty = difficultyForOrder(order);
    const xpReward = xpForOrder(order);

    if (unit === 1) {
      const targetColor = order === 1 ? 'pink' : color;
      list.push({
        id: `pg-${order}`,
        track: 'pygame',
        order,
        unit,
        unitTitle,
        title: order === 1 ? 'Paint the Arena' : `Paint ${targetColor} #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'screen.fill()',
        editorLanguage: 'python',
        goal: `Change screen.fill("black") to "${targetColor}" (or another bright color)!`,
        ageTips: {
          '5-7': `Swap "black" for "${targetColor}"!`,
          '8-10': `screen.fill("${targetColor}") paints the whole game stage.`,
          '11-14': `Pass "${targetColor}" to screen.fill() to update the canvas surface.`,
        },
        starterCode: `# Paint your Pygame stage!\nimport pygame\nscreen.fill("black")\npygame.draw.circle(screen, "yellow", (150, 110), 28)\n`,
        solutionSnippet: `import pygame\nscreen.fill("${targetColor}")\npygame.draw.circle(screen, "yellow", (150, 110), 28)`,
        expectedCheck: { kind: 'pg_color' },
      });
    } else if (unit === 2) {
      const minR = 36 + (order % 24);
      list.push({
        id: `pg-${order}`,
        track: 'pygame',
        order,
        unit,
        unitTitle,
        title: `Hero Size ${minR}+ #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'draw.circle()',
        editorLanguage: 'python',
        goal: `Draw a hero circle with radius ${minR} or bigger!`,
        ageTips: {
          '5-7': `Change 18 to ${minR + 4}!`,
          '8-10': `The last number in draw.circle sets the sprite radius.`,
          '11-14': `Set the radius parameter >= ${minR}.`,
        },
        starterCode: `# Make the hero bigger (${minR}+)\nimport pygame\nscreen.fill("black")\npygame.draw.circle(screen, "${color}", (160, 110), 18)\n`,
        solutionSnippet: `import pygame\nscreen.fill("black")\npygame.draw.circle(screen, "${color}", (160, 110), ${minR + 4})`,
        expectedCheck: { kind: 'pg_size_min', minNum: minR },
      });
    } else if (unit === 3) {
      const sx = 3 + (order % 5);
      const sy = 2 + (order % 4);
      list.push({
        id: `pg-${order}`,
        track: 'pygame',
        order,
        unit,
        unitTitle,
        title: `Bounce (${sx}, ${sy}) #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'speed_x / motion',
        editorLanguage: 'python',
        goal: `Set speed_x = ${sx} and speed_y = ${sy} to bounce the hero!`,
        ageTips: {
          '5-7': `Change both 0s to ${sx} and ${sy}!`,
          '8-10': `speed_x moves left/right and speed_y moves up/down.`,
          '11-14': `Assign speed_x >= ${sx} and speed_y >= ${sy}.`,
        },
        starterCode: `# Bounce your hero!\nimport pygame\nscreen.fill("black")\nspeed_x = 0\nspeed_y = 0\npygame.draw.circle(screen, "${color}", (160, 110), 30)\n`,
        solutionSnippet: `import pygame\nscreen.fill("black")\nspeed_x = ${sx}\nspeed_y = ${sy}\npygame.draw.circle(screen, "${color}", (160, 110), 30)`,
        expectedCheck: { kind: 'pg_speed_min', num: sx, minNum: sy },
      });
    } else {
      const scoreTarget = 50 + (order % 10) * 25;
      const targetShape = shape === 'circle' ? 'star' : shape;
      list.push({
        id: `pg-${order}`,
        track: 'pygame',
        order,
        unit,
        unitTitle,
        title: unit === 5 ? `King Arcade #${order}` : `Scoreboard ${scoreTarget}`,
        difficulty,
        xpReward,
        conceptTag: 'game loop + score',
        editorLanguage: 'python',
        goal: `Set score = ${scoreTarget}, speed_x = 5, shape = "${targetShape}", and size = 40!`,
        ageTips: {
          '5-7': `Update score to ${scoreTarget} and shape to "${targetShape}"!`,
          '8-10': `Combine score, bounce speed, shape, and size to build your arcade.`,
          '11-14': `Configure score >= ${scoreTarget}, speed_x >= 4, shape "${targetShape}", size >= 35.`,
        },
        starterCode: `# Arcade Challenge #${order}\nimport pygame\nscreen.fill("black")\nscore = 0\nspeed_x = 2\nspeed_y = 3\nshape = "circle"\nsize = 22\npygame.draw.circle(screen, "${color}", (160, 110), size)\n`,
        solutionSnippet: `import pygame\nscreen.fill("black")\nscore = ${scoreTarget}\nspeed_x = 5\nspeed_y = 4\nshape = "${targetShape}"\nsize = 40\npygame.draw.circle(screen, "${color}", (160, 110), size)`,
        expectedCheck: { kind: 'pg_score_shape', num: scoreTarget, shape: targetShape },
      });
    }
  }
  return list;
}

// Build 125 progressive puzzles for Tkinter
function buildTkinterTrack(): PuzzleDef[] {
  const list: PuzzleDef[] = [];
  for (let order = 1; order <= 125; order++) {
    const unit = Math.floor((order - 1) / 25) + 1;
    const unitTitle = UNIT_TITLES.tkinter[unit - 1];
    const titleStr = TK_TITLES[(order - 1) % TK_TITLES.length];
    const labelStr = TK_LABELS[(order - 1) % TK_LABELS.length];
    const btnColor = TK_BTN_COLORS[(order - 1) % TK_BTN_COLORS.length];
    const btnLabel = TK_BTN_LABELS[(order - 1) % TK_BTN_LABELS.length];
    const difficulty = difficultyForOrder(order);
    const xpReward = xpForOrder(order);

    if (unit === 1) {
      list.push({
        id: `tk-${order}`,
        track: 'tkinter',
        order,
        unit,
        unitTitle,
        title: order === 1 ? 'Name Your Window' : `Title: ${titleStr} #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'root.title()',
        editorLanguage: 'python',
        goal: `Set root.title("${titleStr}") to rename the live window!`,
        ageTips: {
          '5-7': `Type "${titleStr}" inside root.title("...")!`,
          '8-10': `root.title() changes the top bar caption of your app.`,
          '11-14': `Pass a custom title string (not "Untitled") to root.title().`,
        },
        starterCode: `# Rename your app window!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("Untitled")\nroot.configure(bg="white")\n`,
        solutionSnippet: `import tkinter as tk\nroot = tk.Tk()\nroot.title("${titleStr}")\nroot.configure(bg="yellow")`,
        expectedCheck: { kind: 'tk_title' },
      });
    } else if (unit === 2) {
      list.push({
        id: `tk-${order}`,
        track: 'tkinter',
        order,
        unit,
        unitTitle,
        title: `Label "${labelStr}" #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'tk.Label()',
        editorLanguage: 'python',
        goal: `Create a tk.Label with text="${labelStr}" and .pack() it!`,
        ageTips: {
          '5-7': `Put "${labelStr}" inside text=""!`,
          '8-10': `tk.Label displays words inside your desktop window.`,
          '11-14': `Instantiate tk.Label(root, text="${labelStr}") and pack it.`,
        },
        starterCode: `# Add a Label!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("${titleStr}")\nroot.configure(bg="yellow")\nmsg = tk.Label(root, text="")\nmsg.pack()\n`,
        solutionSnippet: `import tkinter as tk\nroot = tk.Tk()\nroot.title("${titleStr}")\nroot.configure(bg="yellow")\nmsg = tk.Label(root, text="${labelStr}")\nmsg.pack()`,
        expectedCheck: { kind: 'tk_label_text' },
      });
    } else if (unit === 3) {
      list.push({
        id: `tk-${order}`,
        track: 'tkinter',
        order,
        unit,
        unitTitle,
        title: `${btnLabel} Button #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'tk.Button()',
        editorLanguage: 'python',
        goal: `Add a tk.Button with text="${btnLabel}" and bg="${btnColor}", then .pack() it!`,
        ageTips: {
          '5-7': `Type "${btnLabel}" and bg="${btnColor}"!`,
          '8-10': `tk.Button makes a real clickable button in your mini app.`,
          '11-14': `Configure tk.Button(root, text="${btnLabel}", bg="${btnColor}").pack().`,
        },
        starterCode: `# Add a clickable button!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("${titleStr}")\nroot.configure(bg="white")\ntk.Label(root, text="${labelStr}").pack()\nbtn = tk.Button(root, text="", bg="white")\nbtn.pack()\n`,
        solutionSnippet: `import tkinter as tk\nroot = tk.Tk()\nroot.title("${titleStr}")\nroot.configure(bg="white")\ntk.Label(root, text="${labelStr}").pack()\nbtn = tk.Button(root, text="${btnLabel}", bg="${btnColor}")\nbtn.pack()`,
        expectedCheck: { kind: 'tk_button_color', token: btnColor },
      });
    } else {
      list.push({
        id: `tk-${order}`,
        track: 'tkinter',
        order,
        unit,
        unitTitle,
        title: unit === 5 ? `King App Builder #${order}` : `Form App #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'Label + Entry + Button',
        editorLanguage: 'python',
        goal: `Build a full mini-app with a Label, an Entry box, and a Button all packed!`,
        ageTips: {
          '5-7': `Add tk.Entry(root).pack() between Label and Button!`,
          '8-10': `Entry lets kids type their name right inside the app window.`,
          '11-14': `Compose and pack tk.Label, tk.Entry, and tk.Button inside root.`,
        },
        starterCode: `# Build a complete app!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("${titleStr}")\nroot.configure(bg="yellow")\ntk.Label(root, text="${labelStr}").pack()\n# Add tk.Entry(root).pack() below!\n\ntk.Button(root, text="${btnLabel}", bg="pink").pack()\n`,
        solutionSnippet: `import tkinter as tk\nroot = tk.Tk()\nroot.title("${titleStr}")\nroot.configure(bg="yellow")\ntk.Label(root, text="${labelStr}").pack()\ntk.Entry(root).pack()\ntk.Button(root, text="${btnLabel}", bg="pink").pack()`,
        expectedCheck: { kind: 'tk_full_form' },
      });
    }
  }
  return list;
}

// Build 500 progressive puzzles for HTML (100 quests x 5 units -> King HTML Expert)
function buildHtmlTrack(): PuzzleDef[] {
  const list: PuzzleDef[] = [];
  for (let order = 1; order <= 500; order++) {
    const unit = Math.floor((order - 1) / 100) + 1;
    const unitTitle = UNIT_TITLES.html[unit - 1];
    const word = HTML_WORDS[(order - 1) % HTML_WORDS.length];
    const btnWord = HTML_BTN_WORDS[(order - 1) % HTML_BTN_WORDS.length];
    const cardColor = HTML_COLORS[(order - 1) % HTML_COLORS.length];
    const difficulty = htmlDifficultyForOrder(order);
    const xpReward = htmlXpForOrder(order);

    if (order === 1) {
      list.push({
        id: 'html-1',
        track: 'html',
        order,
        unit,
        unitTitle,
        title: 'Hello Web World!',
        difficulty: 'Easy',
        xpReward: 60,
        conceptTag: '<h1> heading',
        editorLanguage: 'html',
        goal: 'Write "Hello HTML!" inside the <h1></h1> heading tag!',
        ageTips: {
          '5-7': 'Type Hello HTML! right between <h1> and </h1>!',
          '8-10': 'In HTML, <h1> makes the biggest headline on your web page.',
          '11-14': 'Add text containing "Hello" inside an opening <h1> and closing </h1> tag.',
        },
        starterCode: '<!-- Make your first web headline! -->\n<h1></h1>\n',
        solutionSnippet: '<h1>Hello HTML!</h1>',
        expectedCheck: { kind: 'html_heading', token: 'hello' },
      });
      continue;
    }

    if (unit === 1) {
      if (order % 2 === 1) {
        list.push({
          id: `html-${order}`,
          track: 'html',
          order,
          unit,
          unitTitle,
          title: `Heading: ${word} #${order}`,
          difficulty,
          xpReward,
          conceptTag: '<h1> tag',
          editorLanguage: 'html',
          goal: `Put "${word}" inside an <h1></h1> heading tag!`,
          ageTips: {
            '5-7': `Type ${word} between <h1> and </h1>!`,
            '8-10': `Put "${word}" inside <h1>...</h1> to display a bold web title.`,
            '11-14': `Render "${word}" in a top-level <h1> element.`,
          },
          starterCode: `<!-- HTML Quest #${order}: Show ${word} -->\n<h1></h1>\n`,
          solutionSnippet: `<h1>${word}</h1>`,
          expectedCheck: { kind: 'html_heading', token: word.toLowerCase() },
        });
      } else {
        list.push({
          id: `html-${order}`,
          track: 'html',
          order,
          unit,
          unitTitle,
          title: `Story <p>: ${word} #${order}`,
          difficulty,
          xpReward,
          conceptTag: '<p> paragraph',
          editorLanguage: 'html',
          goal: `Write a <p> paragraph mentioning "${word}"!`,
          ageTips: {
            '5-7': `Type Welcome to ${word}! inside <p></p>!`,
            '8-10': `<p> creates a clean paragraph under your heading.`,
            '11-14': `Add text containing "${word}" inside a <p>...</p> element.`,
          },
          starterCode: `<!-- HTML Quest #${order}: Add a paragraph -->\n<h1>${word}</h1>\n<p></p>\n`,
          solutionSnippet: `<h1>${word}</h1>\n<p>Welcome to ${word}!</p>`,
          expectedCheck: { kind: 'html_paragraph', token: word.toLowerCase() },
        });
      }
    } else if (unit === 2) {
      if (order % 2 === 1) {
        list.push({
          id: `html-${order}`,
          track: 'html',
          order,
          unit,
          unitTitle,
          title: `Button: ${btnWord} #${order}`,
          difficulty,
          xpReward,
          conceptTag: '<button>',
          editorLanguage: 'html',
          goal: `Put "${btnWord}" inside a <button></button> tag!`,
          ageTips: {
            '5-7': `Type ${btnWord} between <button> and </button>!`,
            '8-10': `<button> creates a real clickable button in the browser preview.`,
            '11-14': `Create a <button> element whose label contains "${btnWord}".`,
          },
          starterCode: `<!-- HTML Quest #${order}: Add a button -->\n<h1>${word}</h1>\n<button></button>\n`,
          solutionSnippet: `<h1>${word}</h1>\n<button>${btnWord}</button>`,
          expectedCheck: { kind: 'html_button_link', token: btnWord.toLowerCase() },
        });
      } else {
        list.push({
          id: `html-${order}`,
          track: 'html',
          order,
          unit,
          unitTitle,
          title: `Web Link: ${btnWord} #${order}`,
          difficulty,
          xpReward,
          conceptTag: '<a href="...">',
          editorLanguage: 'html',
          goal: `Create a link <a href="https://kidsmodo.dev">${btnWord}</a>!`,
          ageTips: {
            '5-7': `Put https://kidsmodo.dev in href="" and ${btnWord} between <a> and </a>!`,
            '8-10': `The href="..." attribute tells an <a> link where to go.`,
            '11-14': `Set a non-empty href attribute and label containing "${btnWord}" on <a>.`,
          },
          starterCode: `<!-- HTML Quest #${order}: Add a web link -->\n<h1>${word}</h1>\n<a href=""></a>\n`,
          solutionSnippet: `<h1>${word}</h1>\n<a href="https://kidsmodo.dev">${btnWord}</a>`,
          expectedCheck: { kind: 'html_button_link', token: btnWord.toLowerCase(), num: 1 },
        });
      }
    } else if (unit === 3) {
      const len = 2 + (order % 4);
      list.push({
        id: `html-${order}`,
        track: 'html',
        order,
        unit,
        unitTitle,
        title: `${word} List (${len}) #${order}`,
        difficulty,
        xpReward,
        conceptTag: '<ul> & <li>',
        editorLanguage: 'html',
        goal: `Add at least ${len} <li>...</li> items inside the <ul> list!`,
        ageTips: {
          '5-7': `Add more <li>Name</li> lines inside <ul> until you have ${len}!`,
          '8-10': `<ul> stands for Unordered List and each bullet uses <li>...</li>.`,
          '11-14': `Include >= ${len} non-empty <li> elements inside <ul>...</ul>.`,
        },
        starterCode: `<!-- HTML Quest #${order}: Add ${len} list items -->\n<h1>${word} Pack</h1>\n<ul>\n  <li>${word}</li>\n</ul>\n`,
        solutionSnippet: `<h1>${word} Pack</h1>\n<ul>\n${Array.from({ length: len }, (_, i) => `  <li>${HTML_WORDS[(order + i) % HTML_WORDS.length]}</li>`).join('\n')}\n</ul>`,
        expectedCheck: { kind: 'html_list', num: len },
      });
    } else if (unit === 4) {
      list.push({
        id: `html-${order}`,
        track: 'html',
        order,
        unit,
        unitTitle,
        title: `Paint ${cardColor} Card #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'style color',
        editorLanguage: 'html',
        goal: `Style the card with background-color: ${cardColor};!`,
        ageTips: {
          '5-7': `Change white to ${cardColor} inside style="..."!`,
          '8-10': `Use style="background-color: ${cardColor}; color: black;" to paint the box.`,
          '11-14': `Update the inline style attribute on <div> to background-color: ${cardColor}.`,
        },
        starterCode: `<!-- HTML Quest #${order}: Paint the card ${cardColor} -->\n<div style="background-color: white; color: black;">\n  <h2>${word} Card</h2>\n</div>\n`,
        solutionSnippet: `<div style="background-color: ${cardColor}; color: black;">\n  <h2>${word} Card</h2>\n</div>`,
        expectedCheck: { kind: 'html_style_card', token: cardColor },
      });
    } else {
      list.push({
        id: `html-${order}`,
        track: 'html',
        order,
        unit,
        unitTitle,
        title: `King Page: ${word} #${order}`,
        difficulty,
        xpReward,
        conceptTag: 'full web page',
        editorLanguage: 'html',
        goal: `Build a full page with <h1>${word} Page</h1>, a <p> description, and a <button>${btnWord}</button>!`,
        ageTips: {
          '5-7': `Fill in <h1>${word} Page</h1>, write text in <p>, and add <button>${btnWord}</button>!`,
          '8-10': `Combine a heading <h1>, paragraph <p>, and clickable <button> inside your card.`,
          '11-14': `Render <h1> containing "${word}", non-empty <p>, and non-empty <button>.`,
        },
        starterCode: `<!-- King HTML Quest #${order} -->\n<div style="background-color: ${cardColor};">\n  <h1></h1>\n  <p></p>\n  <!-- Add <button>${btnWord}</button> below! -->\n</div>\n`,
        solutionSnippet: `<div style="background-color: ${cardColor};">\n  <h1>${word} Page</h1>\n  <p>Built by a King HTML Expert!</p>\n  <input type="text" placeholder="Your name" />\n  <button>${btnWord}</button>\n</div>`,
        expectedCheck: { kind: 'html_full_page', token: word.toLowerCase() },
      });
    }
  }
  return list;
}

export const PUZZLES: PuzzleDef[] = [
  ...buildPythonTrack(),
  ...buildJavaScriptTrack(),
  ...buildPygameTrack(),
  ...buildTkinterTrack(),
  ...buildHtmlTrack(),
];

export const TOTAL_PUZZLES = PUZZLES.length; // 1000! (500 core + 500 HTML)

export const BADGES: BadgeDef[] = [
  { id: 'first_spark', title: 'First Spark', description: 'Solve your very first coding puzzle!', icon: 'Sparkles', accent: 'yellow' },
  { id: 'ten_club', title: 'Ten Star Club', description: 'Complete 10 coding minigames.', icon: 'Star', accent: 'pink' },
  { id: 'fifty_hero', title: 'Half-Century Hero', description: 'Complete 50 coding minigames!', icon: 'Zap', accent: 'yellow' },
  { id: 'hundred_legend', title: '100 Quest Legend', description: 'Solve 100 minigames across KidsModo!', icon: 'Flame', accent: 'pink' },
  { id: 'python_pal', title: 'Python Pal', description: 'Complete 5 Python quests.', icon: 'Terminal', accent: 'yellow' },
  { id: 'python_king', title: 'Python King', description: 'Finish all 125 Python quests!', icon: 'Crown', accent: 'yellow' },
  { id: 'js_jumper', title: 'JS Jumper', description: 'Complete 5 JavaScript quests.', icon: 'Zap', accent: 'pink' },
  { id: 'js_king', title: 'JS King', description: 'Finish all 125 JavaScript quests!', icon: 'Crown', accent: 'pink' },
  { id: 'pygame_maker', title: 'Pygame Maker', description: 'Complete 5 Pygame quests.', icon: 'Gamepad2', accent: 'yellow' },
  { id: 'pygame_king', title: 'Arcade King', description: 'Finish all 125 Pygame quests!', icon: 'Trophy', accent: 'yellow' },
  { id: 'tkinter_builder', title: 'Tkinter Builder', description: 'Complete 5 Tkinter quests.', icon: 'Layout', accent: 'pink' },
  { id: 'tkinter_king', title: 'GUI King', description: 'Finish all 125 Tkinter quests!', icon: 'Layers', accent: 'pink' },
  { id: 'html_spark', title: 'HTML Spark', description: 'Complete 5 HTML web quests.', icon: 'Globe', accent: 'yellow' },
  { id: 'html_pro', title: 'Web Page Pro', description: 'Complete 100 HTML minigames!', icon: 'Layers', accent: 'pink' },
  { id: 'html_king', title: 'King HTML Expert', description: 'Conquer all 500 HTML minigames!', icon: 'Crown', accent: 'yellow' },
  { id: 'polyglot_kid', title: 'Polyglot Kid', description: 'Solve at least 1 quest in all 5 tracks!', icon: 'Globe', accent: 'white' },
  { id: 'practice_pro', title: 'Dojo Starter', description: 'Finish 3 Practice Dojo drills!', icon: 'Target', accent: 'yellow' },
  { id: 'honest_scholar', title: 'Honest Coder', description: 'Pass a vExam with zero violations!', icon: 'ShieldCheck', accent: 'white' },
  { id: 'king_coding_expert', title: 'King Coding Expert', description: 'Conquer all 1,000 KidsModo minigames!', icon: 'Award', accent: 'yellow' },
];

export function getPuzzlesByTrack(track: TrackId): PuzzleDef[] {
  return PUZZLES.filter((p) => p.track === track).sort((a, b) => a.order - b.order);
}

export function getPuzzlesByTrackAndUnit(track: TrackId, unit: number): PuzzleDef[] {
  return PUZZLES.filter((p) => p.track === track && p.unit === unit).sort((a, b) => a.order - b.order);
}

export function getPuzzleById(id: string): PuzzleDef | undefined {
  return PUZZLES.find((p) => p.id === id);
}
