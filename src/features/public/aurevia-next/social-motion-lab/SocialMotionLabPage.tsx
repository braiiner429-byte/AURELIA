import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { stackFrame } from './motionModel';
import './socialMotionLab.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const photos = [
  { title: 'La llegada', image: 'demo-xv-cover', alt: 'Retrato editorial de una celebración de quince años' },
  { title: 'El encuentro', image: 'wedding-moment-1', alt: 'Recuerdo fotográfico de una boda' },
  { title: 'El brindis', image: 'corporate-moment-2', alt: 'Momento compartido en un encuentro corporativo' },
  { title: 'La última mirada', image: 'birthday-moment-2', alt: 'Recuerdo de la celebración de un cumpleaños' },
];

const last = photos.length - 1;

export default function SocialMotionLabPage() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [animated, setAnimated] = useState(false);
  const [params] = useSearchParams();
  const showMetrics = params.get('metrics') === '1';

  useGSAP(() => {
    const section = root.current?.querySelector<HTMLElement>('[data-lab-track]');
    const stage = root.current?.querySelector<HTMLElement>('[data-lab-stage]');
    const panels = [...(root.current?.querySelectorAll<HTMLElement>('[data-lab-panel]') ?? [])];
    const metric = root.current?.querySelector<HTMLOutputElement>('[data-lab-metrics]');
    if (!section || !stage || !panels.length) return;

    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const model = { position: 0 };
      let current = -1;
      let draws = 0;
      let cost = 0;
      let priorFrame = 0;
      let intervalCount = 0;
      let intervals = 0;
      let paintTime = 0;
      const setters = panels.map((panel) => ({
        travel: gsap.quickSetter(panel, '--travel', '%'),
        lift: gsap.quickSetter(panel, '--lift', 'px'),
        scale: gsap.quickSetter(panel, '--scale'),
        rotation: gsap.quickSetter(panel, '--tilt', 'deg'),
        shade: gsap.quickSetter(panel, '--light'),
        opacity: gsap.quickSetter(panel, 'opacity'),
      }));

      function render() {
        const begin = metric ? performance.now() : 0;
        setters.forEach((set, i) => {
          const frame = stackFrame(i, model.position);
          set.travel(frame.travel);
          set.lift(frame.lift);
          set.scale(frame.scale);
          set.rotation(frame.rotation);
          set.shade(frame.brightness);
          set.opacity(frame.opacity);
        });
        const index = Math.round(model.position);
        if (current !== index) {
          current = index;
          setActive(index);
        }
        if (metric) {
          const elapsed = begin - priorFrame;
          if (priorFrame && elapsed < 120) {
            intervals += elapsed;
            intervalCount++;
          }
          priorFrame = begin;
          cost += performance.now() - begin;
          draws++;
          if (draws === 1 || begin - paintTime > 200) {
            metric.textContent = draws + ' cuadros · JS ' + (cost / draws).toFixed(2) + ' ms/cuadro' +
              (intervalCount ? ' · intervalo ' + (intervals / intervalCount).toFixed(1) + ' ms' : '');
            paintTime = begin;
          }
        }
      }

      stage.dataset.animated = 'true';
      setAnimated(true);
      render();
      gsap.to(model, {
        position: last,
        ease: 'none',
        onUpdate: render,
        scrollTrigger: { trigger: section, start: 'top top', end: 'bottom bottom', scrub: .62, invalidateOnRefresh: true },
      });

      return () => {
        delete stage.dataset.animated;
        panels.forEach((panel) => panel.removeAttribute('style'));
        setAnimated(false);
        setActive(0);
      };
    });
    return () => media.revert();
  }, { scope: root, dependencies: [showMetrics], revertOnUpdate: true });

  function inspect(index: number) {
    const track = root.current?.querySelector<HTMLElement>('[data-lab-track]');
    if (!track) return;
    if (!animated) {
      track.querySelectorAll('[data-lab-panel]')[index]?.scrollIntoView({ block: 'start' });
      return;
    }
    const start = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: start + (track.offsetHeight - window.innerHeight) * index / last, behavior: 'instant' });
  }

  return (
    <main ref={root} className="social-motion-lab">
      <header className="social-motion-lab__intro">
        <p>Aurevia Social · Laboratorio local</p>
        <h1>Memorias en secuencia</h1>
        <button type="button" onClick={() => inspect(0)}>Comenzar recorrido ↓</button>
      </header>
      <section data-lab-track className="social-motion-lab__track" aria-label="Apilamiento de fotografías por desplazamiento">
        <div data-lab-stage className="social-motion-lab__stage">
          <nav aria-label="Estados de la secuencia">
            {photos.map((photo, index) => (
              <button key={photo.image} type="button" aria-current={animated && index === active ? 'step' : undefined}
                aria-label={'Estado ' + (index + 1) + ', ' + photo.title}
                onClick={() => inspect(index)}>
                0{index + 1}
              </button>
            ))}
          </nav>
          <div className="social-motion-lab__deck">
            {photos.map((photo, index) => (
              <figure key={photo.image} data-lab-panel>
                <img src={'/images/editorial/' + photo.image + '.webp'} alt={photo.alt}
                  loading={index < 2 ? 'eager' : 'lazy'} decoding="async" width={1200} height={800} />
                <figcaption><span>0{index + 1} / 04</span>{photo.title}</figcaption>
              </figure>
            ))}
          </div>
          {showMetrics && <output data-lab-metrics>Desplázate para registrar cuadros</output>}
        </div>
      </section>
      <footer className="social-motion-lab__ending">
        <button type="button" onClick={() => inspect(0)}>Volver al inicio ↑</button>
      </footer>
    </main>
  );
}

