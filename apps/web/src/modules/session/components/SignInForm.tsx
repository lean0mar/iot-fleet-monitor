import clsx from 'clsx';
import { type FormEvent, useId, useState } from 'react';
import { MOCK_CREDENTIALS, USE_MOCK } from '@/modules/core/api';
import { Button } from '@/modules/core/components';
import { FIELD_CLASSES, FIELD_LABEL_CLASSES, getFieldBorderClass } from '@/modules/core/constants';
import { getSignInErrorMessage, MISSING_CREDENTIALS_ERROR } from '../constants';
import { useOpenSession } from '../hooks';

interface ISignInFormProps {
  onSignedIn: () => void;
}

export const SignInForm = ({ onSignedIn }: ISignInFormProps) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isIncomplete, setIsIncomplete] = useState(false);
  const { openSession, isOpeningSession, openSessionError } = useOpenSession();
  const usernameId = useId();
  const passwordId = useId();
  const errorId = useId();
  const rejection = openSessionError && !isOpeningSession ? getSignInErrorMessage(openSessionError) : null;
  const errorMessage = isIncomplete ? MISSING_CREDENTIALS_ERROR : rejection;
  const fieldProps = {
    required: true,
    'aria-invalid': errorMessage !== null,
    'aria-describedby': errorMessage ? errorId : undefined,
    className: clsx(FIELD_CLASSES, 'w-full', getFieldBorderClass(errorMessage !== null)),
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isOpeningSession) return;
    const isMissing = username.trim() === '' || password === '';
    setIsIncomplete(isMissing);
    if (!isMissing) openSession({ username: username.trim(), password }, { onSuccess: onSignedIn });
  };

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={isOpeningSession} className="flex flex-col gap-3">
      <p className="text-sm text-ink-300">Sign in to control this device. Watching the fleet needs no account.</p>
      {USE_MOCK && (
        <p className="text-sm text-ink-300">
          In this demo, use <span className="font-mono text-ink-100">{MOCK_CREDENTIALS.username}</span> and{' '}
          <span className="font-mono text-ink-100">{MOCK_CREDENTIALS.password}</span>.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor={usernameId} className={FIELD_LABEL_CLASSES}>
            User
          </label>
          <input
            {...fieldProps}
            id={usernameId}
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={passwordId} className={FIELD_LABEL_CLASSES}>
            Password
          </label>
          <input
            {...fieldProps}
            id={passwordId}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
      </div>
      {errorMessage && (
        <p id={errorId} role="alert" className="text-sm text-alert">
          {errorMessage}
        </p>
      )}
      <Button type="submit" className="self-start">
        Sign in
      </Button>
    </form>
  );
};
