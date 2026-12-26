import type { EvaluationResult, PygameState, TkinterState, TkinterWidget } from '../types';

function unquote(val: string): string {
  const trimmed = val.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('`') && trimmed.endsWith('`'))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function normalizeColor(raw: string, fallback: string): string {
  const val = unquote(raw).toLowerCase().trim();
  const map: Record<string, string> = {
    black: '#111118',
    white: '#FFFFFF',
    pink: '#FF5DB1',
    yellow: '#FFE135',
    blue: '#3B82F6',
    red: '#F43F5E',
    green: '#22C55E',
    purple: '#A855F7',
    orange: '#FB923C',
    gold: '#FACC15',
    gray: '#6B7280',
    grey: '#6B7280',
  };
  if (map[val]) return map[val];
  if (/^#[0-9a-f]{3,6}$/i.test(val)) return val;
  return fallback;
}

function extractVariables(code: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const lines = code.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    const jsMatch = line.match(/^(?:let|const|var)\s+([a-zA-Z_]\w*)\s*=\s*(.+?);?\s*$/);
    if (jsMatch) {
      vars[jsMatch[1]] = jsMatch[2].trim();
      continue;
    }
    const pyMatch = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
    if (pyMatch && !pyMatch[2].startsWith('tk.') && !pyMatch[2].startsWith('pygame.')) {
      vars[pyMatch[1]] = pyMatch[2].trim();
    }
  }
  return vars;
}

function collectPrintArgs(code: string, fnRegex: RegExp, vars: Record<string, string>): string[] {
  const outputs: string[] = [];
  let match: RegExpExecArray | null;
  const re = new RegExp(fnRegex.source, 'g');
  while ((match = re.exec(code)) !== null) {
    const arg = (match[1] || '').trim();
    if (!arg) continue;
    if (vars[arg] !== undefined) {
      outputs.push(unquote(vars[arg]));
    } else if (/^["'`].*["'`]$/.test(arg)) {
      outputs.push(unquote(arg));
    } else if (/^\[.*\]$/.test(arg)) {
      outputs.push(arg);
    } else {
      outputs.push(arg);
    }
  }
  return outputs;
}

function parsePygameState(code: string, vars: Record<string, string>): PygameState {
  const state: PygameState = {
    bgColor: '#111118',
    spriteColor: '#FFE135',
    spriteSize: 24,
    spriteX: 160,
    spriteY: 110,
    speedX: 0,
    speedY: 0,
    score: 0,
    shape: 'circle',
    bouncing: false,
  };

  const fillMatch = code.match(/screen\.fill\(\s*([^)]+?)\s*\)/);
  if (fillMatch) {
    state.bgColor = normalizeColor(fillMatch[1], '#111118');
  }

  if (vars.speed_x !== undefined) state.speedX = Number(unquote(vars.speed_x)) || 0;
  if (vars.speed_y !== undefined) state.speedY = Number(unquote(vars.speed_y)) || 0;
  if (vars.score !== undefined) state.score = Number(unquote(vars.score)) || 0;
  if (vars.size !== undefined) state.spriteSize = Math.min(72, Math.max(12, Number(unquote(vars.size)) || 24));
  if (vars.shape !== undefined) {
    const s = unquote(vars.shape).toLowerCase();
    if (s === 'square' || s === 'rect') state.shape = 'square';
    else if (s === 'star') state.shape = 'star';
    else state.shape = 'circle';
  }

  const circleMatch = code.match(/pygame\.draw\.circle\(\s*\w+\s*,\s*([^,]+?)\s*,\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)\s*,\s*([^)]+?)\s*\)/);
  if (circleMatch) {
    state.spriteColor = normalizeColor(circleMatch[1], '#FFE135');
    state.spriteX = Math.min(280, Math.max(40, Number(circleMatch[2]) || 160));
    state.spriteY = Math.min(180, Math.max(40, Number(circleMatch[3]) || 110));
    const rArg = circleMatch[4].trim();
    const resolvedR = vars[rArg] !== undefined ? Number(unquote(vars[rArg])) : Number(rArg);
    if (Number.isFinite(resolvedR) && resolvedR > 0) {
      state.spriteSize = Math.min(72, Math.max(12, resolvedR));
    }
  }

  if (/pygame\.draw\.rect\b/.test(code)) {
    state.shape = 'square';
  }

  state.bouncing = Math.abs(state.speedX) > 0 || Math.abs(state.speedY) > 0;
  return state;
}

