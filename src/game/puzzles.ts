import type { AgeBand, BadgeDef, PuzzleDef, TrackId } from '../types';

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
    shortTag: 'Code Basics',
    accent: 'yellow',
    tagline: 'Talk to Robo-Cat with super clean Python lines!',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    shortTag: 'Web Magic',
    accent: 'pink',
    tagline: 'Power up web apps and teach sprites new tricks!',
  },
  {
    id: 'pygame',
    name: 'Pygame',
    shortTag: '2D Games',
    accent: 'yellow',
    tagline: 'Build bouncing heroes, colors, and game scores!',
  },
  {
    id: 'tkinter',
    name: 'Tkinter',
    shortTag: 'App Windows',
    accent: 'pink',
    tagline: 'Design real buttons, titles, and playful windows!',
  },
];

export const AVATAR_OPTIONS = [
  { id: 'cat', label: 'Robo Cat', color: '#FF5DB1' },
  { id: 'bot', label: 'Bolt Bot', color: '#FFE135' },
  { id: 'frog', label: 'Hop Frog', color: '#FFFFFF' },
  { id: 'star', label: 'Star Kid', color: '#FFE135' },
  { id: 'bear', label: 'Pixel Bear', color: '#FF5DB1' },
  { id: 'rocket', label: 'Zoom Rocket', color: '#FFFFFF' },
] as const;

export function getAgeBand(age: number): AgeBand {
  if (age <= 7) return '5-7';
  if (age <= 10) return '8-10';
  return '11-14';
}

