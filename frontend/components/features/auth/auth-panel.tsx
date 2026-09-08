"use client";

import { Eye, EyeOff } from "lucide-react";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { FieldError } from "@/components/ui/field-error";
import { ApiError, apiLogin, apiRegister } from "@/lib/api";
import { notify } from "@/lib/toast";
import { validateEmail, validateName, validatePassword } from "@/lib/validators";
import type { RegisterPendingData } from "@/types/user";
import { cn } from "@/lib/utils";

import { SOCIAL_ICONS } from "./social-icons";

import "./auth-panel.css";

const TRANSITION_MS = 1250;
const GX_MS = 1500;

type AuthMode = "login" | "register";

interface AuthPanelProps {
  mode: AuthMode;
  locale: string;
}

interface PasswordFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete: string;
  visible: boolean;
  onToggle: () => void;
  showLabel: string;
  hideLabel: string;
  error?: string | null;
}

const FormIcons = () => (
  <div className="diprella__icons">
    {SOCIAL_ICONS.map((icon) => (
      <img key={icon.alt} className="diprella__icon" src={icon.src} alt="" />
    ))}
  </div>
);

const PasswordField = ({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  visible,
  onToggle,
  showLabel,
  hideLabel,
  error,
}: PasswordFieldProps) => (
  <div className="diprella__field">
    <div className="diprella__input-wrap">
      <input
        id={id}
        className={cn("diprella__input", error && "diprella__input--invalid")}
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <button
        type="button"
        className="diprella__eye"
        onClick={onToggle}
        aria-label={visible ? hideLabel : showLabel}
        tabIndex={-1}
      >
        {visible ? <EyeOff size={16} strokeWidth={1.75} /> : <Eye size={16} strokeWidth={1.75} />}
      </button>
    </div>
    <FieldError message={error} />
  </div>
);

