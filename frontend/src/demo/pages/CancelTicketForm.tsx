import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { CANCEL_MESSAGES, cancelTicketBooking, type CancelResult } from '../ticketApi';
import { useVisitorText } from '../visitorLanguage';

export function CancelTicketForm({ onCancelled }: { onCancelled: (code: string) => void }) {
  const t = useVisitorText();
  const [input, setInput] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [outcome, setOutcome] = useState<{ code: string; result: CancelResult } | null>(null);
  const code = input.trim().toUpperCase();

  const cancel = async () => {
    setIsCancelling(true);
    const result = await cancelTicketBooking(code);
    setIsCancelling(false);
    setConfirming(false);
    setOutcome({ code, result });
    if (result === 'cancelled') {
      setInput('');
      onCancelled(code);
    }
  };

  const succeeded = outcome?.result === 'cancelled';
  const OutcomeIcon = succeeded ? CheckCircle2 : AlertCircle;

  return (
    <section
      aria-labelledby="cancel-ticket-title"
      className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-4"
    >
      <div className="space-y-1">
        <h2 id="cancel-ticket-title" className="font-serif text-xl font-semibold text-[#09090B]">
          {t('Hủy vé đã đặt')}
        </h2>
        <p className="text-xs text-[#475569]">
          {t('Nhập mã vé in dưới mã QR. Chỉ hủy được vé chưa dùng và chưa qua ngày tham quan.')}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setOutcome(null);
          setConfirming(true);
        }}
        className="flex flex-col sm:flex-row sm:items-end gap-3"
      >
        <div className="flex-1 space-y-1.5">
          <label htmlFor="cancel-code" className="block text-xs font-semibold text-[#09090B]">
            {t('Mã vé cần hủy')}
          </label>
          <input
            id="cancel-code"
            type="text"
            required
            pattern=".*\S.*"
            autoComplete="off"
            spellCheck={false}
            value={input}
            disabled={isCancelling}
            onChange={(e) => {
              setInput(e.target.value);
              setConfirming(false);
              setOutcome(null);
            }}
            placeholder="VME-20261230-0830-XXXXXXXX"
            className="w-full h-11 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 font-mono text-sm uppercase text-[#09090B] placeholder:text-[#94A3B8] focus:border-[#18181B] focus:bg-white focus:outline-none"
          />
        </div>
        {!confirming && (
          <button
            type="submit"
            className="h-11 rounded-xl border border-red-300 bg-white px-5 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            {t('Hủy vé')}
          </button>
        )}
      </form>

      {confirming && (
        <div role="alert" className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
          <p>
            {t('Bạn chắc chắn muốn hủy vé này? Vé đã hủy không khôi phục được:')}{' '}
            <strong className="font-mono break-all">{code}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void cancel()}
              disabled={isCancelling}
              className="h-11 rounded-xl bg-red-700 px-4 font-semibold text-white hover:bg-red-800 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isCancelling ? t('Đang hủy vé...') : t('Xác nhận hủy vé')}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={isCancelling}
              className="h-11 rounded-xl border border-[#E4E4E7] bg-white px-4 font-semibold text-[#18181B] hover:border-[#18181B]/40 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {t('Giữ lại vé')}
            </button>
          </div>
        </div>
      )}

      {outcome && (
        <div
          role={succeeded ? 'status' : 'alert'}
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
            succeeded ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          <OutcomeIcon className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <div className="font-mono font-semibold break-all">{outcome.code}</div>
            <div>{t(CANCEL_MESSAGES[outcome.result])}</div>
          </div>
        </div>
      )}
    </section>
  );
}
