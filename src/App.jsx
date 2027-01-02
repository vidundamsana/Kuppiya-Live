import { useEffect, useMemo, useState } from 'react';
import {
  Routes, Route, Navigate, Link, useParams, useNavigate
} from 'react-router-dom';
import {
  collection, doc, onSnapshot, query, where, orderBy, limit,
  updateDoc, serverTimestamp, addDoc, writeBatch, setDoc, runTransaction
} from 'firebase/firestore';
import {
  Search, Plus, Clock3, Star, Video, Users, BookOpen,
  ArrowRight, Wallet, Award, FileText, User, Settings
} from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { db } from './firebase/config';

const subjects = [
  'Computing & IT', 'Engineering', 'Management',
  'A/L Science', 'Mathematics', 'Business'
];
const unis = ['SLTC', 'UOM', 'UOC', 'USJ', 'A/L Student', 'Other'];
const cash = n => 'Rs. ' + Number(n || 0).toLocaleString('en-LK');


function Header() {
  const { user, profile, logout, switchRole } = useAuth();
  const nav = useNavigate();

  const changeRole = async () => {
    const nextRole = profile?.roleMode === 'tutor' ? 'student' : 'tutor';

    try {
      await switchRole(nextRole);
      nav(nextRole === 'tutor' ? '/tutor' : '/dashboard');
    } catch (e) {
      console.error('ROLE SWITCH ERROR:', e);
      alert('Could not switch dashboard: ' + e.message);
    }
  };

  return (
    <header className='top'>
      <div className='wrap nav'>
        <Link className='logo' to='/'>
          <BookOpen /> Kuppiya<span>Live</span>
        </Link>

        <nav>
          <a href='/#how'>How it works</a>
          <a href='/#tutors'>Tutors</a>
          <a href='/#pricing'>Pricing</a>
        </nav>

        {user ? (
          <div className='header-actions'>
            <button className='btn secondary' onClick={changeRole}>
              {profile?.roleMode === 'tutor'
                ? 'Switch to Student'
                : 'Switch to Tutor'}
            </button>

            <Link className='btn secondary' to='/my-profile'>
              <User size={16} /> My Profile
            </Link>

            <button onClick={logout}>Sign out</button>
          </div>
        ) : (
          <Link className='btn' to='/auth'>Login / Join free</Link>
        )}
      </div>
    </header>
  );
}