function parseTkinterState(code: string): TkinterState {
  const state: TkinterState = {
    title: 'Untitled',
    bgColor: '#FFFFFF',
    width: 300,
    height: 200,
    widgets: [],
  };

  const titleMatch = code.match(/root\.title\(\s*([^)]+?)\s*\)/);
  if (titleMatch) {
    state.title = unquote(titleMatch[1]) || 'Untitled';
  }

  const bgMatch = code.match(/root\.(?:configure|config)\([^)]*bg\s*=\s*["']([^"']+)["']/);
  if (bgMatch) {
    state.bgColor = normalizeColor(bgMatch[1], '#FFFFFF');
  }

  const lines = code.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (line.includes('tk.Label(')) {
      const textM = line.match(/text\s*=\s*["']([^"']*)["']/);
      const bgM = line.match(/bg\s*=\s*["']([^"']+)["']/);
      const fgM = line.match(/fg\s*=\s*["']([^"']+)["']/);
      const text = textM ? textM[1] : '';
      if (text.length > 0 || line.includes('.pack()')) {
        const widget: TkinterWidget = {
          type: 'Label',
          text: text || '(empty label)',
          bg: bgM ? normalizeColor(bgM[1], 'transparent') : undefined,
          fg: fgM ? normalizeColor(fgM[1], '#0F0F14') : '#0F0F14',
        };
        state.widgets.push(widget);
      }
    } else if (line.includes('tk.Button(')) {
      const textM = line.match(/text\s*=\s*["']([^"']*)["']/);
      const bgM = line.match(/bg\s*=\s*["']([^"']+)["']/);
      const fgM = line.match(/fg\s*=\s*["']([^"']+)["']/);
      const widget: TkinterWidget = {
        type: 'Button',
        text: textM ? textM[1] : '',
        bg: bgM ? normalizeColor(bgM[1], '#FFE135') : '#FFE135',
        fg: fgM ? normalizeColor(fgM[1], '#0F0F14') : '#0F0F14',
      };
      state.widgets.push(widget);
    } else if (line.includes('tk.Entry(')) {
      state.widgets.push({
        type: 'Entry',
        text: 'Type here...',
      });
    }
  }

  return state;
}

