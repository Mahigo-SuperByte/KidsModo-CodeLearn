import type { EvaluationResult, HtmlElementNode, HtmlState, PygameState, TkinterState, TkinterWidget, TrackId } from '../types';
import { getPuzzleById } from './puzzles';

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
  if (fillMatch) state.bgColor = normalizeColor(fillMatch[1], '#111118');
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
  if (/pygame\.draw\.rect\b/.test(code)) state.shape = 'square';
  state.bouncing = Math.abs(state.speedX) > 0 || Math.abs(state.speedY) > 0;
  return state;
}

function parseTkinterState(code: string): TkinterState {
  const state: TkinterState = { title: 'Untitled', bgColor: '#FFFFFF', width: 300, height: 200, widgets: [] };
  const titleMatch = code.match(/root\.title\(\s*([^)]+?)\s*\)/);
  if (titleMatch) state.title = unquote(titleMatch[1]) || 'Untitled';
  const bgMatch = code.match(/root\.(?:configure|config)\([^)]*bg\s*=\s*["']([^"']+)["']/);
  if (bgMatch) state.bgColor = normalizeColor(bgMatch[1], '#FFFFFF');

  for (const rawLine of code.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.includes('tk.Label(')) {
      const textM = line.match(/text\s*=\s*["']([^"']*)["']/);
      const bgM = line.match(/bg\s*=\s*["']([^"']+)["']/);
      const fgM = line.match(/fg\s*=\s*["']([^"']+)["']/);
      const text = textM ? textM[1] : '';
      if (text.length > 0 || line.includes('.pack()')) {
        const w: TkinterWidget = { type: 'Label', text: text || '(empty label)', bg: bgM ? normalizeColor(bgM[1], 'transparent') : undefined, fg: fgM ? normalizeColor(fgM[1], '#0F0F14') : '#0F0F14' };
        state.widgets.push(w);
      }
    } else if (line.includes('tk.Button(')) {
      const textM = line.match(/text\s*=\s*["']([^"']*)["']/);
      const bgM = line.match(/bg\s*=\s*["']([^"']+)["']/);
      const fgM = line.match(/fg\s*=\s*["']([^"']+)["']/);
      state.widgets.push({ type: 'Button', text: textM ? textM[1] : '', bg: bgM ? normalizeColor(bgM[1], '#FFE135') : '#FFE135', fg: fgM ? normalizeColor(fgM[1], '#0F0F14') : '#0F0F14' });
    } else if (line.includes('tk.Entry(')) {
      state.widgets.push({ type: 'Entry', text: 'Type here...' });
    }
  }
  return state;
}

function stripHtmlComments(raw: string): string {
  return raw.replace(/<!--[\s\S]*?-->/g, '');
}