export const PUZZLES: PuzzleDef[] = [
  // ===================== PYTHON =====================
  {
    id: 'py-1',
    track: 'python',
    order: 1,
    title: 'Hello Robo-Cat!',
    difficulty: 'Easy',
    xpReward: 60,
    conceptTag: 'print()',
    editorLanguage: 'python',
    goal: 'Use print() to make Robo-Cat say "Hello"!',
    ageTips: {
      '5-7': 'Type print("Hello") inside the box and tap Run Code!',
      '8-10': 'In Python, print("...") displays words on screen. Put "Hello" inside quotes.',
      '11-14': 'Call print("Hello") with a string literal in quotes to output text to stdout.',
    },
    starterCode: '# Make Robo-Cat talk!\nprint("")\n',
    solutionSnippet: 'print("Hello")',
  },
  {
    id: 'py-2',
    track: 'python',
    order: 2,
    title: 'Move with a Variable',
    difficulty: 'Easy',
    xpReward: 75,
    conceptTag: 'variables',
    editorLanguage: 'python',
    goal: 'Create a variable steps = 5 and print(steps) to walk 5 tiles!',
    ageTips: {
      '5-7': 'Change 0 to 5, then tap Run Code to watch Robo-Cat hop!',
      '8-10': 'Variables store numbers like a toy box. Set steps = 5 so Robo-Cat reads it.',
      '11-14': 'Assign the integer 5 to steps, then pass steps to print() so the stage advances.',
    },
    starterCode: '# Set steps to 5 to reach the star!\nsteps = 0\nprint(steps)\n',
    solutionSnippet: 'steps = 5\nprint(steps)',
  },
  {
    id: 'py-3',
    track: 'python',
    order: 3,
    title: 'Star Loop Turbo',
    difficulty: 'Medium',
    xpReward: 100,
    conceptTag: 'for loop',
    editorLanguage: 'python',
    goal: 'Use a for loop with range(4) to print "Star" 4 times!',
    ageTips: {
      '5-7': 'Type range(4) and print("Star") to grab 4 glowing stars!',
      '8-10': 'A for loop repeats code! Use for i in range(4): and indent print("Star").',
      '11-14': 'Iterate 4 times using range(4) and print "Star" on each iteration.',
    },
    starterCode: '# Collect 4 stars with a loop!\nfor i in range(1):\n    print("Star")\n',
    solutionSnippet: 'for i in range(4):\n    print("Star")',
  },
  {
    id: 'py-4',
    track: 'python',
    order: 4,
    title: 'Power-Up Function',
    difficulty: 'Expert',
    xpReward: 140,
    conceptTag: 'def function',
    editorLanguage: 'python',
    goal: 'Define def boost(): that prints "Zoom!" and call boost()!',
    ageTips: {
      '5-7': 'Make a helper named boost that says "Zoom!", then call boost().',
      '8-10': 'Functions bundle steps together! Write def boost():, print("Zoom!"), then call boost().',
      '11-14': 'Declare function boost() using def, output "Zoom!" inside, and invoke boost().',
    },
    starterCode: '# Write your own power-up function!\ndef boost():\n    print("")\n\n# Call boost() below\n',
    solutionSnippet: 'def boost():\n    print("Zoom!")\n\nboost()',
  },

  // ===================== JAVASCRIPT =====================
  {
    id: 'js-1',
    track: 'javascript',
    order: 1,
    title: 'Console Spark!',
    difficulty: 'Easy',
    xpReward: 60,
    conceptTag: 'console.log()',
    editorLanguage: 'javascript',
    goal: 'Use console.log("Hi KidsModo") to wake up the stage!',
    ageTips: {
      '5-7': 'Type Hi KidsModo inside the quotes and press Run!',
      '8-10': 'JavaScript uses console.log("...") to print messages right away.',
      '11-14': 'Invoke console.log() with the string "Hi KidsModo" to log your greeting.',
    },
    starterCode: '// Say hi with JavaScript!\nconsole.log("");\n',
    solutionSnippet: 'console.log("Hi KidsModo");',
  },
  {
    id: 'js-2',
    track: 'javascript',
    order: 2,
    title: 'Let Score Jump',
    difficulty: 'Easy',
    xpReward: 75,
    conceptTag: 'let / const',
    editorLanguage: 'javascript',
    goal: 'Set let score = 10; and log it with console.log(score);',
    ageTips: {
      '5-7': 'Change 0 to 10 so your robot collects 10 coins!',
      '8-10': 'In JS, let creates a box that holds a number. Set score to 10!',
      '11-14': 'Initialize score with let score = 10; and pass the variable into console.log().',
    },
    starterCode: '// Give the player 10 points!\nlet score = 0;\nconsole.log(score);\n',
    solutionSnippet: 'let score = 10;\nconsole.log(score);',
  },
  {
    id: 'js-3',
    track: 'javascript',
    order: 3,
    title: 'Treasure Array',
    difficulty: 'Medium',
    xpReward: 100,
    conceptTag: 'arrays',
    editorLanguage: 'javascript',
    goal: 'Create a gems array with 3 items (like "ruby", "gold", "pink") and log it!',
    ageTips: {
      '5-7': 'Put 3 gem names inside [ ] separated by commas!',
      '8-10': 'Arrays hold a list inside square brackets: ["ruby", "gold", "pink"].',
      '11-14': 'Declare const gems = [...] with at least 3 string items and call console.log(gems).',
    },
    starterCode: '// Add 3 gems inside the brackets!\nconst gems = ["ruby"];\nconsole.log(gems);\n',
    solutionSnippet: 'const gems = ["ruby", "gold", "pink"];\nconsole.log(gems);',
  },
  {
    id: 'js-4',
    track: 'javascript',
    order: 4,
    title: 'Level Up Function',
    difficulty: 'Expert',
    xpReward: 140,
    conceptTag: 'function + if',
    editorLanguage: 'javascript',
    goal: 'Write function checkWin(pts) with if (pts >= 50) logging "You Win!" and call checkWin(80).',
    ageTips: {
      '5-7': 'Check if pts >= 50, then call checkWin(80) to celebrate!',
      '8-10': 'Use if (pts >= 50) inside your function to cheer when score is big enough!',
      '11-14': 'Implement conditional branching inside checkWin(pts) and invoke checkWin(80).',
    },
    starterCode: '// Complete the winning rule!\nfunction checkWin(pts) {\n  if (pts >= 50) {\n    console.log("");\n  }\n}\n\ncheckWin(80);\n',
    solutionSnippet: 'function checkWin(pts) {\n  if (pts >= 50) {\n    console.log("You Win!");\n  }\n}\n\ncheckWin(80);',
  },

  // ===================== PYGAME =====================
  {
    id: 'pg-1',
    track: 'pygame',
    order: 1,
    title: 'Paint the Arena',
    difficulty: 'Easy',
    xpReward: 70,
    conceptTag: 'screen.fill()',
    editorLanguage: 'python',
    goal: 'Change screen.fill("black") to "pink" or "yellow" to paint your game world!',
    ageTips: {
      '5-7': 'Swap "black" for "pink" or "yellow" and watch the canvas glow!',
      '8-10': 'screen.fill() picks the background color of your Pygame window every frame.',
      '11-14': 'Pass "pink" or "yellow" (or a bright hex color) into screen.fill() to update the surface.',
    },
    starterCode: '# Paint your Pygame stage!\nimport pygame\nscreen.fill("black")\npygame.draw.circle(screen, "yellow", (150, 110), 28)\n',
    solutionSnippet: 'import pygame\nscreen.fill("pink")\npygame.draw.circle(screen, "yellow", (150, 110), 28)',
  },
  {
    id: 'pg-2',
    track: 'pygame',
    order: 2,
    title: 'Grow the Hero Ball',
    difficulty: 'Medium',
    xpReward: 95,
    conceptTag: 'draw.circle()',
    editorLanguage: 'python',
    goal: 'Draw a big circle with radius 45 or more in pygame.draw.circle!',
    ageTips: {
      '5-7': 'Change the last number 20 to 50 to make a giant bouncy hero!',
      '8-10': 'The last number in pygame.draw.circle(screen, color, pos, radius) sets the size!',
      '11-14': 'Increase the circle radius argument to >= 45 so the hero scales up on the canvas.',
    },
    starterCode: '# Make the hero circle bigger (45+)\nimport pygame\nscreen.fill("black")\npygame.draw.circle(screen, "pink", (160, 110), 20)\n',
    solutionSnippet: 'import pygame\nscreen.fill("black")\npygame.draw.circle(screen, "pink", (160, 110), 50)',
  },
  {
    id: 'pg-3',
    track: 'pygame',
    order: 3,
    title: 'Bounce Speed Turbo',
    difficulty: 'Pro',
    xpReward: 120,
    conceptTag: 'speed_x / motion',
    editorLanguage: 'python',
    goal: 'Set speed_x = 5 and speed_y = 4 so the hero bounces across the screen!',
    ageTips: {
      '5-7': 'Change the 0s to 5 and 4 to make the ball zoom and bounce!',
      '8-10': 'Games move sprites by adding speed_x and speed_y every frame!',
      '11-14': 'Assign nonzero velocity values (speed_x >= 4, speed_y >= 3) to start the bounce loop.',
    },
    starterCode: '# Give your hero bouncing speed!\nimport pygame\nscreen.fill("black")\nspeed_x = 0\nspeed_y = 0\npygame.draw.circle(screen, "yellow", (160, 110), 32)\n',
    solutionSnippet: 'import pygame\nscreen.fill("black")\nspeed_x = 5\nspeed_y = 4\npygame.draw.circle(screen, "yellow", (160, 110), 32)',
  },
  {
    id: 'pg-4',
    track: 'pygame',
    order: 4,
    title: 'Arcade Scoreboard',
    difficulty: 'Expert',
    xpReward: 150,
    conceptTag: 'game loop + score',
    editorLanguage: 'python',
    goal: 'Set score = 100, speed_x = 6, and draw a "star" or "square" hero with size >= 35!',
    ageTips: {
      '5-7': 'Set score = 100, speed_x = 6, and change shape = "star"!',
      '8-10': 'Combine variables, speed, shape, and score to build a full arcade mini-screen!',
      '11-14': 'Configure score >= 100, speed_x >= 4, and draw a square/star sprite with size >= 35.',
    },
    starterCode: '# Finish your mini Pygame arcade!\nimport pygame\nscreen.fill("black")\nscore = 0\nspeed_x = 2\nspeed_y = 3\nshape = "circle"\nsize = 24\npygame.draw.circle(screen, "pink", (160, 110), size)\n',
    solutionSnippet: 'import pygame\nscreen.fill("black")\nscore = 100\nspeed_x = 6\nspeed_y = 4\nshape = "star"\nsize = 40\npygame.draw.circle(screen, "yellow", (160, 110), size)',
  },

  // ===================== TKINTER =====================
  {
    id: 'tk-1',
    track: 'tkinter',
    order: 1,
    title: 'Name Your Window',
    difficulty: 'Easy',
    xpReward: 70,
    conceptTag: 'root.title()',
    editorLanguage: 'python',
    goal: 'Set root.title("My Game App") to rename the live desktop window!',
    ageTips: {
      '5-7': 'Type a cool name inside root.title("...") and press Run!',
      '8-10': 'root.title() sets the caption at the very top bar of your Tkinter window.',
      '11-14': 'Update root.title() with a non-empty app title string (not "Untitled").',
    },
    starterCode: '# Give your app window a cool title!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("Untitled")\nroot.configure(bg="white")\n',
    solutionSnippet: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("My Game App")\nroot.configure(bg="yellow")',
  },
  {
    id: 'tk-2',
    track: 'tkinter',
    order: 2,
    title: 'Add a Big Label',
    difficulty: 'Medium',
    xpReward: 95,
    conceptTag: 'tk.Label()',
    editorLanguage: 'python',
    goal: 'Create a tk.Label with text="Welcome!" and call .pack()!',
    ageTips: {
      '5-7': 'Put "Welcome!" inside text="..." and watch it appear inside your app!',
      '8-10': 'tk.Label puts words inside a window, and .pack() snaps it onto the screen.',
      '11-14': 'Instantiate tk.Label(root, text="Welcome!") and mount it with .pack().',
    },
    starterCode: '# Put a greeting inside the window!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("Kids App")\nroot.configure(bg="yellow")\nmsg = tk.Label(root, text="")\nmsg.pack()\n',
    solutionSnippet: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Kids App")\nroot.configure(bg="yellow")\nmsg = tk.Label(root, text="Welcome!")\nmsg.pack()',
  },
  {
    id: 'tk-3',
    track: 'tkinter',
    order: 3,
    title: 'Clicky Play Button',
    difficulty: 'Pro',
    xpReward: 120,
    conceptTag: 'tk.Button()',
    editorLanguage: 'python',
    goal: 'Add a tk.Button with text="Play Now" and bg="pink", then .pack() it!',
    ageTips: {
      '5-7': 'Add a pink button named "Play Now" and click it in the preview!',
      '8-10': 'tk.Button makes a real clickable button! Style it with bg="pink".',
      '11-14': 'Create tk.Button(root, text="Play Now", bg="pink") and call .pack() to render it.',
    },
    starterCode: '# Add a real clickable button!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("Button Studio")\nroot.configure(bg="white")\ntk.Label(root, text="Ready to play?").pack()\nbtn = tk.Button(root, text="", bg="white")\nbtn.pack()\n',
    solutionSnippet: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Button Studio")\nroot.configure(bg="white")\ntk.Label(root, text="Ready to play?").pack()\nbtn = tk.Button(root, text="Play Now", bg="pink")\nbtn.pack()',
  },
  {
    id: 'tk-4',
    track: 'tkinter',
    order: 4,
    title: 'Super Form App',
    difficulty: 'Expert',
    xpReward: 150,
    conceptTag: 'Label + Entry + Button',
    editorLanguage: 'python',
    goal: 'Build a complete app with a Label, an Entry box, and a Button all packed!',
    ageTips: {
      '5-7': 'Add tk.Entry(root).pack() so players can type their name!',
      '8-10': 'Real apps combine a Label title, an Entry text box, and a Start Button!',
      '11-14': 'Compose and pack three widgets: tk.Label, tk.Entry, and tk.Button inside root.',
    },
    starterCode: '# Build a complete login mini-app!\nimport tkinter as tk\nroot = tk.Tk()\nroot.title("Hero Sign-In")\nroot.configure(bg="yellow")\ntk.Label(root, text="Enter Hero Name:").pack()\n# Add tk.Entry(root).pack() below!\n\ntk.Button(root, text="Go!", bg="pink").pack()\n',
    solutionSnippet: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Hero Sign-In")\nroot.configure(bg="yellow")\ntk.Label(root, text="Enter Hero Name:").pack()\ntk.Entry(root).pack()\ntk.Button(root, text="Go!", bg="pink").pack()',
  },
];