export const AuthPanel = ({ mode, locale }: AuthPanelProps) => {
  const t = useTranslations("auth");
  const tValidation = useTranslations("validation");
  const router = useRouter();
  const animatingRef = useRef(false);

  const [isToggled, setIsToggled] = useState(mode === "login");
  const [loginOnTop, setLoginOnTop] = useState(mode === "login");
  const [isGx, setIsGx] = useState(false);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const fieldError = (key: string | null) => (key ? tValidation(key) : null);

  useEffect(() => {
    if (animatingRef.current) {
      return;
    }
    const login = mode === "login";
    setIsToggled(login);
    setLoginOnTop(login);
  }, [mode]);

  const changeForm = useCallback(() => {
    animatingRef.current = true;
    setErrors({});
    setIsGx(true);
    setTimeout(() => setIsGx(false), GX_MS);

    const nextToggled = !isToggled;
    setIsToggled(nextToggled);

    if (nextToggled) {
      setLoginOnTop(true);
    } else {
      setTimeout(() => setLoginOnTop(false), TRANSITION_MS);
    }

    setTimeout(() => {
      animatingRef.current = false;
      router.replace(`/${locale}/${nextToggled ? "login" : "register"}`, { scroll: false });
    }, TRANSITION_MS);
  }, [isToggled, locale, router]);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = {
      email: fieldError(validateEmail(email)),
      password: fieldError(validatePassword(password)),
    };
    setErrors(nextErrors);
    if (nextErrors.email || nextErrors.password) {
      return;
    }

    setIsLoading(true);
    try {
      await apiLogin({ email, password });
    } catch (error) {
      setIsLoading(false);
      if (error instanceof ApiError) {
        if (error.code === "USER_PENDING_APPROVAL") {
          notify.error(t("pendingApproval"), "auth");
          router.push(`/${locale}/pending-approval?email=${encodeURIComponent(email)}`);
          return;
        }
        if (error.code === "USER_BLOCKED") {
          notify.error(t("accountBlocked"), "auth");
          return;
        }
        notify.error(error.message, "auth");
        return;
      }
      notify.error(t("invalidCredentials"), "auth");
      return;
    }

    const result = await signIn("credentials", { email, password, redirect: false });
    setIsLoading(false);

    if (result?.error) {
      notify.error(t("invalidCredentials"), "auth");
      return;
    }

    notify.success(t("loginSuccess"), "auth");
    router.push(`/${locale}`);
  };

  const handleRegister = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = {
      username: fieldError(validateName(username)),
      email: fieldError(validateEmail(email)),
      password: fieldError(validatePassword(password)),
    };
    setErrors(nextErrors);
    if (nextErrors.username || nextErrors.email || nextErrors.password) {
      return;
    }

    setIsLoading(true);
    try {
      await apiRegister<RegisterPendingData>({
        name: username.trim(),
        email,
        password,
      });
      router.push(`/${locale}/pending-approval?email=${encodeURIComponent(email)}`);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === "EMAIL_ALREADY_APPROVED") {
          notify.error(t("alreadyApproved"), "auth");
        } else if (error.code === "EMAIL_PENDING_APPROVAL") {
          notify.error(t("alreadyPending"), "auth");
          router.push(`/${locale}/pending-approval?email=${encodeURIComponent(email)}`);
        } else if (error.code === "EMAIL_BLOCKED") {
          notify.error(t("emailBlocked"), "auth");
        } else if (error.code === "EMAIL_ALREADY_REGISTERED") {
          notify.error(t("emailTaken"), "auth");
        } else {
          notify.error(error.message, "auth");
        }
      } else {
        notify.error(t("invalidCredentials"), "auth");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="diprella w-full overflow-x-auto py-4">
      <div className="diprella__main">
        <div
          id="a-container"
          className={cn(
            "diprella__container diprella__a-container",
            isToggled && "diprella__is-txl",
          )}
        >
          <form id="a-form" className="diprella__form" onSubmit={handleRegister} noValidate>
            <h2 className="diprella__title">{t("createAccount")}</h2>
            <FormIcons />
            <span className="diprella__span">{t("orUseEmail")}</span>
            <div className="diprella__field">
              <input
                className={cn("diprella__input", errors.username && "diprella__input--invalid")}
                type="text"
                placeholder={t("usernamePlaceholder")}
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
              <FieldError message={errors.username} />
            </div>
            <div className="diprella__field">
              <input
                className={cn("diprella__input", errors.email && "diprella__input--invalid")}
                type="email"
                placeholder={t("email")}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <FieldError message={errors.email} />
            </div>
            <PasswordField
              id="register-password"
              value={password}
              onChange={setPassword}
              placeholder={t("password")}
              autoComplete="new-password"
              visible={showRegisterPassword}
              onToggle={() => setShowRegisterPassword((prev) => !prev)}
              showLabel={t("showPassword")}
              hideLabel={t("hidePassword")}
              error={errors.password}
            />
            <button className="diprella__button" type="submit" disabled={isLoading}>
              {isLoading ? "..." : t("registerButton")}
            </button>
          </form>
        </div>

        <div
          id="b-container"
          className={cn(
            "diprella__container diprella__b-container",
            isToggled && "diprella__is-txl",
            loginOnTop && "diprella__is-z200",
          )}
        >
          <form id="b-form" className="diprella__form" onSubmit={handleLogin} noValidate>
            <h2 className="diprella__title">{t("signInTitle")}</h2>
            <FormIcons />
            <span className="diprella__span">{t("orUseEmail")}</span>
            <div className="diprella__field">
              <input
                className={cn("diprella__input", errors.email && "diprella__input--invalid")}
                type="email"
                placeholder={t("email")}
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <FieldError message={errors.email} />
            </div>
            <PasswordField
              id="login-password"
              value={password}
              onChange={setPassword}
              placeholder={t("password")}
              autoComplete="current-password"
              visible={showLoginPassword}
              onToggle={() => setShowLoginPassword((prev) => !prev)}
              showLabel={t("showPassword")}
              hideLabel={t("hidePassword")}
              error={errors.password}
            />
            <button className="diprella__button" type="submit" disabled={isLoading}>
              {isLoading ? "..." : t("loginButton")}
            </button>
          </form>
        </div>

        <div
          id="switch-cnt"
          className={cn(
            "diprella__switch",
            isToggled && "diprella__is-txr",
            isGx && "diprella__is-gx",
          )}
        >
          <div className={cn("diprella__switch-circle", isToggled && "diprella__is-txr")} />
          <div
            className={cn(
              "diprella__switch-circle diprella__switch-circle--t",
              isToggled && "diprella__is-txr",
            )}
          />

          <div
            id="switch-c1"
            className={cn("diprella__switch-container", isToggled && "diprella__is-hidden")}
          >
            <h2 className="diprella__title diprella__switch-title">{t("welcomeBack")}</h2>
            <p className="diprella__description">{t("welcomeBackDesc")}</p>
            <button
              type="button"
              className="diprella__button diprella__switch-button"
              onClick={changeForm}
            >
              {t("switchToLogin")}
            </button>
          </div>

          <div
            id="switch-c2"
            className={cn("diprella__switch-container", !isToggled && "diprella__is-hidden")}
          >
            <h2 className="diprella__title diprella__switch-title">{t("helloFriend")}</h2>
            <p className="diprella__description">{t("helloFriendDesc")}</p>
            <button
              type="button"
              className="diprella__button diprella__switch-button"
              onClick={changeForm}
            >
              {t("switchToRegister")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
