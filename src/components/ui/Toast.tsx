import { useSkatingStore } from '../../store/useSkatingStore';

export function Toast() {
  const { toastMessage } = useSkatingStore();

  return (
    <div
      className={`fixed bottom-28 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] px-4 py-2.5 rounded-2xl bg-slate-900/95 backdrop-blur-sm text-white text-sm font-semibold shadow-xl pointer-events-none transition-all duration-300 ${
        toastMessage ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      }`}
    >
      {toastMessage || ''}
    </div>
  );
}