export const BADGES: BadgeDef[] = [
  { id: 'first_spark', title: 'First Spark', description: 'Solve your very first coding puzzle!', icon: 'Sparkles', accent: 'yellow' },
  { id: 'python_pal', title: 'Python Pal', description: 'Complete 2 Python puzzles.', icon: 'Terminal', accent: 'yellow' },
  { id: 'python_master', title: 'Python Pro', description: 'Finish all 4 Python puzzles!', icon: 'Crown', accent: 'yellow' },
  { id: 'js_jumper', title: 'JS Jumper', description: 'Complete 2 JavaScript puzzles.', icon: 'Zap', accent: 'pink' },
  { id: 'js_master', title: 'JS Wizard', description: 'Finish all 4 JavaScript puzzles!', icon: 'Flame', accent: 'pink' },
  { id: 'pygame_maker', title: 'Pygame Maker', description: 'Complete 2 Pygame puzzles.', icon: 'Gamepad2', accent: 'yellow' },
  { id: 'pygame_master', title: 'Arcade Boss', description: 'Finish all 4 Pygame puzzles!', icon: 'Trophy', accent: 'yellow' },
  { id: 'tkinter_builder', title: 'Tkinter Builder', description: 'Complete 2 Tkinter puzzles.', icon: 'Layout', accent: 'pink' },
  { id: 'tkinter_master', title: 'Window Architect', description: 'Finish all 4 Tkinter puzzles!', icon: 'Layers', accent: 'pink' },
  { id: 'polyglot_kid', title: 'Polyglot Kid', description: 'Solve at least 1 puzzle in all 4 tracks!', icon: 'Globe', accent: 'white' },
  { id: 'hint_free_pro', title: 'Hint-Free Hero', description: 'Solve 3 puzzles without opening a hint.', icon: 'Star', accent: 'yellow' },
  { id: 'coding_expert', title: 'Coding Expert', description: 'Solve all 16 puzzles across KidsModo!', icon: 'Award', accent: 'pink' },
];

export function getPuzzlesByTrack(track: TrackId): PuzzleDef[] {
  return PUZZLES.filter((p) => p.track === track).sort((a, b) => a.order - b.order);
}

export function getPuzzleById(id: string): PuzzleDef | undefined {
  return PUZZLES.find((p) => p.id === id);
}