function Guard({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className='wrap'>Loading...</p>;
  return user ? children : <Navigate to='/auth' replace />;
}

function Landing() {
  return (
    <>
      <Header />
      <section className='hero'>
        <div className='wrap heroGrid'>
          <div>
            <small>PEER-POWERED LEARNING IN SRI LANKA</small>
            <h1>Exam panic? Get a <em>live kuppiya</em> in minutes.</h1>
            <p>Connect with a fellow student who has mastered the topic. Ask questions, learn live, and get back to studying with confidence.</p>
            <Link className='btn' to='/auth'>Request a Kuppiya <ArrowRight /></Link>
            <Link className='btn secondary' to='/auth?mode=tutor'>Become a tutor</Link>
          </div>
          <div className='preview'>
            <b>LIVE HELP BOARD</b><h2>Students need you</h2>
            {[
              ['Computing & IT', 'Data structures: AVL trees', 'SLTC · 30 min', 'Free'],
              ['Engineering', 'Circuit analysis – KCL/KVL', 'UOM · 30 min', 'Rs. 200'],
              ['A/L Science', 'Organic chemistry mechanisms', 'A/L Student · 30 min', 'Free']
            ].map(x => (
              <article key={x[1]}>
                <small>{x[0]}</small><h3>{x[1]}</h3><p>{x[2]} <b>{x[3]}</b></p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id='how' className='wrap section'>
        <h2>From stuck to sorted in 3 steps</h2>
        <div className='three'>
          {[
            ['01', 'Post your topic', 'Tell us the subject, question and urgency.'],
            ['02', 'Match with a peer tutor', 'A student who knows the topic accepts.'],
            ['03', 'Learn live & rate', 'Join a live video session and review.']
          ].map(x => <article className='card' key={x[0]}><small>{x[0]}</small><h3>{x[1]}</h3><p>{x[2]}</p></article>)}
        </div>
      </section>
      <section id='pricing' className='pricing'>
        <div className='wrap'>
          <h2>Help should be accessible</h2>
          <div className='three'>
            <article className='card'><small>COMMUNITY</small><h2>Free</h2><p>Community matching and live classroom.</p></article>
            <article className='card'><small>PRIORITY</small><h2>Rs. 200 / session</h2><p>Priority placement. Tutor net Rs. 180 after a 10% platform fee.</p></article>
            <article className='card'><small>VERIFIED PRO</small><h2>Earn trust</h2><p>Verified badges are awarded by platform administrators.</p></article>
          </div>
          <p className='muted'>Priority payment collection is not connected in this release.</p>
        </div>
      </section>
      <section id='tutors' className='wrap section center'>
        <h2>Your next favourite tutor is a fellow student.</h2>
        <Link className='btn' to='/auth?mode=tutor'>Join the tutor community</Link>
      </section>
      <footer>© {new Date().getFullYear()} Kuppiya Live · Made for Sri Lankan students</footer>
    </>
  );
}

function Auth() {
  const { signin, signup, google } = useAuth();
  const nav = useNavigate();
  const [mode, M] = useState(new URLSearchParams(location.search).get('mode') === 'tutor' ? 'up' : 'in');
  const [f, F] = useState({
    fullName: '', email: '', password: '', university: 'SLTC',
    roleMode: new URLSearchParams(location.search).get('mode') === 'tutor' ? 'tutor' : 'student',
    strongSubjects: []
  });
  const [err, E] = useState('');
  const ch = e => F(p => ({ ...p, [e.target.name]: e.target.value }));
  const toggle = s => F(p => ({
    ...p, strongSubjects: p.strongSubjects.includes(s)
      ? p.strongSubjects.filter(x => x !== s) : [...p.strongSubjects, s]
  }));
  const go = async fn => {
    E('');
    try { await fn(); nav('/profile'); }
    catch (e) { E(e.message || 'Could not sign in.'); }
  };
  return (
    <main className='auth wrap'>
      <h1>Kuppiya Live</h1><h2>Welcome to your peer learning community</h2>
      <div className='tabs'>
        <button type='button' onClick={() => M('in')}>Sign in</button>
        <button type='button' onClick={() => M('up')}>Create account</button>
      </div>
<form onSubmit={e => { e.preventDefault(); go(() => mode === 'in' ? signin(f.email, f.password) : signup(f)); }}>
                {mode === 'up' && <>
          <label>Full name<input required name='fullName' value={f.fullName} onChange={ch} /></label>
          <label>University<select name='university' value={f.university} onChange={ch}>{unis.map(x => <option key={x}>{x}</option>)}</select></label>
          <label>Join as<select name='roleMode' value={f.roleMode} onChange={ch}><option value='student'>Student</option><option value='tutor'>Tutor / volunteer</option></select></label>
          <label>Strong subjects</label>
          <div className='chips'>{subjects.map(x => <button type='button' className={f.strongSubjects.includes(x) ? 'chosen' : ''} onClick={() => toggle(x)} key={x}>{x}</button>)}</div>
        </>}
        <label>Email<input type='email' required name='email' value={f.email} onChange={ch} /></label>
        <label>Password<input type='password' minLength='6' required name='password' value={f.password} onChange={ch} /></label>
        {err && <p className='error'>{err}</p>}
        <button className='btn full'>{mode === 'in' ? 'Sign in' : 'Create account'}</button>
      </form>
      <button type='button' className='btn secondary full' onClick={() => go(() => google(f.roleMode))}>Continue with Google</button>
      <Link to='/'>← Home</Link>
    </main>
  );
}

function ProfileFields({ value, onChange }) {
  const toggle = s => onChange(p => ({
    ...p, strongSubjects: p.strongSubjects.includes(s)
      ? p.strongSubjects.filter(x => x !== s) : [...p.strongSubjects, s]
  }));
  return (
    <>
      <label>Full name<input required value={value.fullName} onChange={e => onChange(p => ({ ...p, fullName: e.target.value }))} /></label>
      <label>Username<input required value={value.username} onChange={e => onChange(p => ({ ...p, username: e.target.value }))} /></label>
      <label>University<select value={value.university} onChange={e => onChange(p => ({ ...p, university: e.target.value }))}>{unis.map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Strong Subjects</label>
      <div className='chips'>{subjects.map(x => <button type='button' className={value.strongSubjects.includes(x) ? 'chosen' : ''} onClick={() => toggle(x)} key={x}>{x}</button>)}</div>
    </>
  );
}

function ProfileSetup() {
  const { profile, saveProfile } = useAuth();
  const nav = useNavigate();
  const [f, F] = useState({ fullName: '', username: '', university: 'SLTC', strongSubjects: [] });
  const [err, E] = useState('');
  const [saving, S] = useState(false);
  useEffect(() => {
    if (profile) F({
      fullName: profile.fullName || '',
      username: profile.username || '',
      university: profile.university || 'Other',
      strongSubjects: profile.strongSubjects || []
    });
  }, [profile]);
  const submit = async e => {
    e.preventDefault(); S(true); E('');
    try { await saveProfile(f); nav('/dashboard'); }
    catch (x) { E(x.message); }
    finally { S(false); }
  };
  return (
    <><Header /><main className='wrap app auth'>
      <h1>Complete your profile</h1><p>Add your details and subjects to get better tutor matches.</p>
      <form className='card' onSubmit={submit}>
        <ProfileFields value={f} onChange={F} />
        {err && <p className='error'>{err}</p>}
        <button className='btn full' disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</button>
      </form>
    </main></>
  );
}

function MyProfile() {
  const { user, profile, saveProfile, changeEmail, changePassword } = useAuth();
  const [f, F] = useState({ fullName: '', username: '', university: 'Other', strongSubjects: [] });
  const [popup, P] = useState('');
  const [saving, S] = useState(false);
  const [message, M] = useState('');
  const [error, E] = useState('');
  const [emailForm, EF] = useState({ newEmail: '', currentPassword: '' });
  const [passForm, PF] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showNew, SN] = useState(false);
  const [showConfirm, SC] = useState(false);
  useEffect(() => {
    if (profile) F({
      fullName: profile.fullName || '',
      username: profile.username || '',
      university: profile.university || 'Other',
      strongSubjects: profile.strongSubjects || []
    });
  }, [profile]);
  const save = async e => {
    e.preventDefault(); S(true); M(''); E('');
    try { await saveProfile(f); M('Profile updated successfully.'); }
    catch (x) { E(x.message); }
    finally { S(false); }
  };
  const close = () => {
    P(''); E(''); M('');
    EF({ newEmail: '', currentPassword: '' });
    PF({ currentPassword: '', newPassword: '', confirmPassword: '' });
    SN(false); SC(false);
  };
  const submitEmail = async e => {
    e.preventDefault(); E(''); M('');
    try {
      await changeEmail(emailForm.newEmail, emailForm.currentPassword);
      M('Email updated successfully.'); close();
      M('Email updated successfully.');
    } catch (x) { E(x.message); }
  };
  const submitPassword = async e => {
    e.preventDefault(); E(''); M('');
    if (passForm.newPassword !== passForm.confirmPassword) {
      E('New password and confirm password do not match.'); return;
    }
    try {
      await changePassword(passForm.currentPassword, passForm.newPassword);
      close(); M('Password changed successfully.');
    } catch (x) { E(x.message); }
  };
  const googleOnly = user?.providerData?.some(p => p.providerId === 'google.com') &&
    !user?.providerData?.some(p => p.providerId === 'password');
  return (
    <><Header /><main className='wrap app'>
      <h1>My Profile</h1>
      {message && <p className='success'>{message}</p>}
      <form className='card auth' onSubmit={save}>
        <ProfileFields value={f} onChange={F} />
        <label>Email address<input value={user?.email || ''} disabled /></label>
        <button className='btn full' disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</button>
      </form>
      <section className='card' style={{ marginTop: 20 }}>
        <h2><Settings size={20} /> Account Settings</h2>
        <p>Change your sign-in email or password separately.</p>
        <button className='btn secondary' onClick={() => P('email')}>Change Gmail</button>{' '}
        <button className='btn secondary' onClick={() => P('password')}>Change Password</button>
      </section>
      {error && !popup && <p className='error'>{error}</p>}
      {popup === 'email' && <div className='shade'><form className='modal' onSubmit={submitEmail}>
        <button type='button' onClick={close}>Close ×</button><h2>Change Gmail</h2>
        <label>New email<input type='email' required value={emailForm.newEmail} onChange={e => EF(p => ({ ...p, newEmail: e.target.value }))} /></label>
        {!googleOnly && <label>Current password<input type='password' required value={emailForm.currentPassword} onChange={e => EF(p => ({ ...p, currentPassword: e.target.value }))} /></label>}
        {googleOnly && <p>Google will ask you to verify your account.</p>}
        {error && <p className='error'>{error}</p>}
        <button className='btn full'>Update Gmail</button>
      </form></div>}
      {popup === 'password' && <div className='shade'><form className='modal' onSubmit={submitPassword}>
        <button type='button' onClick={close}>Close ×</button><h2>Change Password</h2>
        <label>Current password<input type='password' required value={passForm.currentPassword} onChange={e => PF(p => ({ ...p, currentPassword: e.target.value }))} /></label>
        <label>New password<input type={showNew ? 'text' : 'password'} minLength='6' required value={passForm.newPassword} onChange={e => PF(p => ({ ...p, newPassword: e.target.value }))} /></label>
        <button type='button' onClick={() => SN(v => !v)}>{showNew ? 'Hide new password' : 'View new password'}</button>
        <label>Confirm new password<input type={showConfirm ? 'text' : 'password'} minLength='6' required value={passForm.confirmPassword} onChange={e => PF(p => ({ ...p, confirmPassword: e.target.value }))} /></label>
        <button type='button' onClick={() => SC(v => !v)}>{showConfirm ? 'Hide confirmation' : 'View confirmation'}</button>
        {error && <p className='error'>{error}</p>}
        <button className='btn full'>Update Password</button>
      </form></div>}
    </main></>
  );
}

function RequestModal({ close }) {
  const { user, profile } = useAuth();
  const [f, F] = useState({
    subject: subjects[0], topic: '', description: '',
    urgency: 'Urgent - Exam Tomorrow', sessionType: 'free'
  });
  const [error, E] = useState('');
  const [busy, B] = useState(false);
  const ch = e => F(p => ({ ...p, [e.target.name]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); B(true); E('');
    try {
      await addDoc(collection(db, 'requests'), {
        ...f, studentId: user.uid,
        studentName: profile?.fullName || user.displayName || 'Student',
        university: profile?.university || 'Other',
        stream: profile?.stream || '', duration: 30,
        status: 'open', createdAt: serverTimestamp()
      });
      close();
    } catch (x) { E(x.message); }
    finally { B(false); }
  };
  return (
    <div className='shade'><form className='modal' onSubmit={submit}>
      <button type='button' onClick={close}>Close ×</button><h2>Post Kuppi Request</h2>
      <label>Subject<select name='subject' value={f.subject} onChange={ch}>{subjects.map(x => <option key={x}>{x}</option>)}</select></label>
      <label>Topic<input required name='topic' value={f.topic} onChange={ch} /></label>
      <label>Description<textarea required name='description' value={f.description} onChange={ch} /></label>
      <label>Urgency<select name='urgency' value={f.urgency} onChange={ch}><option>Urgent - Exam Tomorrow</option><option>Flexible</option></select></label>
      <label>Type<select name='sessionType' value={f.sessionType} onChange={ch}><option value='free'>Free</option><option value='priority'>Priority Rs. 200</option></select></label>
      {error && <p className='error'>{error}</p>}
      <button className='btn full' disabled={busy}>{busy ? 'Publishing...' : 'Publish request'}</button>
    </form></div>
  );
}


function ScheduleChat({ requestId, close }) {
  const { user, profile } = useAuth();
  const [request, setRequest] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [duration, setDuration] = useState(60);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const stopRequest = onSnapshot(
      doc(db, 'requests', requestId),
      snap => setRequest(
        snap.exists() ? { id: snap.id, ...snap.data() } : null
      )
    );

    const stopMessages = onSnapshot(
      query(
        collection(db, 'requests', requestId, 'messages'),
        orderBy('createdAt', 'asc')
      ),
      snap => setMessages(
        snap.docs.map(d => ({ id: d.id, ...d.data() }))
      )
    );

    return () => {
      stopRequest();
      stopMessages();
    };
  }, [requestId]);

  const sendMessage = async e => {
    e.preventDefault();
    if (!message.trim() || busy) return;

    setBusy(true);
    try {
      await addDoc(
        collection(db, 'requests', requestId, 'messages'),
        {
          senderId: user.uid,
          senderName: profile?.fullName || user.displayName || 'User',
          text: message.trim(),
          createdAt: serverTimestamp()
        }
      );
      setMessage('');
    } catch (e) {
      alert('Message failed: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  const proposeTime = async () => {
    if (!date || !time || busy) {
      alert('Please select a date and time.');
      return;
    }

    const proposedDate = new Date(`${date}T${time}`);

    if (Number.isNaN(proposedDate.getTime()) || proposedDate <= new Date()) {
      alert('Please select a future date and time.');
      return;
    }

    setBusy(true);
    try {
      await updateDoc(doc(db, 'requests', requestId), {
        proposedAt: proposedDate,
        proposedBy: user.uid,
        sessionDuration: Number(duration)
      });
      alert('Time proposal sent!');
    } catch (e) {
      alert('Could not propose time: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  const acceptTime = async () => {
    if (!request?.proposedAt || busy) return;

    setBusy(true);
    try {
      await updateDoc(doc(db, 'requests', requestId), {
        status: 'scheduled',
        scheduledAt: request.proposedAt,
        confirmedAt: serverTimestamp()
      });
      alert('Session successfully scheduled!');
    } catch (e) {
      alert('Could not confirm time: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  const showTime = value => {
    const d = value?.toDate ? value.toDate() : new Date(value);
    return Number.isNaN(d.getTime()) ? 'Not set' : d.toLocaleString();
  };

  if (!request) return <p>Loading chat...</p>;

  return (
    <section className="card" style={{ marginTop: 24 }}>
      <div className="between">
        <div>
          <h2>💬 Schedule Chat</h2>
          <p>{request.topic} · {request.subject}</p>
        </div>
        <button className="btn secondary" onClick={close}>Close</button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.5fr) minmax(250px, 1fr)',
          gap: 20
        }}
      >
        <div>
          <h3>Messages</h3>
          <div
            style={{
              height: 320,
              overflowY: 'auto',
              padding: 12,
              background: 'var(--surface, #f5f5f5)',
              borderRadius: 12
            }}
          >
            {messages.length === 0 && <p>No messages yet. Say hello!</p>}

            {messages.map(m => (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  justifyContent: m.senderId === user.uid ? 'flex-end' : 'flex-start',
                  marginBottom: 12
                }}
              >
                <div
                  style={{
                    maxWidth: '85%',
                    padding: 12,
                    borderRadius: 12,
                    background: m.senderId === user.uid ? '#dbeafe' : '#e5e7eb',
                    color: '#111827'
                  }}
                >
                  <small><b>{m.senderName}</b></small>
                  <p style={{ margin: '5px 0' }}>{m.text}</p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={sendMessage} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input
              style={{ flex: 1, minWidth: 0 }}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Type a message..."
              maxLength={2000}
            />
            <button className="btn" disabled={busy || !message.trim()}>
              Send
            </button>
          </form>
        </div>

        <aside className="card">
          <h3>📅 Schedule Kuppiya</h3>

          <label>
            Date
            <input
              type="date"
              value={date}
              min={new Date().toLocaleDateString('en-CA')}
              onChange={e => setDate(e.target.value)}
            />
          </label>

          <label>
            Time
            <input
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
            />
          </label>

          <label>
            Duration
            <select
              value={duration}
              onChange={e => setDuration(Number(e.target.value))}
            >
              <option value={30}>30 minutes</option>
              <option value={45}>45 minutes</option>
              <option value={60}>60 minutes</option>
              <option value={90}>90 minutes</option>
              <option value={120}>120 minutes</option>
              <option value={0}>Unlimited</option>
            </select>
          </label>

          <button
            className="btn full"
            disabled={busy || request.status !== 'awaiting_confirmation'}
            onClick={proposeTime}
          >
            Propose This Time
          </button>

          {request.proposedAt && (
            <div style={{ marginTop: 16 }}>
              <p>Proposed: <b>{showTime(request.proposedAt)}</b></p>
              {request.proposedBy !== user.uid &&
                request.status === 'awaiting_confirmation' && (
                  <button className="btn full" disabled={busy} onClick={acceptTime}>
                    Accept This Time
                  </button>
                )}
              {request.proposedBy === user.uid &&
                request.status === 'awaiting_confirmation' && (
                  <p>Waiting for the other person to accept...</p>
                )}
            </div>
          )}

          {request.status === 'scheduled' && (
            <p><b>✅ Scheduled:</b> {showTime(request.scheduledAt)}</p>
          )}
        </aside>
      </div>
    </section>
  );
}


function Dashboard() {
  const { user, profile } = useAuth();
  const [mine, IM] = useState([]);
  const [q, Q] = useState('');
  const [modal, M] = useState(false);
  const [filters, F] = useState([]);
  const [busy, B] = useState('');
  const [chatRequestId, setChatRequestId] = useState('');
  const [editingRequest, setEditingRequest] = useState(null);
  const [editTopic, setEditTopic] = useState('');
  const [editDescription, setEditDescription] = useState('');


  useEffect(() => {
    const a = onSnapshot(
      query(collection(db, 'requests'), where('studentId', '==', user.uid)),
      s => IM(s.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.error('MY REQUESTS ERROR:', e)
    );
    return () => a();
  }, [user.uid]);

  const confirmSchedule = async r => {
    if (!r.proposedAt || busy) return;
    B(r.id);
    try {
      await updateDoc(doc(db, 'requests', r.id), {
        status: 'scheduled',
        scheduledAt: r.proposedAt,
        confirmedAt: serverTimestamp()
      });
    } catch (e) {
      console.error('CONFIRM SCHEDULE ERROR:', e);
      alert('Could not confirm schedule: ' + e.message);
    } finally {
      B('');
    }
  };

  const suggestTime = async r => {
    const value = window.prompt(
      'Suggest another time (YYYY-MM-DDTHH:mm):'
    );
    if (!value) return;

    const date = new Date(value);
    if (Number.isNaN(date.getTime()) || date <= new Date()) {
      alert('Please enter a valid future date and time.');
      return;
    }

    B(r.id);
    try {
      await updateDoc(doc(db, 'requests', r.id), {
        proposedAt: date,
        proposedBy: user.uid
      });
    } catch (e) {
      console.error('SUGGEST TIME ERROR:', e);
      alert('Could not suggest time: ' + e.message);
    } finally {
      B('');
    }
  };
    const openEditRequest = r => {
    setEditingRequest(r);
    setEditTopic(r.topic || '');
    setEditDescription(r.description || '');
  };

  const saveEditedRequest = async () => {
    if (!editingRequest || busy) return;

    const topic = editTopic.trim();
    const description = editDescription.trim();

    if (!topic || !description) {
      alert('Please enter both topic and description.');
      return;
    }

    B(editingRequest.id);

    try {
      await updateDoc(doc(db, 'requests', editingRequest.id), {
        topic,
        description
      });

      setEditingRequest(null);
      alert('Request updated successfully!');
    } catch (e) {
      console.error('EDIT REQUEST ERROR:', e);
      alert('Could not update request: ' + e.message);
    } finally {
      B('');
    }
  };
  const activeSessions = mine.filter(r => r.status === 'active');
  const pendingSchedules = mine.filter(
    r => r.status === 'awaiting_confirmation'
  );
  const scheduledSessions = mine.filter(
    r => r.status === 'scheduled'
  );

  const list = useMemo(() => mine
    .filter(r => !q || [r.topic, r.subject, r.university].some(x =>
      String(x || '').toLowerCase().includes(q.trim().toLowerCase())
    ))
    .filter(r => !filters.length || filters.some(subject =>
      String(r.subject || '').trim().toLowerCase() === subject.trim().toLowerCase()
    ))
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)),
    [mine, q, filters]
  );

  const showTime = value => {
    const date = value?.toDate ? value.toDate() : new Date(value);
    return Number.isNaN(date.getTime()) ? 'Time not available' : date.toLocaleString();
  };

  return (
    <>
      <Header />
      <main className='wrap app'>
        <div className='between'>
          <div>
            <small>STUDENT COMMUNITY</small>
            <h1>Find your next Kuppi</h1>
          </div>
          <button className='btn' onClick={() => M(true)}>
            <Plus /> Post Kuppiya Request
          </button>
        </div>

        {pendingSchedules.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2>🗓️ Schedule Confirmation</h2>
            {pendingSchedules.map(r => (
              <article className='request' key={r.id}>
                <b>{r.topic}</b>
                <p>Subject: {r.subject}</p>
                <p>Tutor: {r.tutorName || 'Tutor'}</p>
                <p>Proposed time: <b>{showTime(r.proposedAt)}</b></p>

                {r.proposedBy === r.tutorId ? (
                  <>
                    <p>Your tutor has suggested this time. Please confirm or suggest another time.</p>
                    <button className='btn' disabled={busy === r.id}
                      onClick={() => confirmSchedule(r)}>
                      Confirm Time
                    </button>
                    <button className='btn secondary' disabled={busy === r.id}
                      onClick={() => suggestTime(r)}>
                      Suggest Another Time
                    </button>
		    <button
  className="btn"
  onClick={() => setChatRequestId(r.id)}
>
  💬 Open Chat
</button>
                  </>
                ) : (
                  <p>Waiting for tutor to respond to your suggested time.</p>
                )}
              </article>
            ))}
          </section>
        )}

        {scheduledSessions.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2>🗓️ Scheduled Kuppiyas</h2>
            {scheduledSessions.map(r => (
              <article className='request' key={r.id}>
                <b>{r.topic}</b>
                <p>Subject: {r.subject}</p>
                <p>Tutor: {r.tutorName || 'Tutor'}</p>
                <p>Scheduled: <b>{showTime(r.scheduledAt)}</b></p>
                <p>Waiting for tutor to start the session.</p>
              </article>
            ))}
          </section>
        )}

        {activeSessions.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2>🎥 My Active Sessions</h2>
            {activeSessions.map(r => (
              <article className='request' key={r.id}>
                <div className='between'>
                  <b>{r.topic}</b>
                  <small>🟢 Active</small>
                </div>
                <p>Subject: {r.subject}</p>
                <p>Tutor: {r.tutorName || 'Tutor'}</p>
                <p>
                  Duration: {Number(r.sessionDuration) === 0
                    ? 'Unlimited'
                    : `${r.sessionDuration || 60} minutes`}
                </p>
                <Link className='btn' to={`/room/${r.id}`}>
                  <Video /> Join Kuppiya
                </Link>
              </article>
            ))}
          </section>
        )}

        <div className='layout' style={{ gridTemplateColumns: '220px minmax(0, 1fr)' }}>
          <aside className='card'>
            <b>Filter by subject</b>
            {subjects.map(x => (
              <label className='check' key={x}>
                <input
                  type='checkbox'
                  checked={filters.includes(x)}
                  onChange={() => F(p =>
                    p.includes(x) ? p.filter(y => y !== x) : [...p, x]
                  )}
                />
                {x}
              </label>
            ))}
          </aside>

          <section>
            <input
              className='search'
              placeholder='Search your requests...'
              value={q}
              onChange={e => Q(e.target.value)}
            />
            <p>{list.length} requests · Your Kuppiya history</p>

            {list.length === 0 ? (
              <article className='card'>
                <p>You haven't posted any requests yet.</p>
                <button className='btn' onClick={() => M(true)}>
                  <Plus /> Post Kuppiya Request
                </button>
              </article>
            ) : (
              list.map(r => (
                <article className='request' key={r.id}>
                  <div className='between'>
                    <b>{r.topic}</b>
                    <small>{r.subject} · {r.urgency}</small>
                  </div>
                  <p>{r.description}</p>
                  <p>
                    Status: {r.status === 'active'
                      ? '🟢 Active'
                      : r.status === 'completed'
                        ? 'Completed'
                        : r.status === 'scheduled'
                          ? 'Scheduled'
                          : r.status === 'awaiting_confirmation'
                            ? 'Schedule confirmation pending'
                            : 'Waiting for tutor'}
                  </p>
                  {r.status === 'active' && (
                    <Link className='btn' to={`/room/${r.id}`}>
                      <Video /> Join Kuppiya
                    </Link>
                  )}
                  {r.tutorId && (
  <button
    className='btn'
    onClick={() => setChatRequestId(r.id)}
  >
    Open Chat
  </button>
)}

{r.status === 'open' && (
  <button
    className='btn'
    onClick={() => openEditRequest(r)}
  >
    Edit Request
  </button>
)}
                </article>
              ))
            )}
          </section>
</div>

{chatRequestId && (
  <ScheduleChat
    requestId={chatRequestId}
    close={() => setChatRequestId('')}
  />
)}
{editingRequest && (
  <div className='overlay'>
    <section className='card modal'>
      <h2>Edit Your Request</h2>

      <label>Topic</label>
      <input
        className='search'
        value={editTopic}
        onChange={e => setEditTopic(e.target.value)}
        maxLength={120}
      />

      <label>Description</label>
      <textarea
        className='search'
        value={editDescription}
        onChange={e => setEditDescription(e.target.value)}
        rows={5}
        maxLength={2000}
      />

      <button
        className='btn'
        onClick={saveEditedRequest}
        disabled={!!busy}
      >
        Save Changes
      </button>

      <button
        className='btn'
        onClick={() => setEditingRequest(null)}
      >
        Cancel
      </button>
    </section>
  </div>
)}
</main>

{modal && <RequestModal close={() => M(false)} />}
    </>
  );
}

// Normalize a copied Google Meet URL and reject links to any other site.
function normalizeMeetLink(value) {
  try {
    const url = new URL(value.trim());
    if (url.origin !== 'https://meet.google.com' || url.username || url.password) return '';
    const match = url.pathname.match(/^\/([a-z]{3}-[a-z]{4}-[a-z]{3})\/?$/);
    return match ? 'https://meet.google.com/' + match[1] : '';
  } catch {
    return '';
  }
}

function GoogleMeetRoom({ requestId, isTutor }) {
  const [meeting, setMeeting] = useState('');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [readError, setReadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const meetingRef = useMemo(
    () => doc(db, 'requests', requestId, 'privateMeeting', 'googleMeet'),
    [requestId]
  );

  useEffect(() => {
    setLoading(true);
    setMeeting('');
    setDraft('');
    setReadError('');
    setSaveError('');
    return onSnapshot(meetingRef, snapshot => {
      const link = snapshot.exists() ? normalizeMeetLink(snapshot.data().url || '') : '';
      setMeeting(link);
      setLoading(false);
      setReadError('');
    }, error => {
      setMeeting('');
      setLoading(false);
      setReadError('Could not load meeting link: ' + error.message);
    });
  }, [meetingRef]);

  const saveMeeting = async event => {
    event.preventDefault();
    if (!isTutor || saving || loading || readError) return;
    const url = normalizeMeetLink(draft);
    if (!url) {
      setSaveError('Paste a valid Google Meet link, e.g. https://meet.google.com/abc-defg-hij');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      await setDoc(meetingRef, { url, updatedAt: serverTimestamp() });
      setDraft('');
    } catch (error) {
      setSaveError('Could not save meeting link: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className='card' style={{ minWidth: 0, alignSelf: 'start' }}>
      <h2><Video /> Google Meet classroom</h2>
      {isTutor && (
        <>
          <p>Create a meeting for later in Google Meet, copy the link and paste it below.</p>
          <a className='btn secondary' href='https://meet.google.com/'
             target='_blank' rel='noopener noreferrer'>Create Google Meet</a>
          <form onSubmit={saveMeeting} style={{ marginTop: 16 }}>
            <label>
              {meeting ? 'Replace meeting link' : 'Google Meet link'}
              <input type='url' value={draft} onChange={e => setDraft(e.target.value)}
                placeholder='https://meet.google.com/abc-defg-hij' required />
            </label>
            <button className='btn' type='submit'
              disabled={saving || loading || Boolean(readError)}>
              {saving ? 'Saving...' : 'Share Meeting Link'}
            </button>
          </form>
          {saveError && <p role='alert'>{saveError}</p>}
        </>
      )}
      {loading && <p>Checking for meeting link...</p>}
      {readError && <p role='alert'>{readError}</p>}
      {!loading && !readError && (meeting ? (
        <div style={{ marginTop: 20 }}>
          <p>Meeting is ready.</p>
          <a className='btn full' href={meeting} target='_blank' rel='noopener noreferrer'>
            <Video /> Join Google Meet
          </a>
          <p style={{ marginTop: 12 }}>Google Meet opens in a new tab. Keep this page open for your timer and notes.</p>
        </div>
      ) : (
        <p>{isTutor ? 'Share the meeting link to enable joining.' : 'Waiting for your tutor to share the meeting link...'}</p>
      ))}
    </section>
  );
}

function Room() {
  const { sessionId: id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [s, S] = useState(null);
  const [notes, N] = useState('');
  const [secs, Q] = useState(0);
  const [loading, L] = useState(true);
  const [ending, E] = useState(false);
  const [roomRole, setRoomRole] = useState(null);
  useEffect(() => {
    setRoomRole(null);
    return onSnapshot(doc(db, 'users', user.uid), snapshot => {
      setRoomRole(snapshot.exists() ? snapshot.data().roleMode : null);
    }, error => {
      setRoomRole(null);
      console.error('ROOM ROLE ERROR:', error);
    });
  }, [user.uid]);
  const isAssignedTutor = Boolean(s && s.tutorId === user.uid && roomRole === 'tutor');
  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'requests', id), d => {
      if (d.exists()) { S({ id: d.id, ...d.data() }); N(d.data().sharedNotes || ''); }
      else S(null);
      L(false);
    }, e => { console.error('ROOM ERROR:', e); L(false); });
    return () => unsub();
  }, [id]);
  useEffect(() => {
    if (!s?.startedAt || Number(s.sessionDuration) === 0) return;
    const start = s.startedAt.toDate ? s.startedAt.toDate().getTime() : new Date(s.startedAt).getTime();
    const updateTimer = () => Q(Math.max(0, Number(s.sessionDuration) * 60 - Math.floor((Date.now() - start) / 1000)));
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [s?.startedAt, s?.sessionDuration]);
  const finish = async () => {
    if (!s || s.status !== 'active' || !isAssignedTutor || ending) return;
    if (!window.confirm('End this Kuppiya and use 1 session credit?')) return;
    E(true);
    try {
      const requestRef = doc(db, 'requests', id);
      const tutorRef = doc(db, 'users', user.uid);
      await runTransaction(db, async tx => {
        const sessionSnap = await tx.get(requestRef);
        const tutorSnap = await tx.get(tutorRef);
        if (!sessionSnap.exists() || !tutorSnap.exists()) {
          throw new Error('Session or tutor profile not found.');
        }
        const session = sessionSnap.data();
        const tutor = tutorSnap.data();
        if (session.tutorId !== user.uid || tutor.roleMode !== 'tutor') throw new Error('Only the assigned tutor in Tutor Mode can end this session.');
        if (session.status === 'completed') return;
        if (session.status !== 'active') throw new Error('This session is not active.');
        const balance = tutor.creditBalance ?? 0;
        const used = tutor.creditsUsed ?? 0;
        if (!Number.isSafeInteger(balance) || balance < 1) {
          throw new Error('Not enough credits. Ask an administrator to add a credit before ending this session.');
        }
        if (!Number.isSafeInteger(used) || used < 0) throw new Error('Invalid used credit count.');
        if (tutor.activeCreditSessionId && tutor.activeCreditSessionId !== id) {
          throw new Error('End your other active session first.');
        }
        tx.update(tutorRef, {
          creditBalance: balance - 1,
          creditsUsed: used + 1,
          activeCreditSessionId: '',
          lastCreditSessionId: id
        });
        tx.update(requestRef, {
          status: 'completed',
          endedAt: serverTimestamp(),
          creditsCharged: 1
        });
      });
      nav('/tutor');
    } catch (e) {
      console.error('END SESSION ERROR:', e);
      alert('Could not end session: ' + e.message);
    } finally { E(false); }
  };
  if (loading) return <><Header /><main className='wrap app'>Loading room...</main></>;
  if (!s) return <><Header /><main className='wrap app'>Session not found.</main></>;
  if (user.uid !== s.studentId && user.uid !== s.tutorId) {
    return <><Header /><main className='wrap app'>You are not a participant in this session.</main></>;
  }
  const unlimited = Number(s.sessionDuration) === 0;
  const completed = s.status === 'completed';
  return (
    <><Header /><main className='wrap app'>
      <h1>{s.topic || 'Live Kuppiya'}</h1>
      {completed && <p className='card'>This Kuppiya has ended.</p>}
      <div className='room'>
        
        {s.status === 'active' && (
          <GoogleMeetRoom key={id} requestId={id} isTutor={isAssignedTutor} />
        )}
        {s.status !== 'active' && !completed && (
          <article className='card'>The session has not started yet.</article>
        )}

        <aside className='card'>
          <h2>Session details</h2>
          <h1>{unlimited ? 'Unlimited Session' : `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`}</h1>
          {!unlimited && secs === 0 && s.status === 'active' && <p>Time reached — session continues until the assigned tutor ends it.</p>}
          <p>Student: {s.studentName}</p><p>Tutor: {s.tutorName}</p>
          <p>Duration: {unlimited ? 'Unlimited' : `${s.sessionDuration || 60} minutes`}</p>
          {s.status === 'active' && isAssignedTutor && (
  <button className='btn full' onClick={finish} disabled={ending}>
    {ending ? 'Ending...' : 'End Kuppiya'}
  </button>
)}
          {s.status === 'active' && !isAssignedTutor && (
            <p>Only the assigned tutor can end this Kuppiya.</p>
          )}
          <h3><FileText /> Shared Notes & Links</h3>
          <textarea value={notes} disabled={completed} onChange={e => {
            const value = e.target.value; N(value);
            updateDoc(doc(db, 'requests', id), { sharedNotes: value, notesUpdatedAt: serverTimestamp() })
              .catch(e => console.error('NOTES ERROR:', e));
          }} placeholder='Paste notes or links...' />
        </aside>
      </div>
    </main></>
  );
}


function Tutor() {
  const { user, profile } = useAuth();
  const [items, I] = useState([]);
  const [sessions, S] = useState([]);
  const [reviews, V] = useState([]);
  const [busy, B] = useState('');
  const [chatRequestId, setChatRequestId] = useState('');
  const [durationChoice, D] = useState(60);
  const nav = useNavigate();

  const [creditInfo, setCreditInfo] = useState(null);
  const [creditError, setCreditError] = useState('');

  useEffect(() => {
    setCreditInfo(null);
    setCreditError('');
    return onSnapshot(doc(db, 'users', user.uid), snapshot => {
      if (!snapshot.exists()) {
        setCreditError('Tutor profile not found.');
        setCreditInfo(null);
        return;
      }
      const data = snapshot.data();
      const creditValue = value =>
        Number.isFinite(Number(value)) ? Number(value) : 0;
      setCreditInfo({
        balance: creditValue(data.creditBalance),
        used: creditValue(data.creditsUsed),
        granted: creditValue(data.creditsAdminGranted),
        purchased: creditValue(data.creditsPurchased)
      });
      setCreditError('');
    }, error => {
      setCreditInfo(null);
      setCreditError('Could not load credit balance: ' + error.message);
    });
  }, [user.uid]);

  useEffect(() => {
    const a = onSnapshot(
      query(
        collection(db, 'requests'),
        where('status', '==', 'open'),
        orderBy('createdAt', 'desc'),
        limit(100)
      ),
      s => I(s.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.error('TUTOR REQUEST ERROR:', e)
    );

    const b = onSnapshot(
      query(collection(db, 'requests'), where('tutorId', '==', user.uid)),
      s => S(s.docs.map(d => ({ id: d.id, ...d.data() }))),
      e => console.error('TUTOR SESSIONS ERROR:', e)
    );

    const c = onSnapshot(
      query(
        collection(db, 'reviews'),
        where('tutorId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(5)
      ),
      s => V(s.docs.map(d => d.data())),
      e => console.error('REVIEW ERROR:', e)
    );

    return () => {
      a();
      b();
      c();
    };
  }, [user.uid]);


const proposeSchedule = async r => {
  if (busy) return;
  if (r.studentId === user.uid) {
    alert('You cannot accept your own request.');
    return;
  }

  B(r.id);

  try {
  await updateDoc(doc(db, 'requests', r.id), {
    status: 'awaiting_confirmation',
    tutorId: user.uid,
    tutorName: profile?.fullName || 'Tutor',
    jitsiRoomId: 'KuppiyaLive-' + r.id,
    sessionDuration: Number(durationChoice)
  });

  setChatRequestId(r.id);

} catch (e) {
    console.error('CHAT START ERROR:', e);
    alert('Could not open chat: ' + e.message);
  } finally {
    B('');
  }
};


  const confirmStudentTime = async r => {
    if (busy) return;

    B(r.id);

    try {
      await updateDoc(doc(db, 'requests', r.id), {
        status: 'scheduled',
        scheduledAt: r.proposedAt,
        confirmedAt: serverTimestamp()
      });

      alert('Session time confirmed!');
    } catch (e) {
      console.error('CONFIRM STUDENT TIME ERROR:', e);
      alert('Could not confirm schedule: ' + e.message);
    } finally {
      B('');
    }
  };
  
const startSession = async r => {
  if (busy) return;
  if (sessions.some(session => session.status === 'active' && session.id !== r.id)) {
    alert('End your current Kuppiya before starting another.');
    return;
  }
  B(r.id);
  try {
    const requestRef = doc(db, 'requests', r.id);
    const tutorRef = doc(db, 'users', user.uid);
    await runTransaction(db, async tx => {
      const sessionSnap = await tx.get(requestRef);
      const tutorSnap = await tx.get(tutorRef);
      if (!sessionSnap.exists() || !tutorSnap.exists()) throw new Error('Session or tutor profile not found.');
      const session = sessionSnap.data();
      const tutor = tutorSnap.data();
      if (session.tutorId !== user.uid || tutor.roleMode !== 'tutor') throw new Error('Only the assigned tutor can start this session.');
      if (session.status === 'active' && tutor.activeCreditSessionId === r.id) return;
      if (session.status !== 'scheduled') throw new Error('This session is not scheduled.');
      const time = session.scheduledAt?.toMillis?.();
      if (!Number.isFinite(time) || time > Date.now()) throw new Error('This session is scheduled for a future time.');
      if (!Number.isSafeInteger(tutor.creditBalance) || tutor.creditBalance < 1) {
        throw new Error('Not enough credits. Please contact an administrator.');
      }
      if (tutor.activeCreditSessionId) throw new Error('End your current Kuppiya before starting another.');
      tx.update(tutorRef, { activeCreditSessionId: r.id });
      tx.update(requestRef, { status: 'active', startedAt: serverTimestamp() });
    });
    nav('/room/' + r.id);
  } catch (e) {
    console.error('START SESSION ERROR:', e);
    alert('Could not start session: ' + e.message);
  } finally {
    B('');
  }
};

  const showTime = value => {
    const date = value?.toDate ? value.toDate() : new Date(value);

    return Number.isNaN(date.getTime())
      ? 'Time not available'
      : date.toLocaleString();
  };

  const tutorSubjects = (profile?.strongSubjects || [])
    .map(x => String(x).trim().toLowerCase());

  const matches = items.filter(r =>
    r.studentId !== user.uid && (
      !tutorSubjects.length ||
      tutorSubjects.includes(String(r.subject || '').trim().toLowerCase())
    )
  );

  const pendingSchedules = sessions.filter(
    r => r.status === 'awaiting_confirmation'
  );

  const scheduledSessions = sessions.filter(
    r => r.status === 'scheduled'
  );

  const activeSessions = sessions.filter(
    r => r.status === 'active'
  );

  return (
    <>
      <Header />

      <main className='wrap app'>
        <h1>Tutor Dashboard</h1>

        <section style={{ marginBottom: 24 }}>
          <h2>My Session Credits</h2>
          <p>Each completed Kuppiya uses 1 credit. Only one session can be started at a time.</p>
          {creditError && <p role='alert'>{creditError}</p>}
          {!creditInfo && !creditError && <p>Loading credits...</p>}
          {creditInfo && (
            <div className='three stats'>
              {[
                ['Available Credits', creditInfo.balance],
                ['Used Credits', creditInfo.used],
                ['Admin Granted Credits', creditInfo.granted],
                ['Purchased Credits', creditInfo.purchased]
              ].map(([label, value]) => (
                <article className='card' key={label}>
                  <small>{label}</small>
                  <h2>{value.toLocaleString('en-LK')}</h2>
                </article>
              ))}
            </div>
          )}
        </section>

        <div className='three stats'>
          {[
            ['Sessions', profile?.sessionsCompleted || 0],
            ['Rating', Number(profile?.rating || 5).toFixed(1)],
            ['Earnings', cash(profile?.earnings)],
            ['Status', profile?.verified ? 'Verified Pro' : 'Community']
          ].map(x => (
            <article className='card' key={x[0]}>
              <small>{x[0]}</small>
              <h2>{x[1]}</h2>
            </article>
          ))}
        </div>

        {pendingSchedules.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2>🗓️ Schedule Responses</h2>

            {pendingSchedules.map(r => (
              <article className='request' key={r.id}>
                <b>{r.topic}</b>
                <p>Student: {r.studentName}</p>
                <p>Subject: {r.subject}</p>
                <p>Proposed time: <b>{showTime(r.proposedAt)}</b></p>

                {r.proposedBy === r.studentId ? (
                  <>
                    <p>Student suggested another time. Please confirm.</p>
                    <button
                      className='btn'
                      disabled={busy === r.id}
                      onClick={() => confirmStudentTime(r)}
                    >
                      {busy === r.id ? 'Confirming...' : 'Confirm Student Time'}
                    </button>
		<button
  className="btn"
  onClick={() => setChatRequestId(r.id)}
>
  💬 Open Chat
</button>
                  </>
                ) : (
                  <p>Waiting for student to confirm your proposed time.</p>
                )}
              </article>
            ))}
          </section>
        )}

        {scheduledSessions.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2>📅 Upcoming Scheduled Kuppiyas</h2>

            {scheduledSessions.map(r => (
              <article className='request' key={r.id}>
                <b>{r.topic}</b>
                <p>Student: {r.studentName}</p>
                <p>Subject: {r.subject}</p>
                <p>Scheduled: <b>{showTime(r.scheduledAt)}</b></p>
                <p>Waiting to start the session.</p>
		
<button
  className='btn'
  disabled={busy === r.id}
  onClick={() => startSession(r)}
>
  {busy === r.id ? 'Starting...' : 'Start Kuppiya'}
</button>
<button
  className="btn secondary"
  onClick={() => setChatRequestId(r.id)}
>
  💬 Open Chat
</button>

              </article>
            ))}
          </section>
        )}

        {activeSessions.length > 0 && (
          <section style={{ marginBottom: 24 }}>
            <h2>🎥 My Active Sessions</h2>

            {activeSessions.map(r => (
              <article className='request' key={r.id}>
                <b>{r.studentName || 'Student'}</b>
                <p>{r.topic}</p>
                <p>Subject: {r.subject}</p>
                <p>
                  Duration: {Number(r.sessionDuration) === 0
                    ? 'Unlimited'
                    : `${r.sessionDuration || 60} minutes`}
                </p>
                <Link className='btn' to={`/room/${r.id}`}>
                  <Video /> Join Kuppiya
                </Link>
              </article>
            ))}
          </section>
        )}

        <div className='layout tutor'>
          <section>
            <h2>Matching Requests</h2>

            <label>
              Session duration
              <select
                value={durationChoice}
                onChange={e => D(Number(e.target.value))}
              >
                <option value={30}>30 minutes</option>
                <option value={45}>45 minutes</option>
                <option value={60}>60 minutes</option>
                <option value={90}>90 minutes</option>
                <option value={120}>120 minutes</option>
                <option value={0}>Unlimited</option>
              </select>
            </label>

            {matches.length === 0 ? (
              <article className='card'>
                No matching requests right now.
              </article>
            ) : (
              matches.map(r => (
                <article className='request' key={r.id}>
                  <b>{r.studentName} · {r.university}</b>
                  <h3>{r.topic}</h3>
                  <p>{r.subject} · {r.urgency}</p>
                  <p>{r.description}</p>

                  <button
                    disabled={busy === r.id}
                    className='btn'
                    onClick={() => proposeSchedule(r)}
                  >
                    {busy === r.id
                      ? 'Sending...'
                      : 'Propose Schedule'}
                  </button>
                </article>
              ))
            )}
          </section>

          <aside className='card'>
            <b>Recent Student Reviews</b>

            {reviews.length === 0 && <p>No reviews yet.</p>}

            {reviews.map((r, i) => (
              <p key={i}>
                {'★'.repeat(r.rating || 5)} {r.comment}
              </p>
            ))}
          </aside>
        </div>
            {chatRequestId && (
        <ScheduleChat
          requestId={chatRequestId}
          close={() => setChatRequestId('')}
        />
      )}
      </main>
    </>
  );
}



function AdminDashboard() {
  const { user, adminInfo, isAdmin, isSuperAdmin } = useAuth();

  const [tutors, setTutors] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [selectedTutor, setSelectedTutor] = useState('');
const [creditAmount, setCreditAmount] = useState(10);
const [creditReason, setCreditReason] = useState('');
const [creditBusy, setCreditBusy] = useState(false);

  useEffect(() => {
    if (!isAdmin || !user) return;

    const tutorQuery = query(
      collection(db, 'users'),
      where('roleMode', '==', 'tutor')
    );

    const historyQuery = query(
      collection(db, 'adminCreditAdjustments'),
      orderBy('createdAt', 'desc'),
      limit(20)
    );

    const unsubTutors = onSnapshot(
      tutorQuery,
      snapshot => {
        setTutors(snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        })));
        setLoading(false);
        setError('');
      },
      e => {
        console.error('ADMIN TUTOR ERROR:', e);
        setError(e.message);
        setLoading(false);
      }
    );

    const unsubHistory = onSnapshot(
      historyQuery,
      snapshot => {
        setHistory(snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        })));
        setHistoryLoading(false);
        setHistoryError('');
      },
      e => {
        console.error('ADMIN HISTORY ERROR:', e);
        setHistoryError(e.message);
        setHistoryLoading(false);
      }
    );

    return () => {
      unsubTutors();
      unsubHistory();
    };
  }, [isAdmin, user]);

  const available = tutors.reduce(
    (sum, t) => sum + Number(t.creditBalance || 0), 0
  );

  const used = tutors.reduce(
    (sum, t) => sum + Number(t.creditsUsed || 0), 0
  );

  const purchased = tutors.reduce(
    (sum, t) => sum + Number(t.creditsPurchased || 0), 0
  );

  const adminAdded = tutors.reduce(
    (sum, t) => sum + Number(t.creditsAdminGranted || 0), 0
  );

  const commission = tutors.reduce(
    (sum, t) => sum + Number(t.commissionDue || 0), 0
  );

  const money = value =>
    'Rs. ' + Number(value || 0).toLocaleString('en-LK');

  const dateText = value => {
    const date = value?.toDate
      ? value.toDate()
      : value ? new Date(value) : null;

    return date && !Number.isNaN(date.getTime())
      ? date.toLocaleString()
      : 'Date unavailable';
  };

  const addTutorCredits = async () => {
    if (!isAdmin || !user || creditBusy) return;

    const tutor = tutors.find(t => t.id === selectedTutor);
    const amount = Number(creditAmount);
    const reason = creditReason.trim();

    if (!tutor) {
      alert('Please select a tutor.');
      return;
    }
    if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
      alert('Credits must be between 1 and 100.');
      return;
    }
    if (reason.length < 3 || reason.length > 200) {
      alert('Please enter a reason between 3 and 200 characters.');
      return;
    }
    if (!window.confirm(`Add ${amount} credits to ${tutor.fullName || tutor.email}?`)) return;

    setCreditBusy(true);
    try {
      const before = Number(tutor.creditBalance || 0);
      const after = before + amount;
      const adjustmentRef = doc(collection(db, 'adminCreditAdjustments'));
      const batch = writeBatch(db);

      batch.update(doc(db, 'users', tutor.id), {
        creditBalance: after,
        creditsAdminGranted: Number(tutor.creditsAdminGranted || 0) + amount,
        lastCreditAdjustmentId: adjustmentRef.id
      });

      batch.set(adjustmentRef, {
        tutorId: tutor.id,
        tutorName: tutor.fullName || tutor.username || 'Tutor',
        tutorEmail: tutor.email || '',
        adminUid: user.uid,
        adminEmail: user.email || '',
        credits: amount,
        balanceBefore: before,
        balanceAfter: after,
        reason,
        createdAt: serverTimestamp()
      });

      await batch.commit();
      setCreditAmount(10);
      setCreditReason('');
      setSelectedTutor('');
      alert('Credits successfully added!');
    } catch (e) {
      console.error('CREDIT GRANT ERROR:', e);
      alert('Could not add credits: ' + e.message);
    } finally {
      setCreditBusy(false);
    }
  };

  const styles = {
    page: {
      minHeight: '100vh',
      background: '#17181e',
      color: '#f1f0f7',
      padding: '22px 16px 50px',
      fontFamily: 'Arial, sans-serif'
    },
    container: {
      maxWidth: '1250px',
      margin: '0 auto'
    },
    card: {
      background: '#202127',
      border: '1px solid #30313d',
      borderRadius: '15px',
      padding: '20px',
      minWidth: 0
    },
    muted: {
      color: '#9696a5',
      fontSize: '13px'
    },
    grid: {
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))',
      gap: '12px',
      marginBottom: '20px'
    },
    tableWrap: {
      overflowX: 'auto',
      width: '100%'
    },
    table: {
      width: '100%',
      borderCollapse: 'collapse',
      minWidth: '780px',
      fontSize: '12px'
    },
    th: {
      textAlign: 'left',
      padding: '13px 10px',
      color: '#a4a3b0',
      fontSize: '10px',
      textTransform: 'uppercase',
      borderBottom: '1px solid #383945',
      whiteSpace: 'nowrap'
    },
    td: {
      padding: '14px 10px',
      borderBottom: '1px solid #30313a',
      color: '#dedde7',
      whiteSpace: 'nowrap'
    }
  };

  const Stat = ({ title, value, icon }) => (
    <article style={styles.card}>
      <div style={{
        color: '#9879ff',
        fontSize: '22px',
        marginBottom: '12px'
      }}>
        {icon}
      </div>
      <div style={styles.muted}>{title}</div>
      <h2 style={{
        fontSize: '23px',
        margin: '9px 0 0',
        color: '#f4f1ff'
      }}>
        {value}
      </h2>
    </article>
  );

  return (
    <div style={styles.page}>
      <div style={styles.container}>

        {/* Admin Header */}
        <header style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '15px',
          marginBottom: '25px'
        }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '23px' }}>
              🛡 Kuppiya Live
              <span style={{
                color: '#9879ff',
                fontSize: '12px',
                marginLeft: '12px'
              }}>
                Admin
              </span>
            </h2>
            <p style={styles.muted}>
              Live tutor credits and payment verification
            </p>
          </div>

          <Link
            to="/"
            style={{
              color: '#a58aff',
              textDecoration: 'none',
              fontSize: '12px'
            }}
          >
            Back to website →
          </Link>
        </header>

        {/* Welcome */}
        <section style={{
          ...styles.card,
          marginBottom: '18px'
        }}>
          <h3 style={{ margin: '0 0 8px' }}>
            Welcome, {adminInfo?.role}
          </h3>
          <p style={styles.muted}>{adminInfo?.email}</p>
          <span style={{
            color: '#a58aff',
            fontSize: '12px'
          }}>
            {isSuperAdmin ? 'Super Admin' : 'Regular Admin'}
          </span>
        </section>

        {error && (
          <div style={{
            ...styles.card,
            color: '#ff8d8d',
            marginBottom: '18px'
          }}>
            Tutor loading error: {error}
          </div>
        )}

        {/* Statistics */}
        <section style={styles.grid}>
          <Stat
            title="Registered tutors"
            value={loading ? '...' : tutors.length}
            icon="♙"
          />
          <Stat
            title="Total available credits"
            value={loading ? '...' : available.toLocaleString()}
            icon="▣"
          />
          <Stat
            title="Pending payments"
            value="Not connected"
            icon="◷"
          />
          <Stat
            title="Commission outstanding"
            value={loading ? '...' : money(commission)}
            icon="▣"
          />
        </section>
