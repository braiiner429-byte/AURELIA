import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const root = new URL(process.argv[2] ?? 'http://localhost:5174');
if (!['localhost', '127.0.0.1'].includes(root.hostname)) throw new Error('Usa un servidor de prueba local.');
const chrome = process.env.AUREVIA_TEST_CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = await mkdtemp(join(tmpdir(), 'aurevia-print-test-'));
const browser = spawn(chrome, [
  '--headless', '--remote-debugging-pipe', '--disable-background-networking', '--disable-component-update', '--no-first-run',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1', `--user-data-dir=${profile}`,
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true });
let buffer = '';
let counter = 0;
const pending = new Map();
const faults = [];
browser.once('error', (error) => faults.push(error.message));
browser.stdio[4].setEncoding('utf8').on('data', (chunk) => {
  const messages = (buffer + chunk).split('\0');
  buffer = messages.pop();
  for (const message of messages) {
    const decoded = JSON.parse(message);
    if (decoded.method === 'Runtime.exceptionThrown') faults.push(decoded.params.exceptionDetails.exception?.description);
    if (decoded.method === 'Fetch.requestPaused') {
      void send('Fetch.failRequest', { requestId: decoded.params.requestId, errorReason: 'BlockedByClient' }, decoded.sessionId).catch(() => {});
    }
    const callback = pending.get(decoded.id);
    if (!callback) continue;
    clearTimeout(callback.timeout);
    pending.delete(decoded.id);
    if (decoded.error) callback.reject(new Error(decoded.error.message));
    else callback.resolve(decoded.result);
  }
});

function send(method, params = {}, sessionId) {
  const id = ++counter;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`Chrome no respondió a ${method}`));
    }, 15_000);
    pending.set(id, { resolve, reject, timeout });
    browser.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
}

try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const page = (method, params) => send(method, params, sessionId);
  const evaluate = async (expression) => (await page('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  const viewport = (width, height) => page('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  async function waitFor(expression, failure) {
    for (let i = 0; i < 100; i++) {
      if (await evaluate(expression)) return;
      await delay(80);
    }
    throw new Error([failure, ...faults.filter(Boolean)].join('\n'));
  }
  async function click(label) {
    const selector = `[...document.querySelectorAll('button')].find(el => el.textContent.trim() === ${JSON.stringify(label)})`;
    await waitFor(`Boolean(${selector})`, `No apareció el botón «${label}».`);
    await evaluate(`(${selector}).click()`);
  }
  async function capture(name) {
    const { data } = await page('Page.captureScreenshot', { format: 'png' });
    const path = join(profile, name);
    await writeFile(path, Buffer.from(data, 'base64'));
    console.log(path);
  }

  await page('Runtime.enable');
  await page('Fetch.enable', { patterns: [{ urlPattern: '*__aurevia_local_sync*' }] });
  await viewport(1440, 1050);
  await page('Page.navigate', { url: new URL('/scripts/fixtures/print-studio.html?test=1', root).href });
  let result;
  for (let i = 0; i < 450; i++) {
    result = await evaluate('document.getElementById("result")?.textContent');
    if (result && result !== 'Pendiente') break;
    if (faults.length) throw new Error(faults.join('\n'));
    await delay(100);
  }
  await capture('estudio-grafico.png');
  if (!result?.startsWith('OK:')) throw new Error(result ?? 'El estudio no terminó la prueba.');
  console.log(result);
  await viewport(390, 920);
  await delay(250);
  if ((await evaluate('document.documentElement.scrollWidth')) > 390) throw new Error('La interfaz móvil se sale del ancho de pantalla.');
  await evaluate('document.querySelector("canvas[aria-label=\\"Vista previa de la hoja\\"]")?.scrollIntoView({block:"center",behavior:"instant"})');
  await capture('estudio-grafico-movil.png');

  await viewport(1250, 900);
  const studio = '/local/studio/local-valeria-alejandro';
  const guest = '/social/valeria-alejandro?tab=camara';
  const go = (path) => page('Page.navigate', { url: new URL(path, root).href });
  async function openPermissions() {
    await click('Aurevia Social');
    await click('2. Cámara y marcos fotográficos');
    await click('Disponibilidad y permisos');
  }
  const availability = `[...document.querySelectorAll('select')].find(el => el.querySelector('option[value=always]'))`;
  const flags = `[...document.querySelectorAll('label')].filter(el => /Permitir descarga de fotos con marco|Permitir elegir fotografía desde galería/.test(el.textContent)).map(el => el.querySelector('input'))`;
  async function setAvailability(value) {
    await waitFor(`Boolean(${availability})`, 'No apareció la disponibilidad de cámara.');
    await evaluate(`{ const input = ${availability}; input.value = "${value}"; input.dispatchEvent(new Event('change', { bubbles: true })); }`);
  }

  await go(studio);
  await openPermissions();
  await setAvailability('after');
  await evaluate(`for (const input of ${flags}) if (input.checked) input.click()`);
  await click('Guardar marcos');
  await waitFor("document.body.textContent.includes('Cambios guardados en local.')", 'El editor no confirmó el guardado local.');
  await evaluate('window.__aureviaPrintBeforeReload = true');
  await page('Page.reload');
  await waitFor('window.__aureviaPrintBeforeReload !== true', 'Chrome no reemplazó el documento al recargar.');
  await openPermissions();
  await waitFor(`(${availability})?.value === "after" && (${flags}).length === 2 && (${flags}).every(input => !input.checked)`, 'Los permisos no se recuperaron al recargar.');
  await go(guest);
  await waitFor("document.body.textContent.includes('La cámara no está disponible en este momento.')", 'La vista invitada no aplicó el horario.');
  await go(studio);
  await openPermissions();
  await setAvailability('always');
  await click('Guardar marcos');
  await waitFor("document.body.textContent.includes('Cambios guardados en local.')", 'No se guardó la apertura de cámara.');
  await go(guest);
  await waitFor(`Boolean(document.querySelector('button[aria-label="Activar cámara"]'))`, 'La vista invitada no abrió la cámara.');
  if (await evaluate(`Boolean(document.querySelector('button[aria-label="Seleccionar fotografía existente"]'))`)) throw new Error('La vista invitada dejó habilitado el selector de galería.');
  console.log('OK: editor compartido, recarga, horario y galería en la vista invitada local.');
} finally {
  browser.kill();
}
