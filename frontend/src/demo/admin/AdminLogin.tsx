import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Landmark,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { ADMIN_DEMO_CREDENTIALS } from './adminMockData';

interface AdminLoginProps {
  onLoginSuccess: () => void;
  onBackToVisitor: () => void;
}

export function AdminLogin({ onLoginSuccess, onBackToVisitor }: AdminLoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      setErrorMessage('Vui lòng nhập đầy đủ Email quản trị và Mật khẩu.');
      return;
    }

    if (
      cleanEmail === ADMIN_DEMO_CREDENTIALS.email &&
      cleanPassword === ADMIN_DEMO_CREDENTIALS.password
    ) {
      setErrorMessage(null);
      onLoginSuccess();
    } else {
      setErrorMessage(
        'Thông tin đăng nhập không chính xác. Vui lòng kiểm tra lại hoặc dùng tài khoản Demo bên dưới.'
      );
    }
  };

  const handleFillDemo = () => {
    setEmail(ADMIN_DEMO_CREDENTIALS.email);
    setPassword(ADMIN_DEMO_CREDENTIALS.password);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-[#F8FAFC] flex flex-col justify-between px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-5xl flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToVisitor}
          className="inline-flex items-center gap-2 rounded-lg border border-[#334155] bg-[#1E293B] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#334155] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Quay về Cổng Du khách
        </button>

        <span className="inline-flex items-center gap-2 rounded-full border border-[#334155] bg-[#1B2336] px-3 py-1 font-mono text-[11px] text-[#94A3B8]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
          VME OPERATIONS PORTAL
        </span>
      </div>

      <main className="mx-auto w-full max-w-md my-10">
        <div className="rounded-2xl border border-[#334155] bg-[#1B2336] p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="space-y-2 text-center">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#1E293B] border border-[#475569] text-[#22C55E]">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC]">
              Đăng nhập Quản trị Bảo tàng
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
              Khu vực nội bộ theo dõi lưu lượng khách, kiểm soát check-in vé QR và thống kê bán vé VME.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[#EF4444]/50 bg-[#EF4444]/15 p-3.5 text-xs text-red-200"
            >
              <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#CBD5E1]">
                Email / Tài khoản quản trị
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@vme.org.vn"
                className="w-full h-11 rounded-xl border border-[#475569] bg-[#0F172A] px-3.5 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/25"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#CBD5E1]">
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 rounded-xl border border-[#475569] bg-[#0F172A] pl-3.5 pr-11 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#22C55E] text-sm font-semibold text-[#0F172A] hover:bg-[#16A34A] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1B2336]"
            >
              Đăng nhập Hệ thống Quản trị
            </button>
          </form>

          {/* Thesis Demo Helper Box */}
          <div className="rounded-xl border border-[#334155] bg-[#0F172A]/80 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#F8FAFC]">
                <KeyRound className="w-3.5 h-3.5 text-[#22C55E]" aria-hidden="true" />
                Tài khoản Demo Khóa luận
              </span>
              <span className="font-mono text-[10px] text-[#94A3B8]">UI Demo Auth</span>
            </div>
            <div className="font-mono text-[11px] text-[#CBD5E1] space-y-0.5">
              <div>Email: {ADMIN_DEMO_CREDENTIALS.email}</div>
              <div>Mật khẩu: {ADMIN_DEMO_CREDENTIALS.password}</div>
            </div>
            <button
              type="button"
              onClick={handleFillDemo}
              className="w-full rounded-lg border border-[#475569] bg-[#1E293B] py-2 text-xs font-medium text-[#F8FAFC] hover:bg-[#334155] transition-colors cursor-pointer"
            >
              Điền nhanh tài khoản Demo
            </button>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#94A3B8]">
        <div className="flex items-center gap-2">
          <Landmark className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
          <span>VME-SmartAI • Cổng Điều hành Nội bộ</span>
        </div>
        <span>Dữ liệu giao diện Demo • Chưa nối API xác thực thực tế</span>
      </footer>
    </div>
  );
}
