import { paths } from "@shared/routes";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router";
import { buttonStyle } from "@/components/site/blocks";
import { ChaletDoor, PasswordInput } from "@/components/site/chalet-door";
import { Label } from "@/components/ui/label";
import { authClient, MIN_PASSWORD_LENGTH } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { usePageMeta } from "@/lib/page-meta";
import { cn } from "@/lib/utils";

/**
 * Where the reset email leads: Better Auth checks the link, then sends the visitor here with `?token=…`, or with
 * `?error=INVALID_TOKEN` when the link expired or was already used.
 */
export const ResetPassword = () => {
  const { t } = useTranslation();
  usePageMeta(t("resetPassword.title"));
  const [params] = useSearchParams();
  const token = params.get("token");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>, validToken: string) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const newPassword = String(form.get("newPassword"));
    if (newPassword !== String(form.get("confirmPassword"))) return setError(t("resetPassword.mismatch"));
    setSubmitting(true);
    setError(undefined);
    const { error } = await authClient.resetPassword({ newPassword, token: validToken });
    setSubmitting(false);
    if (error) setError(authErrorMessage(t, error));
    else setDone(true);
  };

  const content = () => {
    if (!token)
      return (
        <>
          <p role="alert">{t("resetPassword.invalidLink")}</p>
          <Link
            to={paths.forgotPassword}
            className="self-start font-medium text-burgundy underline underline-offset-4 hover:text-raspberry"
          >
            {t("resetPassword.askAgain")}
          </Link>
        </>
      );
    if (done)
      return (
        <>
          <p role="status">{t("resetPassword.done")}</p>
          <Link to={paths.login} className={buttonStyle}>
            {t("login.submit")}
          </Link>
        </>
      );
    return (
      <form onSubmit={(event) => onSubmit(event, token)} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="new-password">{t("admin.account.newPassword")}</Label>
          <PasswordInput id="new-password" name="newPassword" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="confirm-password">{t("resetPassword.confirm")}</Label>
          <PasswordInput
            id="confirm-password"
            name="confirmPassword"
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
          />
        </div>
        <p className="text-sm text-muted-foreground">{t("admin.users.passwordHint", { count: MIN_PASSWORD_LENGTH })}</p>
        {error && (
          <p role="alert" className="border-destructive border-l-4 bg-destructive/10 px-3 py-2 font-medium text-destructive">
            {error}
          </p>
        )}
        <button type="submit" disabled={submitting} className={cn(buttonStyle, "cursor-pointer disabled:opacity-60")}>
          {t("resetPassword.submit")}
        </button>
      </form>
    );
  };

  return (
    <ChaletDoor title={t("resetPassword.title")} description={t("resetPassword.description")}>
      {content()}
    </ChaletDoor>
  );
};
