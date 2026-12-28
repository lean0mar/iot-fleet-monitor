import { useCloseSession } from '../hooks';

interface ISessionStatusProps {
  username: string;
  onSignedOut: () => void;
}

export const SessionStatus = ({ username, onSignedOut }: ISessionStatusProps) => {
  const { closeSession, isClosingSession, closeSessionError } = useCloseSession();

  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-3 text-sm text-ink-300">
        <span>
          Signed in as <span className="font-medium text-ink-100">{username}</span>
        </span>
        <button
          type="button"
          aria-busy={isClosingSession}
          onClick={() => {
            if (!isClosingSession) closeSession(undefined, { onSuccess: onSignedOut });
          }}
          className="rounded-sm py-1 underline underline-offset-4 hover:text-ink-100"
        >
          Sign out
        </button>
      </p>
      {closeSessionError && (
        <p role="alert" className="text-sm text-alert">
          You are still signed in. Try to sign out again in a moment.
        </p>
      )}
    </div>
  );
};