export function evaluatePuzzleCode(puzzleId: string, rawCode: string): EvaluationResult {
  const code = (rawCode || '').trim();
  if (!code) {
    return {
      passed: false,
      logs: [],
      errorMessage: 'Your editor is empty! Type a line of code first.',
    };
  }

  const vars = extractVariables(code);
  const pyLogs = collectPrintArgs(code, /print\(\s*([^)]*?)\s*\)/, vars);
  const jsLogs = collectPrintArgs(code, /console\.log\(\s*([^)]*?)\s*\)/, vars);

  switch (puzzleId) {
    // ============ PYTHON ============
    case 'py-1': {
      const saidHello = pyLogs.some((l) => l.toLowerCase().includes('hello'));
      return {
        passed: saidHello,
        logs: pyLogs.length ? pyLogs : ['(No output yet)'],
        robotSteps: saidHello ? 2 : 0,
        robotMessage: saidHello ? 'Hello! Meow!' : 'Say "Hello"!',
        robotColor: '#FFE135',
        errorMessage: saidHello ? undefined : 'Almost there! Put "Hello" inside print("Hello").',
      };
    }

    case 'py-2': {
      const stepsVal = Number(unquote(vars.steps || '0'));
      const printedSteps = /print\(\s*steps\s*\)/.test(code) || pyLogs.some((l) => Number(l) >= 5);
      const passed = stepsVal >= 5 && printedSteps;
      return {
        passed,
        logs: pyLogs.length ? pyLogs : [`steps = ${Number.isFinite(stepsVal) ? stepsVal : 0}`],
        robotSteps: Math.min(6, Math.max(0, Number.isFinite(stepsVal) ? stepsVal : 0)),
        robotMessage: passed ? 'Reached the star!' : `Moved ${Math.max(0, stepsVal || 0)}/5`,
        robotColor: '#FF5DB1',
        errorMessage: passed ? undefined : 'Set steps = 5 and keep print(steps) so Robo-Cat walks 5 tiles!',
      };
    }

    case 'py-3': {
      const rangeMatch = code.match(/for\s+\w+\s+in\s+range\(\s*(\d+)\s*\)\s*:/);
      const count = rangeMatch ? Math.min(12, Math.max(0, Number(rangeMatch[1]))) : 0;
      const hasStarPrint = /print\(\s*["'][^"']*star[^"']*["']\s*\)/i.test(code);
      const loopLogs = count > 0 && hasStarPrint ? Array.from({ length: count }, (_, i) => `Star #${i + 1}`) : pyLogs;
      const passed = count >= 4 && hasStarPrint;
      return {
        passed,
        logs: loopLogs.length ? loopLogs : ['(Loop did not print stars yet)'],
        robotSteps: Math.min(5, count),
        itemsCollected: Array.from({ length: Math.min(4, count) }, () => 'star'),
        robotMessage: passed ? '4 Stars collected!' : `Found ${count} stars`,
        robotColor: '#FFE135',
        errorMessage: passed ? undefined : 'Change range(1) to range(4) and print("Star") inside the loop!',
      };
    }

    case 'py-4': {
      const hasDef = /def\s+boost\s*\(\s*\)\s*:/.test(code);
      const hasZoom = /print\(\s*["'][^"']*zoom[^"']*["']\s*\)/i.test(code);
      const callsBoost = /(^|\n)\s*boost\s*\(\s*\)/.test(code);
      const passed = hasDef && hasZoom && callsBoost;
      return {
        passed,
        logs: passed ? ['Defining boost()...', 'Zoom!'] : pyLogs.length ? pyLogs : ['(Function not called yet)'],
        robotSteps: passed ? 6 : hasDef ? 2 : 0,
        robotMessage: passed ? 'ZOOM! Turbo Boost!' : hasDef ? 'Now call boost()!' : 'Write def boost():',
        robotColor: '#FF5DB1',
        errorMessage: !hasDef
          ? 'Make sure you keep def boost():'
          : !hasZoom
          ? 'Put print("Zoom!") inside def boost():'
          : !callsBoost
          ? 'Awesome function! Now call boost() at the bottom to run it!'
          : undefined,
      };
    }

    // ============ JAVASCRIPT ============
    case 'js-1': {
      const passed = jsLogs.some((l) => l.toLowerCase().includes('kidsmodo') || l.toLowerCase().includes('hi'));
      return {
        passed,
        logs: jsLogs.length ? jsLogs : ['(Console is quiet)'],
        robotSteps: passed ? 2 : 0,
        robotMessage: passed ? 'Hi KidsModo!' : 'Try console.log("Hi KidsModo");',
        robotColor: '#FF5DB1',
        errorMessage: passed ? undefined : 'Type console.log("Hi KidsModo"); inside the editor!',
      };
    }

    case 'js-2': {
      const scoreVal = Number(unquote(vars.score || '0'));
      const logged = /console\.log\(\s*score\s*\)/.test(code) || jsLogs.some((l) => Number(l) >= 10);
      const passed = scoreVal >= 10 && logged;
      return {
        passed,
        logs: jsLogs.length ? jsLogs : [`score = ${Number.isFinite(scoreVal) ? scoreVal : 0}`],
        robotSteps: Math.min(5, Math.max(0, Math.floor((scoreVal || 0) / 2))),
        itemsCollected: Array.from({ length: Math.min(4, Math.floor((scoreVal || 0) / 2.5)) }, () => 'coin'),
        robotMessage: passed ? 'Score 10 Unlocked!' : `Score: ${scoreVal || 0}/10`,
        robotColor: '#FFE135',
        errorMessage: passed ? undefined : 'Set let score = 10; and keep console.log(score);!',
      };
    }

    case 'js-3': {
      const arrMatch = code.match(/const\s+gems\s*=\s*\[([^\]]*)\]|let\s+gems\s*=\s*\[([^\]]*)\]/);
      const rawItems = (arrMatch?.[1] || arrMatch?.[2] || '')
        .split(',')
        .map((s) => unquote(s).trim())
        .filter(Boolean);
      const passed = rawItems.length >= 3 && /console\.log\(\s*gems\s*\)/.test(code);
      return {
        passed,
        logs: rawItems.length ? [`gems = [${rawItems.map((i) => `"${i}"`).join(', ')}]`] : ['(No gems in array)'],
        itemsCollected: rawItems.slice(0, 5),
        robotSteps: Math.min(5, rawItems.length + 1),
        robotMessage: passed ? `${rawItems.length} Gems ready!` : `${rawItems.length}/3 Gems`,
        robotColor: '#FF5DB1',
        errorMessage: passed ? undefined : 'Add at least 3 gem names inside const gems = ["ruby", "gold", "pink"];',
      };
    }

    case 'js-4': {
      const hasFn = /function\s+checkWin\s*\(\s*\w+\s*\)/.test(code);
      const hasIf = /if\s*\(\s*\w+\s*>=\s*50\s*\)/.test(code);
      const hasWinLog = /console\.log\(\s*["'][^"']*win[^"']*["']\s*\)/i.test(code);
      const callsFn = /checkWin\(\s*(\d+)\s*\)/.exec(code);
      const callVal = callsFn ? Number(callsFn[1]) : 0;
      const passed = hasFn && hasIf && hasWinLog && callVal >= 50;
      return {
        passed,
        logs: passed ? [`checkWin(${callVal})`, 'You Win!'] : jsLogs.length ? jsLogs : ['(Nothing logged yet)'],
        robotSteps: passed ? 6 : 1,
        robotMessage: passed ? 'YOU WIN!' : 'Check if (pts >= 50)',
        robotColor: '#FFE135',
        errorMessage: !hasWinLog
          ? 'Inside the if block, type console.log("You Win!");'
          : !callsFn || callVal < 50
          ? 'Call checkWin(80); with a number 50 or bigger!'
          : !hasIf
          ? 'Keep the if (pts >= 50) check!'
          : undefined,
      };
    }

    // ============ PYGAME ============
    case 'pg-1': {
      const pygameState = parsePygameState(code, vars);
      const passed = pygameState.bgColor !== '#111118';
      return {
        passed,
        logs: [`screen.fill(${pygameState.bgColor})`, passed ? 'Canvas painted!' : 'Still black background'],
        pygameState,
        errorMessage: passed ? undefined : 'Change screen.fill("black") to "pink" or "yellow"!',
      };
    }

    case 'pg-2': {
      const pygameState = parsePygameState(code, vars);
      const passed = pygameState.spriteSize >= 45;
      return {
        passed,
        logs: [`Hero radius = ${pygameState.spriteSize}px`],
        pygameState,
        errorMessage: passed ? undefined : `Your hero is ${pygameState.spriteSize}px. Make the radius 45 or bigger!`,
      };
    }

    case 'pg-3': {
      const pygameState = parsePygameState(code, vars);
      const passed = Math.abs(pygameState.speedX) >= 4 && Math.abs(pygameState.speedY) >= 3;
      return {
        passed,
        logs: [`speed_x = ${pygameState.speedX}, speed_y = ${pygameState.speedY}`],
        pygameState,
        errorMessage: passed ? undefined : 'Set speed_x = 5 and speed_y = 4 so the ball zooms across the arena!',
      };
    }

    case 'pg-4': {
      const pygameState = parsePygameState(code, vars);
      const passed =
        pygameState.score >= 100 &&
        Math.abs(pygameState.speedX) >= 4 &&
        (pygameState.shape === 'star' || pygameState.shape === 'square') &&
        pygameState.spriteSize >= 35;
      return {
        passed,
        logs: [
          `score = ${pygameState.score}`,
          `speed = (${pygameState.speedX}, ${pygameState.speedY})`,
          `shape = "${pygameState.shape}", size = ${pygameState.spriteSize}`,
        ],
        pygameState,
        errorMessage: passed
          ? undefined
          : 'Set score = 100, speed_x = 6, shape = "star" (or "square"), and size = 40!',
      };
    }

    // ============ TKINTER ============
    case 'tk-1': {
      const tkinterState = parseTkinterState(code);
      const cleanTitle = tkinterState.title.trim().toLowerCase();
      const passed = cleanTitle.length > 0 && cleanTitle !== 'untitled';
      return {
        passed,
        logs: [`Window title: "${tkinterState.title}"`],
        tkinterState,
        errorMessage: passed ? undefined : 'Rename root.title("Untitled") to your own cool app title!',
      };
    }

    case 'tk-2': {
      const tkinterState = parseTkinterState(code);
      const hasValidLabel = tkinterState.widgets.some(
        (w) => w.type === 'Label' && w.text.trim().length > 0 && w.text !== '(empty label)'
      );
      const hasPack = /\.pack\(\)/.test(code);
      const passed = hasValidLabel && hasPack;
      return {
        passed,
        logs: [`Labels rendered: ${tkinterState.widgets.filter((w) => w.type === 'Label').length}`],
        tkinterState,
        errorMessage: passed ? undefined : 'Give your tk.Label some text like text="Welcome!" and keep .pack()!',
      };
    }

    case 'tk-3': {
      const tkinterState = parseTkinterState(code);
      const pinkBtn = tkinterState.widgets.find(
        (w) => w.type === 'Button' && w.text.trim().length > 0 && (w.bg || '').toLowerCase() === '#ff5db1'
      );
      const passed = Boolean(pinkBtn) && /\.pack\(\)/.test(code);
      return {
        passed,
        logs: [`Buttons rendered: ${tkinterState.widgets.filter((w) => w.type === 'Button').length}`],
        tkinterState,
        errorMessage: passed
          ? undefined
          : 'Make sure tk.Button has text="Play Now" and bg="pink", then call .pack()!',
      };
    }

    case 'tk-4': {
      const tkinterState = parseTkinterState(code);
      const hasLabel = tkinterState.widgets.some((w) => w.type === 'Label');
      const hasEntry = tkinterState.widgets.some((w) => w.type === 'Entry');
      const hasButton = tkinterState.widgets.some((w) => w.type === 'Button');
      const passed = hasLabel && hasEntry && hasButton;
      return {
        passed,
        logs: [
          `Label: ${hasLabel ? 'OK' : 'Missing'}`,
          `Entry: ${hasEntry ? 'OK' : 'Missing'}`,
          `Button: ${hasButton ? 'OK' : 'Missing'}`,
        ],
        tkinterState,
        errorMessage: passed ? undefined : 'Add tk.Entry(root).pack() so your app has a Label, Entry, and Button!',
      };
    }

    default:
      return {
        passed: false,
        logs: ['Unknown puzzle'],
        errorMessage: 'Could not find this puzzle.',
      };
  }
}
