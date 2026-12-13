import { SIGNATURE_DEMO } from '@/features/demo/signatureDemo';
import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, X } from 'lucide-react';
import gsap from 'gsap';
import type { SocialPanel } from './socialGalleryContent';

export interface OpenSocialPanel {
  index: number;
  trigger: HTMLElement;
  photo: DOMRect;
  scrollY: number;
}

interface Props {
  panel: SocialPanel;
  selection: OpenSocialPanel;
  reducedMotion: boolean;
  onClose: () => void;
}

export function SocialPanelDetail({
  panel,
  selection,
  reducedMotion,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const animation = useRef<gsap.core.Timeline>();
  const closing = useRef(false);
  const shouldRestore = useRef(true);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const photo = photoRef.current;
    const copy = copyRef.current;
    if (!dialog || !photo || !copy) return;
    closing.current = false;
    dialog.showModal();

    const destination = photo.getBoundingClientRect();
    const source = selection.photo;
    if (!reducedMotion && destination.width && destination.height) {
      gsap.set(photo, {
        x: source.left - destination.left,
        y: source.top - destination.top,
        scaleX: source.width / destination.width,
        scaleY: source.height / destination.height,
        rotationY: -10,
        transformPerspective: 1100,
        transformOrigin: 'top left',
      });
      animation.current = gsap
        .timeline()
        .to(photo, {
          x: 0,
          y: 0,
          scaleX: 1,
          scaleY: 1,
          rotationY: 0,
          duration: 0.6,
          ease: 'power3.inOut',
        })
        .fromTo(
          copy,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' },
          0.28,
        );
    }

    return () => {
      animation.current?.kill();
      animation.current = undefined;
      dialog.close();
      if (shouldRestore.current && selection.trigger.isConnected) {
        if (window.scrollY !== selection.scrollY) {
          window.scrollTo({ top: selection.scrollY, behavior: 'instant' });
        }
        selection.trigger.focus({ preventScroll: true });
      }
    };
  }, [reducedMotion, selection]);

  function close() {
    if (closing.current) return;
    closing.current = true;
    const timeline = animation.current;
    if (reducedMotion || !timeline || timeline.time() === 0) {
      onClose();
      return;
    }
    timeline.eventCallback('onReverseComplete', onClose);
    timeline.timeScale(1.5).reverse();
  }

  const tabHref = { inicio: SIGNATURE_DEMO.social, camara: SIGNATURE_DEMO.camera, galeria: SIGNATURE_DEMO.gallery, mensajes: SIGNATURE_DEMO.messages }[panel.tab];

  return (
    <dialog
      ref={dialogRef}
      className="aurevia-social-detail"
      aria-labelledby="aurevia-social-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <button
        type="button"
        className="aurevia-social-close"
        aria-label="Cerrar detalle de recuerdo"
        onClick={close}
        autoFocus
      >
        <X size={20} aria-hidden="true" />
      </button>
      <div className="aurevia-social-detail-layout">
        <div ref={photoRef} className="aurevia-social-detail-photo">
          <img
            src={panel.image}
            alt={panel.alt}
            decoding="async"
            style={{
              objectPosition: (panel.focus ?? [0.5, 0.5]).map((v) => `${v * 100}%`).join(' '),
            }}
            onError={(event) => {
              if (event.currentTarget.getAttribute('src') !== panel.fallbackImage) {
                event.currentTarget.src = panel.fallbackImage;
              }
            }}
          />
        </div>
        <div ref={copyRef} className="aurevia-social-detail-copy">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#876637]">
            {panel.momentTag}
          </p>
          <h3
            id="aurevia-social-detail-title"
            className="mt-2 font-serif text-3xl text-[#342D27] sm:text-4xl"
          >
            {panel.caption}
          </h3>
          <p className="mt-2 text-xs font-medium uppercase tracking-[0.16em] text-[#68574A]">
            Compartida por {panel.guest}
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#68574A]">{panel.message}</p>
          {panel.note && (
            <blockquote className="mt-5 border-l-2 border-[#B99A65] pl-4 font-serif text-lg italic text-[#342D27]">
              {panel.note}
            </blockquote>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              className="aurevia-social-demo"
              to={SIGNATURE_DEMO.social}
              onClick={() => {
                shouldRestore.current = false;
                onClose();
              }}
            >
              Vive Aurevia Social <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link
              className="inline-flex min-h-[44px] items-center gap-2 border border-[#876637]/45 bg-[#FFFDFA] px-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#342D27] transition hover:border-[#876637] hover:bg-[#EDE2D2]"
              to={tabHref}
              onClick={() => {
                shouldRestore.current = false;
              }}
            >
              Prueba la experiencia <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </dialog>
  );
}