<section style={{
  ...styles.card,
  marginBottom: '18px'
}}>
  <h3>Add Tutor Credits</h3>

  <label>Tutor</label>
  <select
    value={selectedTutor}
    onChange={e => setSelectedTutor(e.target.value)}
    style={{ width: '100%', padding: 12, marginBottom: 12 }}
  >
    <option value="">Select Tutor</option>
    {tutors.map(t => (
      <option key={t.id} value={t.id}>
        {t.fullName || t.email}
      </option>
    ))}
  </select>

  <label>Credits (1–100)</label>
  <input
    type="number"
    min="1"
    max="100"
    value={creditAmount}
    onChange={e => setCreditAmount(e.target.value)}
    style={{ width: '100%', padding: 12, marginBottom: 12 }}
  />

  <label>Reason</label>
  <input
    value={creditReason}
    onChange={e => setCreditReason(e.target.value)}
    placeholder="Enter reason for credit grant"
    maxLength={200}
    style={{ width: '100%', padding: 12, marginBottom: 15 }}
  />

  <button
    className="btn full"
    disabled={creditBusy || !isAdmin}
    onClick={addTutorCredits}
  >
    {creditBusy ? 'Adding Credits...' : 'Add Credits'}
  </button>
</section>

        {/* Tutor Credit Balances */}
        <section style={{
          ...styles.card,
          marginBottom: '18px'
        }}>
          <h3>Tutor credit balances</h3>
          <p style={styles.muted}>
            Updates live when tutor balances change.
          </p>

          {loading ? (
            <p>Loading tutors...</p>
          ) : tutors.length === 0 ? (
            <p style={styles.muted}>No tutors found.</p>
          ) : (
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {[
                      'Tutor',
                      'Available',
                      'Used',
                      'Purchased',
                      'Admin Added',
                      'Commission Due'
                    ].map(x => (
                      <th style={styles.th} key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {tutors.map(t => (
                    <tr key={t.id}>
                      <td style={styles.td}>
                        <b>{t.fullName || t.username || 'Tutor'}</b>
                        <br />
                        <span style={styles.muted}>{t.email}</span>
                      </td>
                      <td style={styles.td}>
                        {Number(t.creditBalance || 0)}
                      </td>
                      <td style={styles.td}>
                        {Number(t.creditsUsed || 0)}
                      </td>
                      <td style={styles.td}>
                        {Number(t.creditsPurchased || 0)}
                      </td>
                      <td style={styles.td}>
                        {Number(t.creditsAdminGranted || 0)}
                      </td>
                      <td style={styles.td}>
                        {money(t.commissionDue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Credit Adjustment History */}
        <section style={{
          ...styles.card,
          marginBottom: '18px'
        }}>
          <h3>Credit adjustment history</h3>
          <p style={styles.muted}>
            Latest 20 manual credit adjustments.
          </p>

          {historyLoading ? (
            <p>Loading history...</p>
          ) : historyError ? (
            <p style={{ color: '#ff8d8d' }}>
              History error: {historyError}
            </p>
          ) : history.length === 0 ? (
            <p style={styles.muted}>No credit adjustments found.</p>
          ) : (
            <div style={styles.tableWrap}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    {[
                      'Date',
                      'Tutor',
                      'Credits Added',
                      'Balance',
                      'Admin',
                      'Reason'
                    ].map(x => (
                      <th style={styles.th} key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {history.map(h => (
                    <tr key={h.id}>
                      <td style={styles.td}>
                        {dateText(h.createdAt)}
                      </td>
                      <td style={styles.td}>
                        <b>{h.tutorName || 'Tutor'}</b>
                        <br />
                        <span style={styles.muted}>
                          {h.tutorEmail}
                        </span>
                      </td>
                      <td style={{
                        ...styles.td,
                        color: '#5de2a0'
                      }}>
                        +{Number(h.credits || 0)}
                      </td>
                      <td style={styles.td}>
                        {Number(h.balanceBefore || 0)}
                        {' → '}
                        {Number(h.balanceAfter || 0)}
                      </td>
                      <td style={styles.td}>
                        {h.adminEmail || 'Admin'}
                      </td>
                      <td style={styles.td}>
                        {h.reason || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Payment Verification */}
        <section style={styles.card}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px'
          }}>
            <h3>Payment verification</h3>
            <span style={{
              color: '#f6bd55',
              fontSize: '12px'
            }}>
              Payment integration pending
            </span>
          </div>

          <p style={styles.muted}>
            Bank transfer verification will be connected
            after the payment request structure is configured.
          </p>

          <p style={styles.muted}>
            No payment requests are currently connected to this dashboard.
          </p>
        </section>

        {/* Admin Information */}
        <footer style={{
          textAlign: 'center',
          padding: '25px 0',
          color: '#858493',
          fontSize: '11px'
        }}>
          Kuppiya Live Admin Dashboard · {new Date().getFullYear()}
          <br />
          {isSuperAdmin
            ? 'Super Admin access'
            : 'Regular Admin access'}
        </footer>

      </div>
    </div>
  );
}

function AdminGuard({ children }) {
  const {
    user,
    loading,
    isAdmin,
    adminLoading
  } = useAuth();

  if (loading || adminLoading) {
    return <p className="wrap app">Checking Admin access...</p>;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}


export default function App() {
  return (
    <Routes>
      <Route path='/' element={<Landing />} />

      <Route
        path='/admin'
        element={
          <AdminGuard>
            <AdminDashboard />
          </AdminGuard>
        }
      />

      <Route path='/my-profile' element={<Guard><MyProfile /></Guard>} />
      <Route path='/profile' element={<Guard><ProfileSetup /></Guard>} />
      <Route path='/auth' element={<Auth />} />
      <Route path='/dashboard' element={<Guard><Dashboard /></Guard>} />
      <Route path='/tutor' element={<Guard><Tutor /></Guard>} />
      <Route path='/room/:sessionId' element={<Guard><Room /></Guard>} />

      <Route path='*' element={<Navigate to='/' />} />
    </Routes>
  );

}
