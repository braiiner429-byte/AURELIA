import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

// Chrome desechable. La prueba intercepta las solicitudes antes de abrir Aurevia.
const base = new URL(process.argv[2] ?? 'http://localhost:5174');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname), 'Usa un servidor local.');
const profile = await mkdtemp(join(tmpdir(), 'aurevia-rsvp-'));
const browser = spawn(process.env.AUREVIA_TEST_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless', '--remote-debugging-pipe', '--disable-background-networking',
  '--disable-component-update', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${profile}`,
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true });

const pending = new Map();
const unexpected = [];
let counter = 0;
let buffer = '';
function send(method, params = {}, sessionId) {
  const id = ++counter;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Chrome no respondió a ${method}`));
    }, 12_000);
    pending.set(id, { resolve, reject, timeout });
    browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
}
browser.stdio[4].setEncoding('utf8').on('data', (chunk) => {
  buffer += chunk;
  const messages = buffer.split('\0');
  buffer = messages.pop();
  for (const message of messages) {
    const item = JSON.parse(message);
    if (item.method === 'Fetch.requestPaused') {
      const { request, requestId } = item.params;
      const url = new URL(request.url);
      const backend = /\/(?:auth|rest|storage)\/v1\//.test(url.pathname);
      if (backend) unexpected.push(url.pathname);
      const allowed = url.origin === base.origin && !backend;
      void send(allowed ? 'Fetch.continueRequest' : 'Fetch.failRequest',
        allowed ? { requestId } : { requestId, errorReason: 'BlockedByClient' }, item.sessionId).catch(() => {});
    }
    const callback = pending.get(item.id);
    if (callback) {
      clearTimeout(callback.timeout);
      pending.delete(item.id);
      if (item.error) callback.reject(new Error(item.error.message));
      else callback.resolve(item.result);
    }
  }
});