function stripTags(raw: string): string {
  return raw.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function parseStyleColors(attrStr: string): { bgColor?: string; textColor?: string } {
  const styleMatch = attrStr.match(/style\s*=\s*["']([^"']*)["']/i);
  if (!styleMatch) return {};
  const styleBody = styleMatch[1];
  const bgMatch = styleBody.match(/(?:background-color|background)\s*:\s*([a-zA-Z0-9#]+)/i);
  const fgMatch = styleBody.match(/(?:^|;)\s*color\s*:\s*([a-zA-Z0-9#]+)/i);
  return {
    bgColor: bgMatch ? normalizeColor(bgMatch[1], '#FFFFFF') : undefined,
    textColor: fgMatch ? normalizeColor(fgMatch[1], '#0F0F14') : undefined,
  };
}

function safeHref(attrStr: string): string | undefined {
  const m = attrStr.match(/href\s*=\s*["']([^"']*)["']/i);
  const val = (m?.[1] || '').trim();
  if (!val) return undefined;
  if (/^https?:\/\//i.test(val) || val.startsWith('#') || val.startsWith('/')) {
    return val;
  }
  return undefined;
}

function parseHtmlState(rawCode: string): HtmlState {
  const cleaned = stripHtmlComments(rawCode);
  const titleMatch = cleaned.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const state: HtmlState = {
    pageTitle: titleMatch ? stripTags(titleMatch[1]) || 'my-page.html' : 'my-page.html',
    bgColor: '#FFFFFF',
    elements: [],
  };

  const bodyMatch = cleaned.match(/<body([^>]*)>/i);
  if (bodyMatch) {
    const bodyColors = parseStyleColors(bodyMatch[1]);
    if (bodyColors.bgColor) state.bgColor = bodyColors.bgColor;
  }

  // Extract div wrapper style background if present
  const divMatch = cleaned.match(/<div([^>]*)>/i);
  if (divMatch) {
    const divColors = parseStyleColors(divMatch[1]);
    if (divColors.bgColor) state.bgColor = divColors.bgColor;
  }

  const tagRegex = /<(h1|h2|h3|p|strong|b|a|button|li)\b([^>]*)>([\s\S]*?)<\/\1>|<input\b([^>]*)\/?>/gi;
  let m: RegExpExecArray | null;
  while ((m = tagRegex.exec(cleaned)) !== null) {
    if (m[4] !== undefined) {
      const placeholderM = m[4].match(/placeholder\s*=\s*["']([^"']*)["']/i);
      state.elements.push({
        tag: 'input',
        text: placeholderM ? placeholderM[1] : 'Type here...',
      });
      continue;
    }

    const rawTag = m[1].toLowerCase();
    const attrs = m[2] || '';
    const innerText = stripTags(m[3] || '');
    const colors = parseStyleColors(attrs);

    const normalizedTag: HtmlElementNode['tag'] =
      rawTag === 'h1' ? 'h1'
      : rawTag === 'h2' || rawTag === 'h3' ? 'h2'
      : rawTag === 'p' ? 'p'
      : rawTag === 'strong' || rawTag === 'b' ? 'strong'
      : rawTag === 'a' ? 'a'
      : rawTag === 'button' ? 'button'
      : 'li';

    state.elements.push({
      tag: normalizedTag,
      text: innerText,
      href: normalizedTag === 'a' ? safeHref(attrs) : undefined,
      bgColor: colors.bgColor,
      textColor: colors.textColor,
    });
  }

  return state;
}

export function previewSandboxCode(track: TrackId, rawCode: string): EvaluationResult {
  const code = (rawCode || '').trim();
  const vars = extractVariables(code);
  if (track === 'pygame') {
    const pygameState = parsePygameState(code, vars);
    return { passed: true, logs: [`bg=${pygameState.bgColor}`, `shape=${pygameState.shape}`, `score=${pygameState.score}`], pygameState };
  }
  if (track === 'tkinter') {
    const tkinterState = parseTkinterState(code);
    return { passed: true, logs: [`title="${tkinterState.title}"`, `widgets=${tkinterState.widgets.length}`], tkinterState };
  }
  if (track === 'html') {
    const htmlState = parseHtmlState(code);
    return {
      passed: htmlState.elements.length > 0,
      logs: [`elements=${htmlState.elements.length}`, `bg=${htmlState.bgColor}`],
      htmlState,
    };
  }
  const logs = track === 'python'
    ? collectPrintArgs(code, /print\(\s*([^)]*?)\s*\)/, vars)
    : collectPrintArgs(code, /console\.log\(\s*([^)]*?)\s*\)/, vars);
  return {
    passed: logs.length > 0,
    logs: logs.length ? logs : ['(Run a print/console.log line to see output!)'],
    robotSteps: Math.min(6, logs.length + 1),
    robotMessage: logs[logs.length - 1] || 'Type anything and run!',
    robotColor: '#FFE135',
  };
}

export function evaluatePuzzleCode(puzzleId: string, rawCode: string): EvaluationResult {
  const code = (rawCode || '').trim();
  if (!code) {
    return { passed: false, logs: [], errorMessage: 'Your editor is empty! Type a line of code first.' };
  }

  const puzzle = getPuzzleById(puzzleId);
  const check = puzzle?.expectedCheck;
  const vars = extractVariables(code);
  const pyLogs = collectPrintArgs(code, /print\(\s*([^)]*?)\s*\)/, vars);
  const jsLogs = collectPrintArgs(code, /console\.log\(\s*([^)]*?)\s*\)/, vars);

  if (!check) {
    return { passed: false, logs: ['Unknown puzzle'], errorMessage: 'Could not find this puzzle.' };
  }

  switch (check.kind) {
    case 'py_print_contains': {
      const token = (check.token || '').toLowerCase();
      const passed = pyLogs.some((l) => l.toLowerCase().includes(token));
      return {
        passed,
        logs: pyLogs.length ? pyLogs : ['(No output yet)'],
        robotSteps: passed ? 3 : 0,
        robotMessage: passed ? `${pyLogs[0]}!` : `Say "${check.token}"!`,
        robotColor: '#FFE135',
        errorMessage: passed ? undefined : `Put "${check.token}" inside print("...")!`,
      };
    }

    case 'py_var_num': {
      const name = check.token || 'steps';
      const target = check.num ?? 5;
      const val = Number(unquote(vars[name] || '0'));
      const printed = new RegExp(`print\\(\\s*${name}\\s*\\)`).test(code) || pyLogs.some((l) => Number(l) >= target);
      const passed = Number.isFinite(val) && val >= target && printed;
      return {
        passed,
        logs: pyLogs.length ? pyLogs : [`${name} = ${Number.isFinite(val) ? val : 0}`],
        robotSteps: Math.min(6, Math.max(0, Math.round((Math.max(0, val || 0) / target) * 5))),
        robotMessage: passed ? `${name} = ${val}!` : `${name}: ${val || 0}/${target}`,
        robotColor: '#FF5DB1',
        errorMessage: passed ? undefined : `Set ${name} = ${target} and keep print(${name})!`,
      };
    }

    case 'py_loop_range': {
      const target = check.num ?? 4;
      const token = (check.token || 'star').toLowerCase();
      const m = code.match(/for\s+\w+\s+in\s+range\(\s*(\d+)\s*\)\s*:/);
      const count = m ? Math.min(12, Math.max(0, Number(m[1]))) : 0;
      const printed = pyLogs.some((l) => l.toLowerCase().includes(token));
      const passed = count >= target && printed;
      return {
        passed,
        logs: count > 0 && printed ? Array.from({ length: count }, (_, i) => `${token} #${i + 1}`) : pyLogs,
        robotSteps: Math.min(6, count),
        itemsCollected: Array.from({ length: Math.min(5, count) }, () => token),
        robotMessage: passed ? `${count} loops done!` : `${count}/${target} loops`,
        robotColor: '#FFE135',
        errorMessage: passed ? undefined : `Change range to range(${target}) and print("${token}") inside!`,
      };
    }

    case 'py_list_len': {
      const m = code.match(/items\s*=\s*\[([^\]]*)\]/);
      const items = (m?.[1] || '').split(',').map((s) => unquote(s).trim()).filter(Boolean);
      const target = check.num ?? 3;
      const passed = items.length >= target && /print\(\s*items\s*\)/.test(code);
      return {
        passed,
        logs: items.length ? [`items = [${items.map((x) => `"${x}"`).join(', ')}]`] : ['(Empty list)'],
        itemsCollected: items.slice(0, 5),
        robotSteps: Math.min(6, items.length + 1),
        robotMessage: passed ? `${items.length} items packed!` : `${items.length}/${target} items`,
        robotColor: '#FF5DB1',
        errorMessage: passed ? undefined : `Add at least ${target} items inside items = [...] and print(items)!`,
      };
    }

    case 'py_def_print': {
      const token = (check.token || '').toLowerCase();
      const hasDef = /def\s+boost\s*\(\s*\)\s*:/.test(code);
      const hasWord = pyLogs.some((l) => l.toLowerCase().includes(token));
      const callsFn = /(^|\n)\s*boost\s*\(\s*\)/.test(code);
      const passed = hasDef && hasWord && callsFn;
      return {
        passed,
        logs: passed ? ['Defining boost()...', ...pyLogs] : pyLogs.length ? pyLogs : ['(Function not called yet)'],
        robotSteps: passed ? 6 : hasDef ? 2 : 0,
        robotMessage: passed ? `${token.toUpperCase()}!` : 'Call boost() below!',
        robotColor: '#FF5DB1',
        errorMessage: !hasDef ? 'Keep def boost():' : !hasWord ? `Print "${token}!" inside boost()` : !callsFn ? 'Call boost() at the bottom!' : undefined,
      };
    }

    case 'py_if_threshold': {
      const thresh = check.num ?? 50;
      const token = (check.token || '').toLowerCase();
      const val = Number(unquote(vars.power || '0'));
      const hasIf = new RegExp(`if\\s+power\\s*>=\\s*${thresh}`).test(code);
      const hasWord = pyLogs.some((l) => l.toLowerCase().includes(token));
      const passed = hasIf && val >= thresh && hasWord;
      return {
        passed,
        logs: passed ? [`power = ${val}`, ...pyLogs] : [`power = ${val || 0}`],
        robotSteps: passed ? 6 : 1,
        robotMessage: passed ? 'King Rule Passed!' : `Need power >= ${thresh}`,
        robotColor: '#FFE135',
        errorMessage: passed ? undefined : `Set power >= ${thresh} and print("${token}!") inside the if block!`,
      };
    }

    case 'js_log_contains': {
      const token = (check.token || '').toLowerCase();
      const passed = jsLogs.some((l) => l.toLowerCase().includes(token));
      return {
        passed,
        logs: jsLogs.length ? jsLogs : ['(Console is quiet)'],
        robotSteps: passed ? 3 : 0,
        robotMessage: passed ? `${jsLogs[0]}!` : `Log "${check.token}"!`,
        robotColor: '#FF5DB1',
        errorMessage: passed ? undefined : `Type console.log("${check.token}");!`,
      };
    }

    case 'js_var_num': {
      const name = check.token || 'score';
      const target = check.num ?? 10;
      const val = Number(unquote(vars[name] || '0'));
      const logged = new RegExp(`console\\.log\\(\\s*${name}\\s*\\)`).test(code) || jsLogs.some((l) => Number(l) >= target);
      const passed = Number.isFinite(val) && val >= target && logged;
      return {
        passed,
        logs: jsLogs.length ? jsLogs : [`${name} = ${val || 0}`],
        robotSteps: Math.min(6, Math.round((Math.max(0, val || 0) / target) * 5)),
        robotMessage: passed ? `${name}: ${val}!` : `${val || 0}/${target}`,
        robotColor: '#FFE135',
        errorMessage: passed ? undefined : `Set let ${name} = ${target}; and console.log(${name});!`,
      };
    }

    case 'js_array_len': {
      const m = code.match(/(?:const|let|var)\s+gems\s*=\s*\[([^\]]*)\]/);
      const items = (m?.[1] || '').split(',').map((s) => unquote(s).trim()).filter(Boolean);
      const target = check.num ?? 3;
      const passed = items.length >= target && /console\.log\(\s*gems\s*\)/.test(code);
      return {
        passed,
        logs: items.length ? [`gems = [${items.map((x) => `"${x}"`).join(', ')}]`] : ['(No gems yet)'],
        itemsCollected: items.slice(0, 5),
        robotSteps: Math.min(6, items.length + 1),
        robotMessage: passed ? `${items.length} Gems ready!` : `${items.length}/${target} Gems`,
        robotColor: '#FF5DB1',
        errorMessage: passed ? undefined : `Add at least ${target} items inside gems = [...]!`,
      };
    }

    case 'js_loop_count': {
      const target = check.num ?? 3;
      const token = (check.token || '').toLowerCase();
      const m = code.match(/i\s*<\s*(\d+)/);
      const count = m ? Math.min(12, Math.max(0, Number(m[1]))) : 0;
      const logged = jsLogs.some((l) => l.toLowerCase().includes(token));
      const passed = count >= target && logged;
      return {
        passed,
        logs: count > 0 && logged ? Array.from({ length: count }, (_, i) => `${token} #${i + 1}`) : jsLogs,
        robotSteps: Math.min(6, count),
        itemsCollected: Array.from({ length: Math.min(5, count) }, () => token),
        robotMessage: passed ? `Looped ${count} times!` : `${count}/${target}`,
        robotColor: '#FFE135',
        errorMessage: passed ? undefined : `Update loop condition to i < ${target} and log "${token}"!`,
      };
    }

    case 'js_fn_if': {
      const thresh = check.num ?? 50;
      const token = (check.token || '').toLowerCase();
      const hasFn = /function\s+checkWin\s*\(\s*\w+\s*\)/.test(code);
      const hasIf = /if\s*\(\s*\w+\s*>=\s*\d+\s*\)/.test(code);
      const hasLog = jsLogs.some((l) => l.toLowerCase().includes(token));
      const callM = /checkWin\(\s*(\d+)\s*\)/.exec(code);
      const callVal = callM ? Number(callM[1]) : 0;
      const passed = hasFn && hasIf && hasLog && callVal >= thresh;
      return {
        passed,
        logs: passed ? [`checkWin(${callVal})`, ...jsLogs] : jsLogs.length ? jsLogs : ['(Nothing logged)'],
        robotSteps: passed ? 6 : 1,
        robotMessage: passed ? 'YOU WIN!' : `Call checkWin(${thresh + 20});`,
        robotColor: '#FFE135',
        errorMessage: passed ? undefined : `Log "${token}!" inside if (pts >= ${thresh}) and call checkWin(${thresh + 20});!`,
      };
    }

    case 'pg_color': {
      const pygameState = parsePygameState(code, vars);
      const passed = pygameState.bgColor !== '#111118';
      return {
        passed,
        logs: [`screen.fill(${pygameState.bgColor})`, passed ? 'Canvas painted!' : 'Still black'],
        pygameState,
        errorMessage: passed ? undefined : 'Change screen.fill("black") to a bright color like "pink" or "yellow"!',
      };
    }

    case 'pg_size_min': {
      const minNum = check.minNum ?? 45;
      const pygameState = parsePygameState(code, vars);
      const passed = pygameState.spriteSize >= minNum;
      return {
        passed,
        logs: [`Hero radius = ${pygameState.spriteSize}px`],
        pygameState,
        errorMessage: passed ? undefined : `Make the radius ${minNum} or bigger!`,
      };
    }

    case 'pg_speed_min': {
      const minX = check.num ?? 4;
      const minY = check.minNum ?? 3;
      const pygameState = parsePygameState(code, vars);
      const passed = Math.abs(pygameState.speedX) >= minX && Math.abs(pygameState.speedY) >= minY;
      return {
        passed,
        logs: [`speed_x = ${pygameState.speedX}, speed_y = ${pygameState.speedY}`],
        pygameState,
        errorMessage: passed ? undefined : `Set speed_x >= ${minX} and speed_y >= ${minY}!`,
      };
    }

    case 'pg_score_shape': {
      const scoreTarget = check.num ?? 100;
      const pygameState = parsePygameState(code, vars);
      const passed =
        pygameState.score >= scoreTarget &&
        Math.abs(pygameState.speedX) >= 4 &&
        pygameState.spriteSize >= 35 &&
        (pygameState.shape === 'star' || pygameState.shape === 'square');
      return {
        passed,
        logs: [`score = ${pygameState.score}`, `speed = (${pygameState.speedX}, ${pygameState.speedY})`, `shape = "${pygameState.shape}"`],
        pygameState,
        errorMessage: passed ? undefined : `Set score = ${scoreTarget}, speed_x = 5, shape = "${check.shape || 'star'}", and size = 40!`,
      };
    }

    case 'tk_title': {
      const tkinterState = parseTkinterState(code);
      const clean = tkinterState.title.trim().toLowerCase();
      const passed = clean.length > 0 && clean !== 'untitled';
      return {
        passed,
        logs: [`Window title: "${tkinterState.title}"`],
        tkinterState,
        errorMessage: passed ? undefined : 'Rename root.title("Untitled") to your own app title!',
      };
    }

    case 'tk_label_text': {
      const tkinterState = parseTkinterState(code);
      const hasValid = tkinterState.widgets.some((w) => w.type === 'Label' && w.text.trim() && w.text !== '(empty label)');
      const passed = hasValid && /\.pack\(\)/.test(code);
      return {
        passed,
        logs: [`Labels: ${tkinterState.widgets.filter((w) => w.type === 'Label').length}`],
        tkinterState,
        errorMessage: passed ? undefined : 'Give tk.Label non-empty text="..." and keep .pack()!',
      };
    }

    case 'tk_button_color': {
      const targetColor = normalizeColor(check.token || 'pink', '#FF5DB1').toLowerCase();
      const tkinterState = parseTkinterState(code);
      const hasBtn = tkinterState.widgets.some((w) => w.type === 'Button' && w.text.trim().length > 0 && (w.bg || '').toLowerCase() === targetColor);
      const passed = hasBtn && /\.pack\(\)/.test(code);
      return {
        passed,
        logs: [`Buttons: ${tkinterState.widgets.filter((w) => w.type === 'Button').length}`],
        tkinterState,
        errorMessage: passed ? undefined : `Add text="..." and bg="${check.token || 'pink'}" on tk.Button, then .pack()!`,
      };
    }

    case 'tk_full_form': {
      const tkinterState = parseTkinterState(code);
      const hasLabel = tkinterState.widgets.some((w) => w.type === 'Label');
      const hasEntry = tkinterState.widgets.some((w) => w.type === 'Entry');
      const hasButton = tkinterState.widgets.some((w) => w.type === 'Button');
      const passed = hasLabel && hasEntry && hasButton;
      return {
        passed,
        logs: [`Label: ${hasLabel ? 'OK' : 'Missing'}`, `Entry: ${hasEntry ? 'OK' : 'Missing'}`, `Button: ${hasButton ? 'OK' : 'Missing'}`],
        tkinterState,
        errorMessage: passed ? undefined : 'Add tk.Entry(root).pack() so your app has a Label, Entry, and Button!',
      };
    }

    case 'html_heading': {
      const htmlState = parseHtmlState(code);
      const token = (check.token || '').toLowerCase();
      const headings = htmlState.elements.filter((el) => el.tag === 'h1' || el.tag === 'h2');
      const passed = headings.some((h) => h.text.trim().length > 0 && (!token || h.text.toLowerCase().includes(token)));
      return {
        passed,
        logs: headings.length ? headings.map((h) => `<${h.tag}>${h.text}</${h.tag}>`) : ['(No heading text yet)'],
        htmlState,
        errorMessage: passed ? undefined : `Put "${check.token || 'your heading'}" inside <h1>...</h1>!`,
      };
    }

    case 'html_paragraph': {
      const htmlState = parseHtmlState(code);
      const token = (check.token || '').toLowerCase();
      const paragraphs = htmlState.elements.filter((el) => el.tag === 'p');
      const passed = paragraphs.some((p) => p.text.trim().length > 0 && (!token || p.text.toLowerCase().includes(token)));
      return {
        passed,
        logs: paragraphs.length ? paragraphs.map((p) => `<p>${p.text}</p>`) : ['(Paragraph is empty)'],
        htmlState,
        errorMessage: passed ? undefined : `Write text mentioning "${check.token}" inside <p>...</p>!`,
      };
    }

    case 'html_button_link': {
      const htmlState = parseHtmlState(code);
      const token = (check.token || '').toLowerCase();
      const requireHref = (check.num ?? 0) === 1;
      const matches = requireHref
        ? htmlState.elements.filter((el) => el.tag === 'a' && Boolean(el.href) && el.text.trim().length > 0 && (!token || el.text.toLowerCase().includes(token)))
        : htmlState.elements.filter((el) => el.tag === 'button' && el.text.trim().length > 0 && (!token || el.text.toLowerCase().includes(token)));
      const passed = matches.length > 0;
      return {
        passed,
        logs: passed ? matches.map((el) => `<${el.tag}>${el.text}</${el.tag}>`) : ['(Missing button/link text or href)'],
        htmlState,
        errorMessage: passed
          ? undefined
          : requireHref
          ? `Set href="https://kidsmodo.dev" and text "${check.token}" inside <a>...</a>!`
          : `Put "${check.token}" inside <button>...</button>!`,
      };
    }

    case 'html_list': {
      const htmlState = parseHtmlState(code);
      const target = check.num ?? 3;
      const cleaned = stripHtmlComments(code);
      const hasUlOrOl = /<(ul|ol)\b[^>]*>[\s\S]*<\/\1>/i.test(cleaned);
      const items = htmlState.elements.filter((el) => el.tag === 'li' && el.text.trim().length > 0);
      const passed = hasUlOrOl && items.length >= target;
      return {
        passed,
        logs: [`List items: ${items.length}/${target}`],
        htmlState,
        errorMessage: passed ? undefined : `Add at least ${target} <li>...</li> items inside <ul>...</ul>!`,
      };
    }

    case 'html_style_card': {
      const htmlState = parseHtmlState(code);
      const targetColor = normalizeColor(check.token || 'pink', '#FF5DB1').toLowerCase();
      const hasText = htmlState.elements.some((el) => el.text.trim().length > 0);
      const passed = htmlState.bgColor.toLowerCase() === targetColor && hasText;
      return {
        passed,
        logs: [`Card background: ${htmlState.bgColor}`],
        htmlState,
        errorMessage: passed ? undefined : `Update style="background-color: ${check.token || 'pink'};" on your <div> card!`,
      };
    }

    case 'html_full_page': {
      const htmlState = parseHtmlState(code);
      const token = (check.token || '').toLowerCase();
      const hasHeading = htmlState.elements.some((el) => (el.tag === 'h1' || el.tag === 'h2') && el.text.trim().length > 0 && (!token || el.text.toLowerCase().includes(token)));
      const hasPara = htmlState.elements.some((el) => el.tag === 'p' && el.text.trim().length > 0);
      const hasBtn = htmlState.elements.some((el) => el.tag === 'button' && el.text.trim().length > 0);
      const passed = hasHeading && hasPara && hasBtn;
      return {
        passed,
        logs: [
          `Heading: ${hasHeading ? 'OK' : 'Missing'}`,
          `Paragraph: ${hasPara ? 'OK' : 'Missing'}`,
          `Button: ${hasBtn ? 'OK' : 'Missing'}`,
        ],
        htmlState,
        errorMessage: passed ? undefined : `Add <h1> containing "${check.token}", a <p> description, and a <button>!`,
      };
    }
  }
}
