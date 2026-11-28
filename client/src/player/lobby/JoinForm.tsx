import { useState, type FormEvent } from 'react';
import { LOBBY, normalizeCode, normalizeName } from '@tln/shared';

interface Props {
  initialCode: string;
  serverError: string | null;
  disabled: boolean;
  onJoin: (code: string, name: string) => void;
}

const inputClass =
  'w-full border border-gold/50 bg-noir/70 px-4 py-3 text-center font-display text-ph-lg text-cream placeholder:text-cream/30 focus:border-gold focus:outline-none';

export function JoinForm({ initialCode, serverError, disabled, onJoin }: Props) {
  const [code, setCode] = useState(initialCode.toUpperCase());
  const [name, setName] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const c = normalizeCode(code);
    const n = normalizeName(name);
    if (!c) return setLocalError(`Room codes are ${LOBBY.CODE_LENGTH} characters, shown on the TV.`);
    if (!n.ok) return setLocalError(n.message);
    setLocalError(null);
    onJoin(c, n.name);
  };
  const error = localError ?? serverError;

  return (
    <form onSubmit={submit} className="panel flex w-full max-w-sm flex-col gap-5 p-8" noValidate>
      <label className="flex flex-col gap-2 text-ph-md text-cream/70">
        Room code
        <input
          data-testid="code-input"
          className={`${inputClass} tracking-[0.3em]`}
          value={code}
          maxLength={LOBBY.CODE_LENGTH}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="ABC123"
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
      </label>
      <label className="flex flex-col gap-2 text-ph-md text-cream/70">
        Your name
        <input
          data-testid="name-input"
          className={inputClass}
          value={name}
          maxLength={LOBBY.NAME_MAX * 2}
          autoComplete="off"
          placeholder="Who are you?"
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="text-ph-md italic text-blood" data-testid="join-error">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={disabled}
        data-testid="join-button"
        className="border-2 border-gold bg-burgundy px-6 py-3 font-display text-ph-lg text-cream disabled:opacity-40"
      >
        Enter Blackwood
      </button>
    </form>
  );
}
