import { paths } from "@shared/routes";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { buttonStyle } from "@/components/site/blocks";
import { ChaletDoor, doorInput } from "@/components/site/chalet-door";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { usePageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";

/** Asks for a reset link by email. The answer is the same whether the account exists or not. */
export const ForgotPassword = () => {
  const { t } = useTranslation();
  usePageMeta(t("forgotPassword.title"));
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email"));
    setSubmitting(true);
    setError(undefined);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: paths.resetPassword });
    setSubmitting(false);
    if (error) setError(authErrorMessage(t, error));
    else setSent(true);
  };

  return (
    <ChaletDoor title={t("forgotPassword.title")} description={t("forgotPassword.description")}>
      {sent ? (
        <p role="status">{t("forgotPassword.sent")}</p>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">{t("login.email")}</Label>
            <Input id="email" name="email" type="email" autoComplete="username" required className={doorInput} />
          </div>
          {error && (
            <p role="alert" className="border-destructive border-l-4 bg-destructive/10 px-3 py-2 font-medium text-destructive">
              {error}
            </p>
          )}
          <button type="submit" disabled={submitting} className={cn(buttonStyle, "cursor-pointer disabled:opacity-60")}>
            {t("forgotPassword.submit")}
          </button>
        </form>
      )}
      <Link to={paths.login} className="self-start font-medium text-burgundy underline underline-offset-4 hover:text-raspberry">
        {t("forgotPassword.backToLogin")}
      </Link>
    </ChaletDoor>
  );
};