try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  await page('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await page('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  async function evaluate(fn, ...args) {
    const { result, exceptionDetails } = await page('Runtime.evaluate', {
      expression: `(${fn})(...${JSON.stringify(args)})`, returnByValue: true,
    });
    if (exceptionDetails) throw new Error(result.description ?? exceptionDetails.text);
    return result.value;
  }
  async function until(fn, ...args) {
    for (let retry = 0; retry < 90; retry++) {
      if (await evaluate(fn, ...args)) return;
      await delay(100);
    }
    throw new Error(`No se observó el resultado esperado: ${fn.toString()}`);
  }
  async function navigate(path) {
    await page('Page.navigate', { url: new URL(path, base).href });
    await until((url) => location.href === url && Boolean(document.querySelector('#aurevia-rsvp-section')), new URL(path, base).href);
    await evaluate(() => [...document.querySelectorAll('button')].find((button) =>
      /Entrar sin sonido/.test(button.textContent) || button.getAttribute('aria-label') === 'Abrir invitación con música',
    )?.click());
  }
  async function capture(name) {
    const { data } = await page('Page.captureScreenshot', { format: 'png' });
    const screenshot = join(profile, name);
    await writeFile(screenshot, Buffer.from(data, 'base64'));
    console.log(`Captura móvil: ${screenshot}`);
  }
  const categories = ['boda-valeria-alejandro', 'xv-isabella', 'cumpleanos-golden-night', 'baby-shower-emma', 'graduacion-valentina', 'aurevia-business-summit-2027'];
  const plans = ['essential', 'memories', 'experience'];
  for (const category of categories) {
    for (const plan of plans) {
      const path = `/demo/${category}?plan=${plan}`;
      await navigate(path);
      const initial = await evaluate(() => {
        const section = document.querySelector('#aurevia-rsvp-section');
        return { cards: document.querySelectorAll('#aurevia-rsvp-section').length, text: section.textContent, hasName: Boolean(section.querySelector('input[autocomplete="name"]')) };
      });
      assert.equal(initial.cards, 1, path);
      assert.ok(initial.hasName, path);
      assert.match(initial.text, /¿Nos acompañas\?/);
      assert.doesNotMatch(initial.text, /alimentaci|menú|accesibilidad|observaciones/i);
      const reference = category === categories[0] && plan === plans[0];
      const reducedMotion = category === categories.at(-1) && plan === plans.at(-1);
      if (reference) {
        const point = await evaluate(() => {
          const action = [...document.querySelectorAll('header nav button')].find((el) => el.textContent.includes('Confirmar'));
          const { x, y, width, height } = action.getBoundingClientRect();
          return { x: x + width / 2, y: y + height / 2, width, height };
        });
        assert.ok(point.x < 390 && point.height >= 44, 'El botón debe ser visible y táctil en móvil.');
        await page('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 });
        await page('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 });
        await until(() => {
          const top = document.querySelector('#aurevia-rsvp-section').getBoundingClientRect().top;
          return top >= 90 && top <= 140;
        });
        await delay(400);
        await capture('rsvp-formulario-movil.png');
      }
      if (reducedMotion) await page('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });

      const attending = plan !== 'memories';
      const companion = attending && (await evaluate(() => Boolean([...document.querySelectorAll('#aurevia-rsvp-section button')].find((el) => el.textContent.includes('Añadir acompañante')))));
      await evaluate((attending, companion) => {
        const section = document.querySelector('#aurevia-rsvp-section');
        const fill = (element, value) => {
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(element, value);
          element.dispatchEvent(new Event('input', { bubbles: true }));
        };
        fill(section.querySelector('input[autocomplete="name"]'), 'Lucía de Prueba');
        if (!attending) [...section.querySelectorAll('button')].find((el) => el.textContent === 'No podré asistir').click();
        if (companion) {
          [...section.querySelectorAll('button')].find((el) => el.textContent.includes('Añadir acompañante')).click();
          setTimeout(() => fill(section.querySelector('input[aria-label="Nombre del acompañante 1"]'), 'Ángel de Prueba'), 20);
        }
        section.querySelector('input[type=checkbox]').click();
      }, attending, companion);
      if (companion) await until(() => document.querySelector('input[aria-label="Nombre del acompañante 1"]')?.value === 'Ángel de Prueba');
      await evaluate(() => {
        const button = document.querySelector('#aurevia-rsvp-section form button:last-child');
        const submit = document.querySelector('#aurevia-rsvp-section form');
        if (!button || !submit) throw new Error('No está el formulario de envío');
        submit.requestSubmit();
        if (submit.isConnected) submit.requestSubmit();
      });
      if (reference) {
        assert.ok(await evaluate(() => {
          const button = document.querySelector('.rsvp-accepted-button');
          return button?.disabled && getComputedStyle(button).animationDuration === '0.4s';
        }));
      }
      await until((attending) => document.querySelector('#aurevia-rsvp-section [role=status]')?.textContent.includes(attending ? '¡Qué alegría contar contigo!' : 'Gracias por hacérnoslo saber'), attending);
      const hostTotal = attending ? companion ? 2 : 1 : 0;
      assert.ok(await evaluate((n) => [...document.querySelectorAll('details')].some((el) => el.textContent.includes('Vista del anfitrión') && el.textContent.includes(`Total de asistentes: ${n}`) && el.textContent.includes('Lucía de Prueba')), hostTotal), path);
      if (reference) {
        assert.deepEqual(await evaluate(() => {
          const section = document.querySelector('#aurevia-rsvp-section');
          section.scrollIntoView();
          return [getComputedStyle(section.querySelector('.rsvp-seal')).animationDelay, getComputedStyle(section.querySelector('.rsvp-message')).animationDelay];
        }), ['0s', '0.8s']);
        await delay(1900);
        await capture('rsvp-confirmacion-movil.png');
      }
      if (reducedMotion) assert.equal(await evaluate(() => getComputedStyle(document.querySelector('.rsvp-seal')).animationName), 'none');
      await navigate(path);
      assert.ok(await evaluate(() => document.querySelector('#aurevia-rsvp-section [role=status]')?.textContent.includes('Lucía de Prueba')));
      await evaluate(() => [...document.querySelectorAll('button')].find((el) => el.textContent === 'Reiniciar demostración').click());
      await until(() => Boolean(document.querySelector('#aurevia-rsvp-section form')));
      console.log(`OK ${path}`);
    }
  }
  async function openDemo(path) {
    const url = new URL(path, base).href;
    await page('Page.navigate', { url });
    await until((expected) => location.href === expected && document.readyState === 'complete', url);
  }

  await openDemo('/demo/social?tab=galeria');
  await until(() => document.body.textContent.includes('Gran Galería Oficial'));
  await openDemo('/demo/live');
  await until(() => Boolean(document.querySelector('button[aria-label="Siguiente escena"]')));
  await evaluate(() => document.querySelector('button[aria-label="Siguiente escena"]').click());
  await openDemo('/demo/play');
  await until(() => document.querySelector('h1')?.textContent.includes('Explora cada dinámica'));
  await evaluate(() => [...document.querySelectorAll('article')].find((card) =>
    card.textContent.includes('¿Cuánto me conoces?')).querySelector('button').click());
  await until(() => [...document.querySelectorAll('button')].some((button) => button.textContent.includes('Selecciona una respuesta')));
  await evaluate(() => [...document.querySelectorAll('button:not(:disabled)')].find((button) =>
    button.querySelector('span')?.textContent === 'A').click());
  await evaluate(() => [...document.querySelectorAll('button:not(:disabled)')].find((button) =>
    button.textContent.includes('Confirmar respuesta')).click());
  await until(() => [...document.querySelectorAll('button')].some((button) => button.textContent.includes('Siguiente pregunta')));
  console.log('OK: galería Social, controles de escenas Live y primera respuesta de la Trivia de Play.');
  assert.deepEqual(unexpected, [], 'Las demostraciones intentaron acceder a un backend');
} finally {
  browser.kill();
}
