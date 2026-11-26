import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Monitor, RefreshCw } from 'lucide-react';
import { pollDisplayPairingStatus, requestDisplayPairingCode } from '@/features/live/api/liveApi';

const STORAGE_SECRET_KEY = 'aurevia_display_secret';
const STORAGE_CODE_KEY = 'aurevia_display_code';

export function ScreenPairingPage() {
  const navigate = useNavigate();
  const [pairingCode, setPairingCode] = useState<string>('');
  const [deviceSecret, setDeviceSecret] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState('Generando código de vinculación...');

  const generateCode = async () => {
    setStatusMsg('Generando código seguro...');
    try {
      const res = await requestDisplayPairingCode();
      setPairingCode(res.pairing_code);
      setDeviceSecret(res.device_secret);
      localStorage.setItem(STORAGE_SECRET_KEY, res.device_secret);
      localStorage.setItem(STORAGE_CODE_KEY, res.pairing_code);
      setStatusMsg('Introduce este código en el Control Center del evento para vincular esta pantalla.');
    } catch {
      setStatusMsg('No se pudo generar el código. Verifica tu conexión a internet.');
    }
  };

  useEffect(() => {
    void generateCode();
  }, []);

  useEffect(() => {
    if (!pairingCode || !deviceSecret) return;
    const timer = window.setInterval(async () => {
      try {
        const res = await pollDisplayPairingStatus(pairingCode, deviceSecret);
        if (res.status === 'paired' && res.slug) {
          navigate(`/screen/${res.slug}`, { replace: true });
        } else if (res.status === 'expired') {
          setStatusMsg('El código caducó. Genera uno nuevo.');
        }
      } catch {
        // Silencioso para tolerar reconexiones temporales
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [pairingCode, deviceSecret, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0C1713] p-6 text-center text-[#FAF7F2]">
      <div className="max-w-lg space-y-6 rounded-3xl border border-[#C5A059]/40 bg-[#14261F] p-10 shadow-2xl">
        <div className="flex items-center justify-center gap-2 text-[#C5A059]">
          <Crown className="h-6 w-6" />
          <span className="font-display text-sm font-bold tracking-[0.3em]">AUREVIA LIVE</span>
        </div>

        <Monitor className="mx-auto h-14 w-14 text-[#C5A059]" />
        <h1 className="font-serif text-3xl font-bold">Vincular Pantalla Gigante</h1>
        <p className="text-sm text-white/75">{statusMsg}</p>

        <div className="rounded-2xl border-2 border-[#C5A059] bg-black/40 py-6 font-mono text-5xl font-bold tracking-[0.25em] text-[#C5A059]">
          {pairingCode || '------'}
        </div>

        <button
          type="button"
          onClick={() => void generateCode()}
          className="inline-flex items-center gap-2 rounded-full border border-[#C5A059]/60 px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#C5A059] hover:bg-[#C5A059]/10"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Generar Nuevo Código
        </button>
      </div>
    </div>
  );
}
