'use client';

import { useState } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';

type Props = React.InputHTMLAttributes<HTMLInputElement>;

/** Password field with a lock icon and a show/hide (eye) toggle. */
export function PasswordInput(props: Props) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Lock size={16} className="absolute left-3.5 top-3.5 text-slate-500" />
      <input {...props} type={show ? 'text' : 'password'} className="input pl-10 pr-11" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        tabIndex={-1}
        aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-3 top-3 text-slate-500 transition hover:text-slate-300"
      >
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
