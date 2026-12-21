import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { fadeInUp } from '../../core/animations/animations';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  animations: [fadeInUp],
  styles: [
    `
      :host {
        display: block;
        --lt-primary: #4b167d;
        --lt-deep: #28103f;
        --lt-accent: #a42ac0;
        --lt-lila: #e9d5f5;
        --lt-bg: #f7f4fa;
        --lt-text: #29163b;
        --lt-muted: #777080;
        --lt-border: #e4d8ef;
      }

      .shell {
        min-height: 100dvh;
        display: grid;
        grid-template-columns: 1fr;
        background: var(--lt-bg);
      }

      .brand {
        position: relative;
        isolation: isolate;
        display: none;
        flex-direction: column;
        justify-content: space-between;
        min-height: 100dvh;
        padding: 2rem 2.75rem 2.4rem;
        color: #fff;
        overflow: hidden;
      }

      .brand__img {
        position: absolute;
        inset: 0;
        z-index: -20;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: 55% 65%;
      }

      .brand__veil {
        position: absolute;
        inset: 0;
        z-index: -10;
        background:
          linear-gradient(
            90deg,
            rgba(40, 16, 63, 0.78) 0%,
            rgba(75, 22, 125, 0.42) 48%,
            rgba(75, 22, 125, 0.18) 100%
          ),
          linear-gradient(
            180deg,
            rgba(40, 16, 63, 0.58) 0%,
            rgba(75, 22, 125, 0.12) 38%,
            rgba(40, 16, 63, 0.62) 100%
          );
      }

      .brand__fade {
        position: absolute;
        top: 0;
        right: 0;
        bottom: 0;
        width: 8rem;
        z-index: -5;
        background: linear-gradient(
          90deg,
          rgba(75, 22, 125, 0) 0%,
          rgba(75, 22, 125, 0.28) 45%,
          rgba(40, 16, 63, 0.55) 100%
        );
        pointer-events: none;
      }

      .brand__top {
        display: flex;
        align-items: center;
        gap: 0.85rem;
      }

      .brand__mark {
        width: 2.5rem;
        height: 2.5rem;
        object-fit: contain;
        filter: brightness(0) invert(1);
      }

      .brand__name {
        font-size: 1.05rem;
        font-weight: 800;
        letter-spacing: 0.12em;
      }

      .brand__tag {
        margin-top: 0.15rem;
        font-size: 0.62rem;
        letter-spacing: 0.28em;
        text-transform: uppercase;
        color: rgba(255, 255, 255, 0.78);
      }

      .brand__body {
        max-width: 32rem;
        margin: auto 0;
        padding: 2rem 0;
      }

      .brand__kicker {
        margin: 0 0 1rem;
        font-size: 0.7rem;
        font-weight: 600;
        letter-spacing: 0.28em;
        text-transform: uppercase;
        color: rgba(233, 213, 245, 0.92);
      }

      .brand__title {
        margin: 0;
        font-size: clamp(2.3rem, 3.2vw, 3.2rem);
        font-weight: 800;
        line-height: 1.12;
        letter-spacing: -0.02em;
      }

      .brand__title span {
        color: #e9d5f5;
      }

      .brand__copy {
        margin: 1.1rem 0 0;
        font-size: 1rem;
        line-height: 1.55;
        color: rgba(255, 255, 255, 0.9);
        max-width: 28rem;
      }

      .features {
        display: flex;
        align-items: stretch;
        margin-top: 2rem;
        padding: 0.9rem 0.25rem;
        border-radius: 1rem;
        border: 1px solid rgba(255, 255, 255, 0.18);
        background: rgba(40, 16, 63, 0.45);
        backdrop-filter: blur(8px);
      }

      .features__item {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
        padding: 0.35rem 0.65rem;
        text-align: center;
      }

      .features__item + .features__item {
        border-left: 1px solid rgba(255, 255, 255, 0.16);
      }

      .features__item svg {
        width: 1.25rem;
        height: 1.25rem;
      }

      .features__item span {
        font-size: 0.76rem;
        font-weight: 600;
      }

      .auth {
        display: flex;
        flex-direction: column;
        justify-content: center;
        padding: 1.5rem 1.15rem;
        background: var(--lt-bg);
      }

      .auth__mobile {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        margin: 0 auto 1.4rem;
        width: 100%;
        max-width: 28rem;
      }

      .auth__mobile img {
        width: 2.25rem;
        height: 2.25rem;
        object-fit: contain;
        filter: brightness(0) saturate(100%) invert(15%) sepia(54%) saturate(3200%) hue-rotate(261deg)
          brightness(0.92);
      }

      .auth__mobile-name {
        font-size: 0.95rem;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: var(--lt-primary);
      }

      .auth__mobile-tag {
        margin-top: 0.1rem;
        font-size: 0.58rem;
        letter-spacing: 0.24em;
        text-transform: uppercase;
        color: var(--lt-muted);
      }

      .auth__card {
        width: 100%;
        max-width: 28rem;
        margin: 0 auto;
        padding: 2rem 1.55rem 1.55rem;
        border-radius: 1.25rem;
        background: #fff;
        border: 1px solid rgba(75, 22, 125, 0.06);
        box-shadow: 0 12px 40px rgba(41, 22, 59, 0.06);
      }

      .auth__logo {
        display: flex;
        justify-content: center;
        margin-bottom: 1.35rem;
      }

      .auth__logo img {
        width: 3rem;
        height: 3rem;
        object-fit: contain;
        filter: brightness(0) saturate(100%) invert(15%) sepia(54%) saturate(3200%) hue-rotate(261deg)
          brightness(0.92);
      }

      .auth__heading {
        display: flex;
        gap: 0.85rem;
        align-items: flex-start;
      }

      .auth__bar {
        width: 3px;
        min-height: 2.7rem;
        align-self: stretch;
        border-radius: 999px;
        background: linear-gradient(180deg, var(--lt-primary), var(--lt-accent));
        flex-shrink: 0;
      }

      .auth__title {
        margin: 0;
        font-size: 1.75rem;
        font-weight: 800;
        letter-spacing: -0.02em;
        color: var(--lt-primary);
        line-height: 1.15;
      }

      .auth__desc {
        margin: 0.4rem 0 0;
        font-size: 0.92rem;
        color: var(--lt-muted);
        line-height: 1.45;
      }

      .auth__error {
        margin-top: 1.1rem;
        padding: 0.75rem 0.9rem;
        border-radius: 0.75rem;
        border: 1px solid rgba(185, 28, 28, 0.25);
        background: rgba(185, 28, 28, 0.06);
        color: #9f1d1d;
        font-size: 0.875rem;
      }

      .auth__hint {
        margin-top: 0.85rem;
        padding: 0.7rem 0.85rem;
        border-radius: 0.75rem;
        border: 1px solid rgba(75, 22, 125, 0.12);
        background: rgba(75, 22, 125, 0.04);
        color: var(--lt-text);
        font-size: 0.82rem;
        line-height: 1.45;
      }

      .auth__form {
        margin-top: 1.55rem;
        display: flex;
        flex-direction: column;
        gap: 1.1rem;
      }

      .field-label {
        display: block;
        margin-bottom: 0.45rem;
        font-size: 0.68rem;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
        color: var(--lt-primary);
      }

      .field-control {
        position: relative;
      }

      .field-control__icon {
        position: absolute;
        left: 1rem;
        top: 50%;
        transform: translateY(-50%);
        width: 1.15rem;
        height: 1.15rem;
        color: var(--lt-muted);
        pointer-events: none;
      }

      .field-input {
        width: 100%;
        height: 3.5rem;
        padding: 0 1rem 0 2.85rem;
        border-radius: 0.85rem;
        border: 1px solid var(--lt-border);
        background: #fff;
        color: var(--lt-text);
        font-size: 0.95rem;
        outline: none;
        transition:
          border-color 160ms ease,
          box-shadow 160ms ease;
      }

      .field-input::placeholder {
        color: #a49eab;
      }

      .field-input:focus {
        border-color: var(--lt-primary);
        box-shadow: 0 0 0 3px rgba(75, 22, 125, 0.12);
      }

      .field-input.is-invalid {
        border-color: rgba(185, 28, 28, 0.55);
        box-shadow: 0 0 0 3px rgba(185, 28, 28, 0.08);
      }

      .field-input--password {
        padding-right: 3rem;
      }

      .field-toggle {
        position: absolute;
        right: 0.55rem;
        top: 50%;
        transform: translateY(-50%);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2.25rem;
        height: 2.25rem;
        border: 0;
        border-radius: 0.55rem;
        background: transparent;
        color: var(--lt-muted);
        cursor: pointer;
      }

      .field-toggle:hover {
        color: var(--lt-primary);
        background: rgba(75, 22, 125, 0.05);
      }

      .auth__row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        flex-wrap: wrap;
      }

      .remember {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 0.84rem;
        color: var(--lt-text);
        cursor: pointer;
        user-select: none;
      }

      .remember input {
        width: 1rem;
        height: 1rem;
        accent-color: var(--lt-primary);
        cursor: pointer;
      }

      .forgot-link {
        border: 0;
        background: none;
        padding: 0;
        font-size: 0.84rem;
        color: var(--lt-primary);
        text-decoration: underline;
        text-underline-offset: 2px;
        cursor: pointer;
      }

      .forgot-link:hover {
        color: var(--lt-accent);
      }

      .submit-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.55rem;
        width: 100%;
        height: 3.6rem;
        margin-top: 0.2rem;
        border: 0;
        border-radius: 0.9rem;
        background: linear-gradient(90deg, #4b167d 0%, #6b1f9e 55%, #8a24b0 100%);
        color: #fff;
        font-size: 0.98rem;
        font-weight: 700;
        cursor: pointer;
        transition:
          transform 160ms ease,
          box-shadow 160ms ease,
          opacity 160ms ease,
          filter 160ms ease;
        box-shadow: 0 8px 22px rgba(75, 22, 125, 0.22);
      }

      .submit-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 12px 28px rgba(75, 22, 125, 0.3);
        filter: brightness(1.04);
      }

      .submit-btn:active:not(:disabled) {
        transform: translateY(0);
      }

      .submit-btn:disabled {
        opacity: 0.65;
        cursor: not-allowed;
        box-shadow: none;
      }

      .auth__footer {
        display: flex;
        align-items: center;
        gap: 0.85rem;
        margin-top: 1.6rem;
      }

      .auth__footer-line {
        flex: 1;
        height: 1px;
        background: rgba(75, 22, 125, 0.12);
      }

      .auth__footer-text {
        margin: 0;
        white-space: nowrap;
        font-size: 0.875rem;
        color: var(--lt-muted);
      }

      .auth__footer-text a {
        font-weight: 700;
        color: var(--lt-primary);
        text-decoration: none;
      }

      .auth__footer-text a:hover {
        color: var(--lt-accent);
        text-decoration: underline;
      }

      @media (min-width: 1024px) {
        .shell {
          grid-template-columns: minmax(0, 1.15fr) minmax(26rem, 0.9fr);
        }

        .brand {
          display: flex;
        }

        .brand__fade {
          display: block;
        }

        .auth__mobile {
          display: none;
        }

        .auth {
          padding: 2.5rem 3rem;
        }

        .auth__card {
          max-width: 32rem;
          padding: 2.35rem 2.2rem 1.9rem;
        }
      }

      @media (min-width: 1280px) {
        .brand {
          padding: 2.25rem 3.25rem 2.6rem;
        }

        .auth {
          padding: 2.75rem 3.5rem;
        }
      }
    `,
  ],
  template: `
    <div class="shell">
      <aside class="brand">
        <img class="brand__img" src="/brand/login-hero.jpg" alt="" />
        <div class="brand__veil" aria-hidden="true"></div>
        <div class="brand__fade" aria-hidden="true"></div>

        <div class="brand__top">
          <img class="brand__mark" src="/brand/legaltech-mark.png" alt="" width="40" height="40" />
          <div>
            <div class="brand__name">LEGALTECH</div>
            <div class="brand__tag">Abogados digitales</div>
          </div>
        </div>

        <div
          class="brand__body"
          [@fadeInUp]="{ value: '', params: { delay: 0, duration: 600, offset: 16, ease: 'ease-out' } }"
        >
          <p class="brand__kicker">Propiedad Horizontal · Cobros Jurídicos · Cartera</p>
          <h1 class="brand__title">
            Gestión de Cartera con
            <span>Precisión Legal.</span>
          </h1>
          <p class="brand__copy">
            Administra propiedad horizontal, cobros jurídicos y cuentas con total claridad financiera.
          </p>

          <div class="features" role="list">
            <div class="features__item" role="listitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M3 21h18" />
                <path d="M5 21V7l8-4v18" />
                <path d="M19 21V11l-6-4" />
                <path d="M9 9v.01" />
                <path d="M9 12v.01" />
                <path d="M9 15v.01" />
                <path d="M9 18v.01" />
              </svg>
              <span>Propiedad Horizontal</span>
            </div>
            <div class="features__item" role="listitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="m14 13-7.5 7.5c-.83.83-2.17.83-3 0 0 0 0 0 0 0a2.12 2.12 0 0 1 0-3L11 10" />
                <path d="m16 16 6-6" />
                <path d="m8 8 6-6" />
                <path d="m9 7 8 8" />
                <path d="m21 11-8-8" />
              </svg>
              <span>Cobros Jurídicos</span>
            </div>
            <div class="features__item" role="listitem">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                <path d="M12 2 2 7l10 5 10-5-10-5Z" />
                <path d="m2 17 10 5 10-5" />
                <path d="m2 12 10 5 10-5" />
              </svg>
              <span>Control de Cartera</span>
            </div>
          </div>
        </div>
      </aside>

      <main class="auth">
        <div class="auth__mobile">
          <img src="/brand/legaltech-mark.png" alt="" width="36" height="36" />
          <div>
            <div class="auth__mobile-name">LEGALTECH</div>
            <div class="auth__mobile-tag">Abogados digitales</div>
          </div>
        </div>

        <div
          class="auth__card"
          [@fadeInUp]="{ value: '', params: { delay: 60, duration: 550, offset: 12, ease: 'ease-out' } }"
        >
          <div class="auth__logo">
            <img src="/brand/legaltech-mark.png" alt="LegalTech" width="48" height="48" />
          </div>

          <div class="auth__heading">
            <span class="auth__bar" aria-hidden="true"></span>
            <div>
              <h2 class="auth__title">Iniciar sesión</h2>
              <p class="auth__desc">Accede a tu sistema de gestión jurídica.</p>
            </div>
          </div>

          @if (error()) {
            <div class="auth__error" role="alert">{{ error() }}</div>
          }

          @if (recoveryHint()) {
            <div class="auth__hint" role="status">
              Para restablecer tu acceso, contacta al administrador del sistema con el correo de tu
              cuenta.
            </div>
          }

          <form class="auth__form" (ngSubmit)="onSubmit()" novalidate>
            <div>
              <label class="field-label" for="email">Correo</label>
              <div class="field-control">
                <svg
                  class="field-control__icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <input
                  id="email"
                  class="field-input"
                  [class.is-invalid]="submitted() && !emailValid()"
                  type="email"
                  name="email"
                  [(ngModel)]="email"
                  required
                  autocomplete="email"
                  placeholder="usuario@ejemplo.com"
                />
              </div>
            </div>

            <div>
              <label class="field-label" for="password">Contraseña</label>
              <div class="field-control">
                <svg
                  class="field-control__icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  aria-hidden="true"
                >
                  <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  id="password"
                  class="field-input field-input--password"
                  [class.is-invalid]="submitted() && !password"
                  [type]="showPassword() ? 'text' : 'password'"
                  name="password"
                  [(ngModel)]="password"
                  required
                  autocomplete="current-password"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  class="field-toggle"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                >
                  @if (showPassword()) {
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path
                        d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"
                      />
                      <path
                        d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"
                      />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  } @else {
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  }
                </button>
              </div>
            </div>

            <div class="auth__row">
              <label class="remember">
                <input type="checkbox" name="remember" [(ngModel)]="rememberMe" />
                Recordarme en este dispositivo
              </label>
              <button type="button" class="forgot-link" (click)="onForgotPassword()">
                ¿Olvidaste tu contraseña?
              </button>
            </div>

            <button type="submit" class="submit-btn" [disabled]="loading()">
              @if (loading()) {
                <span>Entrando…</span>
              } @else {
                <span>Entrar</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.2"
                  aria-hidden="true"
                >
                  <path d="M5 12h14" />
                  <path d="m12 5 7 7-7 7" />
                </svg>
              }
            </button>
          </form>

          <div class="auth__footer">
            <span class="auth__footer-line" aria-hidden="true"></span>
            <p class="auth__footer-text">
              ¿No tienes cuenta?
              <a routerLink="/registro">Crear cuenta</a>
            </p>
            <span class="auth__footer-line" aria-hidden="true"></span>
          </div>
        </div>
      </main>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private static readonly REMEMBER_KEY = 'legal.rememberDevice';

  email = '';
  password = '';
  rememberMe = LoginPage.readRememberPreference();
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);
  readonly showPassword = signal(false);
  readonly submitted = signal(false);
  readonly recoveryHint = signal(false);

  emailValid(): boolean {
    const value = this.email.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  onForgotPassword(): void {
    this.recoveryHint.set(true);
  }

  async onSubmit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    this.recoveryHint.set(false);

    const e = this.email.trim();
    if (!e || !this.password) {
      this.error.set('Completa correo y contraseña.');
      return;
    }
    if (!this.emailValid()) {
      this.error.set('Ingresa un correo válido.');
      return;
    }

    LoginPage.writeRememberPreference(this.rememberMe);

    this.loading.set(true);
    const result = await this.auth.login(e, this.password);
    this.loading.set(false);
    if (!result.ok) {
      this.error.set(result.error);
      return;
    }
    const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    const safe =
      returnUrl &&
      returnUrl.startsWith('/') &&
      !returnUrl.startsWith('//') &&
      !returnUrl.includes('login');
    this.router.navigateByUrl(safe ? returnUrl : this.auth.defaultRouteAfterLogin());
  }

  private static readRememberPreference(): boolean {
    try {
      const raw = localStorage.getItem(LoginPage.REMEMBER_KEY);
      if (raw === null) return true;
      return raw === '1';
    } catch {
      return true;
    }
  }

  private static writeRememberPreference(value: boolean): void {
    try {
      localStorage.setItem(LoginPage.REMEMBER_KEY, value ? '1' : '0');
    } catch {
      /* ignore */
    }
  }
}
