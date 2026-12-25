import { paths } from "@shared/routes";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { buttonStyle } from "@/components/site/blocks";
import { ChaletDoor, doorInput, PasswordInput } from "@/components/site/chalet-door";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { usePageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";

/** Sign-in to the back office. There is no sign-up: accounts are created by an admin, from /admin. */
export const Login = () => {
  const { t } = useTranslation();
  usePageMeta(t("login.title"));
  const navigate = useNavigate();
  const location = useLocation();
  const { data: session, isPending } = authClient.useSession();
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  // Back to the back-office page that sent the visitor here
  const from = (location.state as { from?: string } | null)?.from ?? paths.admin;

  if (!isPending && session) return <Navigate to={from} replace />;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(undefined);
    const { error } = await authClient.signIn.email({ email: String(form.get("email")), password: String(form.get("password")) });
    setSubmitting(false);
    if (error) setError(authErrorMessage(t, error));
    else navigate(from, { replace: true });
  };

  return (
    <ChaletDoor title={t("login.title")} description={t("login.description")}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{t("login.email")}</Label>
          <Input id="email" name="email" type="email" autoComplete="username" required className={doorInput} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">{t("login.password")}</Label>
          <PasswordInput id="password" name="password" autoComplete="current-password" required />
        </div>
        {error && (
          <p role="alert" className="border-destructive border-l-4 bg-destructive/10 px-3 py-2 font-medium text-destructive">
            {error}
          </p>
        )}
        <button type="submit" disabled={submitting} className={cn(buttonStyle, "cursor-pointer disabled:opacity-60")}>
          {t("login.submit")}
        </button>
        <Link to={paths.forgotPassword} className="self-start font-medium text-burgundy underline underline-offset-4 hover:text-raspberry">
          {t("login.forgotPassword")}
        </Link>
      </form>
    </ChaletDoor>
  );
};
