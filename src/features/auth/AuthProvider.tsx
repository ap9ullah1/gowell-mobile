import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import { raw, client } from '../../api';
import { errText, t } from '../../i18n';
import { useApp } from '../../store';
import { guessCountry, isCountry } from '../../geo';
import { phoneFor, validEmail } from '../../../shared/core/src/validate.js';
import { serverFieldErrors } from './errors';
import { openAuthStep } from './nav';
import { clearPendingEmail, readPendingEmail, savePendingEmail, savePendingInvite } from './storage';
import type { AuthRoutes, FieldErrors } from './types';
import { validateLogin, validateReset, validateSignup } from './validate';

/**
 * Everything the sign-in flow decides, in one place:
 * the draft the steps share, the checks, and the calls to the server.
 * A screen only reads this and draws.
 */
type AuthApi = {
  initialRoute: keyof AuthRoutes | null;
  email: string;
  setEmail: (v: string) => void;
  pw: string;
  setPw: (v: string) => void;
  name: string;
  setName: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  gender: string;
  setGender: (v: string) => void;
  country: string;
  gov: string;
  setGov: (v: string) => void;
  area: string;
  setArea: (v: string) => void;
  goal: string;
  setGoal: (v: string) => void;
  birthday: string;
  setBirthday: (v: string) => void;
  agree: boolean;
  setAgree: (v: boolean) => void;
  code: string;
  setCode: (v: string) => void;
  devCode: string;
  invite: string;
  errs: FieldErrors;
  formErr: string;
  notice: string;
  busy: boolean;
  resendIn: number;
  cfgBusy: boolean;
  cfgFails: number;
  showDetectedHint: boolean;
  clearFeedback: () => void;
  pickCountry: (id: string) => void;
  pickGovernorate: (id: string) => void;
  retryConfig: () => Promise<void>;
  login: () => void;
  signup: () => void;
  verify: (full?: string) => void;
  resend: () => void;
  forgot: () => void;
  reset: () => void;
};

const AuthContext = createContext<AuthApi | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { lang, config, setMe, refreshGyms, refreshAll } = useApp();
  const [initialRoute, setInitialRoute] = useState<keyof AuthRoutes | null>(null);
  const [busy, setBusy] = useState(false);
  const [cfgBusy, setCfgBusy] = useState(false);
  const [cfgFails, setCfgFails] = useState(0);
  const [errs, setErrs] = useState<FieldErrors>({});
  const [formErr, setFormErr] = useState('');
  const [notice, setNotice] = useState('');

  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [country, setCountry] = useState(() => guessCountry().code);
  const [detected, setDetected] = useState(() => guessCountry().src !== 'default');
  const [gov, setGov] = useState('');
  const [area, setArea] = useState('');
  const [goal, setGoal] = useState('');
  const [birthday, setBirthday] = useState('');
  const [agree, setAgree] = useState(false);
  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState('');
  const [invite, setInvite] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const busyRef = useRef(false);
  const [touched, setTouched] = useState(false);
  const touchedCountry = useRef(false);

  // Areas, goals and governorates come from GET config. If boot failed, retry here.
  useEffect(() => {
    if (config) return;
    let alive = true;
    (async () => {
      setCfgBusy(true);
      await refreshAll().catch(() => {});
      if (alive) setCfgBusy(false);
    })();
    return () => {
      alive = false;
    };
  }, [config, refreshAll]);

  // A verify left unfinished opens the code step with the email already filled.
  useEffect(() => {
    let alive = true;
    (async () => {
      const pending = await readPendingEmail();
      if (!alive) return;
      if (pending) setEmail(pending);
      setInitialRoute(pending ? 'Verify' : 'Welcome');
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Invite links (gowell://...?invite=CODE&email=...) carry into sign-up.
  useEffect(() => {
    const take = (url: string | null) => {
      if (!url) return;
      try {
        const q = new URL(url.replace('gowell://', 'https://x/')).searchParams;
        const inv = q.get('invite');
        const em = q.get('email');
        if (inv) setInvite(inv);
        if (em) setEmail(em.toLowerCase());
      } catch {
        /* not a link we understand */
      }
    };
    Linking.getInitialURL().then(take).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => take(e.url));
    return () => sub.remove();
  }, []);

  // Network country (GET /api/geo) overrides the device guess, as on the web.
  useEffect(() => {
    (async () => {
      try {
        const r = await raw('GET', '/geo');
        if (r?.country && isCountry(r.country) && !touchedCountry.current) {
          setCountry(r.country);
          setDetected(true);
        }
      } catch {
        /* keep the device guess */
      }
    })();
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const clearFeedback = () => {
    setErrs({});
    setFormErr('');
  };

  const go = (step: keyof AuthRoutes) => {
    clearFeedback();
    openAuthStep(step);
  };

  const retryConfig = async () => {
    setCfgBusy(true);
    try {
      const c = await refreshAll();
      if (!c) setCfgFails((n) => n + 1);
    } finally {
      setCfgBusy(false);
    }
  };

  const afterAuth = async (r: any) => {
    await clearPendingEmail();
    const carried = r?.invite || (r?.me && !r.me.company ? invite : '');
    if (carried) await savePendingInvite(carried);
    if (r?.me) setMe(r.me);
    await refreshGyms().catch(() => {});
  };

  const run = async (fn: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await fn();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const pickCountry = (id: string) => {
    touchedCountry.current = true;
    setTouched(true);
    setDetected(false);
    setCountry(id);
    setGov('');
    setArea('');
  };

  const pickGovernorate = (id: string) => {
    setGov(id);
    if (id !== 'cairo') setArea('');
  };

  const login = () =>
    run(async () => {
      const e = validateLogin(email, pw, lang);
      setErrs(e);
      if (Object.keys(e).length) return;
      setFormErr('');
      try {
        const r = await client.login({ email: email.trim().toLowerCase(), pw, kind: 'member', lang });
        if (r.kind !== 'member') {
          setFormErr(t(lang, 'err_not_for_you'));
          return;
        }
        await afterAuth(r);
      } catch (err) {
        setFormErr((err as { code?: string })?.code === 'bad_credentials' ? t(lang, 'liWrong') : errText(lang, err));
      }
    });

  const signup = () =>
    run(async () => {
      const e = validateSignup({ name, email, phone, country, pw, gender, gov, area, goal, birthday, agree }, lang);
      setErrs(e);
      if (Object.keys(e).length) return;
      setFormErr('');
      try {
        const r = await client.signup({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          pw,
          phone: phoneFor(country, phone),
          gender,
          country,
          governorate: gov,
          area: country === 'EG' && gov === 'cairo' ? area : '',
          goal,
          birthday,
          agree: true,
          marketing: false,
          invite,
          lang,
        });
        setCode('');
        setDevCode(r?.devCode ?? '');
        await savePendingEmail(email.trim().toLowerCase());
        setResendIn(30);
        go('Verify');
      } catch (err) {
        const mapped = serverFieldErrors(lang, err);
        if (mapped && Object.keys(mapped).length) setErrs(mapped);
        else setFormErr(errText(lang, err));
      }
    });

  const verify = (full?: string) =>
    run(async () => {
      const c = (full ?? code).replace(/\D/g, '');
      if (c.length < 6) {
        setErrs({ code: t(lang, 'required') });
        return;
      }
      setErrs({});
      setFormErr('');
      try {
        const r = await client.verify({ email: email.trim().toLowerCase(), code: c, lang });
        await afterAuth(r);
      } catch (err) {
        setErrs({ code: errText(lang, err) });
      }
    });

  const resend = () =>
    run(async () => {
      if (resendIn > 0) return;
      try {
        const r = await raw('POST', '/auth/resend', { email: email.trim().toLowerCase(), lang });
        if (r?.devCode) setDevCode(r.devCode);
        await savePendingEmail(email.trim().toLowerCase());
        setResendIn(30);
        setNotice(t(lang, 'vResent'));
      } catch (err) {
        setFormErr(errText(lang, err));
      }
    });

  const forgot = () =>
    run(async () => {
      if (!validEmail(email.trim().toLowerCase())) {
        setErrs({ email: t(lang, 'eEmail') });
        return;
      }
      setErrs({});
      setFormErr('');
      try {
        await raw('POST', '/auth/forgot', { email: email.trim().toLowerCase(), lang });
        setCode('');
        setNotice(t(lang, 'forgotSent'));
        go('Reset');
      } catch (err) {
        setFormErr(errText(lang, err));
      }
    });

  const reset = () =>
    run(async () => {
      const e = validateReset(code, pw, lang);
      setErrs(e);
      if (Object.keys(e).length) return;
      setFormErr('');
      try {
        await raw('POST', '/auth/reset', { email: email.trim().toLowerCase(), code: code.replace(/\D/g, ''), pw, lang });
        setPw('');
        setCode('');
        setNotice(t(lang, 'fgDone'));
        go('Login');
      } catch (err) {
        setErrs({ code: errText(lang, err) });
      }
    });

  const value: AuthApi = {
    initialRoute,
    email, setEmail, pw, setPw, name, setName, phone, setPhone, gender, setGender,
    country, gov, setGov, area, setArea, goal, setGoal, birthday, setBirthday, agree, setAgree,
    code, setCode, devCode, invite, errs, formErr, notice, busy, resendIn, cfgBusy, cfgFails,
    showDetectedHint: detected && !touched,
    clearFeedback, pickCountry, pickGovernorate, retryConfig,
    login, signup, verify, resend, forgot, reset,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
